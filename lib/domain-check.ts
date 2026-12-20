import "server-only"
import { Resolver } from "node:dns/promises"
import { BlockList } from "node:net"
import { connect } from "node:tls"
import { api } from "./api"
import { db } from "./db"
import { connectTarget, storeHost } from "./hosts"
import { forgetDomains, forgetHandles } from "./store-resolve"

// Moves a teacher's domain from pending to verified to connected, and records what
// is wrong with it in store_domains.problem (CUSTOM-DOMAINS.md, "Connecting a domain").

type Status = "pending" | "verified" | "connected"

type DomainRow = {
  id: number
  store_id: number
  domain: string
  code: string
  status: Status
  handle: string
  down: boolean
}

export type DomainReport = {
  domain: string
  status: Status
  problem: string | null
  certificateDays: number | null
}

const CERT_ALERT_DAYS = 14
// A connected domain is given up as down when a check still fails this long after the
// first failure, so it takes two daily checks and a short fault never counts.
const DOWN_AFTER_HOURS = 20
const DAY_MS = 24 * 60 * 60 * 1000

// From https://www.cloudflare.com/ips (checked 19-12-2026). Same list as deploy/Caddyfile.
const cloudflare = new BlockList()
for (const cidr of [
  "173.245.48.0/20",
  "103.21.244.0/22",
  "103.22.200.0/22",
  "103.31.4.0/22",
  "141.101.64.0/18",
  "108.162.192.0/18",
  "190.93.240.0/20",
  "188.114.96.0/20",
  "197.234.240.0/22",
  "198.41.128.0/17",
  "162.158.0.0/15",
  "104.16.0.0/13",
  "104.24.0.0/14",
  "172.64.0.0/13",
  "131.0.72.0/22",
]) {
  const [address, bits] = cidr.split("/")
  cloudflare.addSubnet(address, Number(bits), "ipv4")
}
for (const cidr of [
  "2400:cb00::/32",
  "2606:4700::/32",
  "2803:f800::/32",
  "2405:b500::/32",
  "2405:8100::/32",
  "2a06:98c0::/29",
  "2c0f:f248::/32",
]) {
  const [address, bits] = cidr.split("/")
  cloudflare.addSubnet(address, Number(bits), "ipv6")
}

const resolver = new Resolver({ timeout: 3_000, tries: 2 })
resolver.setServers(["1.1.1.1", "8.8.8.8"])

// No such record is an answer; a DNS server that cannot be reached is an error.
async function records(lookup: Promise<string[]>): Promise<string[]> {
  try {
    return await lookup
  } catch (e) {
    const code = (e as NodeJS.ErrnoException).code
    if (code === "ENODATA" || code === "ENOTFOUND") return []
    throw e
  }
}

type Pointing = "orange" | "grey" | "elsewhere" | "missing"

async function pointing(host: string, ours: string[]): Promise<Pointing> {
  const [v4, v6] = await Promise.all([
    records(resolver.resolve4(host)),
    records(resolver.resolve6(host)),
  ])
  if (!v4.length && !v6.length) return "missing"
  if (
    v4.every((ip) => cloudflare.check(ip, "ipv4")) &&
    v6.every((ip) => cloudflare.check(ip, "ipv6"))
  )
    return "orange"
  return !v6.length && v4.every((ip) => ours.includes(ip)) ? "grey" : "elsewhere"
}

// Asks Caddy directly, because through Cloudflare the visitor sees Cloudflare's
// certificate. The first call for a new domain is what makes Caddy request one.
function certificate(
  host: string
): Promise<{ days: number; trusted: boolean } | null> {
  return new Promise((resolve) => {
    const socket = connect({
      host: process.env.CADDY_TLS_HOST ?? "host.docker.internal",
      port: 443,
      servername: host,
      rejectUnauthorized: false,
      timeout: 60_000,
    })
    const finish = (value: { days: number; trusted: boolean } | null) => {
      socket.destroy()
      resolve(value)
    }
    socket.once("secureConnect", () => {
      const expires = Date.parse(socket.getPeerCertificate().valid_to)
      finish(
        Number.isNaN(expires)
          ? null
          : {
              days: Math.floor((expires - Date.now()) / DAY_MS),
              trusted: socket.authorized,
            }
      )
    })
    socket.once("timeout", () => finish(null))
    socket.once("error", () => finish(null))
  })
}

// Whether the public address ends at this app, whatever sits in between.
async function reachesUs(host: string) {
  try {
    const res = await fetch(`https://${host}/healthz`, {
      redirect: "manual",
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    })
    if (!res.ok) return false
    const body = (await res.json()) as { ok?: unknown; version?: unknown }
    return body.ok === true && typeof body.version === "string"
  } catch {
    return false
  }
}

function pointingProblem(host: string, state: Pointing, target: string) {
  if (state === "missing")
    return `${host} has no record. Add a CNAME to ${target}.`
  if (state === "elsewhere")
    return `${host} points somewhere else. Remove its old A, AAAA and CNAME records and add a CNAME to ${target}.`
  return null
}

async function inspect(row: DomainRow) {
  const target = connectTarget(row.code)
  const www = `www.${row.domain}`
  const ours = await records(resolver.resolve4(target))
  if (!ours.length) throw new Error(`${target} does not resolve`)

  const [bareState, wwwState] = await Promise.all([
    pointing(row.domain, ours),
    pointing(www, ours),
  ])
  const problems = [
    pointingProblem(www, wwwState, target),
    pointingProblem(row.domain, bareState, target),
  ].filter((p): p is string => !!p)

  if (row.status === "pending") {
    if (wwwState === "orange") {
      problems.push(
        `${www} is on the orange cloud, which hides the store code. Set it to DNS only until the domain is verified.`
      )
      return { status: row.status, problems, days: null, broken: false }
    }
    const cnames = await records(resolver.resolveCname(www))
    if (!cnames.some((c) => c.toLowerCase().replace(/\.$/, "") === target)) {
      if (wwwState === "grey")
        problems.push(`${www} does not use this store's code. Point it at ${target}.`)
      return { status: row.status, problems, days: null, broken: false }
    }
    if (!(await markVerified(row))) {
      problems.push("Another store already holds this domain.")
      return { status: row.status, problems, days: null, broken: false }
    }
  }

  let days: number | null = null
  for (const [host, state] of [
    [www, wwwState],
    [row.domain, bareState],
  ] as const) {
    if (state === "missing" || state === "elsewhere") continue
    const cert = await certificate(host)
    if (!cert) {
      problems.push(`No certificate for ${host} on our server.`)
      continue
    }
    days = Math.min(days ?? cert.days, cert.days)
    if (!cert.trusted) problems.push(`The certificate for ${host} is not trusted.`)
    else if (cert.days < CERT_ALERT_DAYS)
      problems.push(
        `The certificate for ${host} runs out in ${cert.days} days. Set both records to DNS only until it renews.`
      )
  }

  let status: Status = row.status === "connected" ? "connected" : "verified"
  const wwwOk = wwwState !== "missing" && (await reachesUs(www))
  if (wwwState === "orange" && bareState === "orange") {
    const bareOk = await reachesUs(row.domain)
    if (wwwOk && bareOk) status = "connected"
    if (!wwwOk) problems.push(`${www} does not reach the store through Cloudflare.`)
    if (!bareOk)
      problems.push(`${row.domain} does not reach the store through Cloudflare.`)
  } else {
    if (!wwwOk && (wwwState === "orange" || wwwState === "grey"))
      problems.push(`${www} does not open the store.`)
    const grey = [
      wwwState === "grey" ? www : null,
      bareState === "grey" ? row.domain : null,
    ].filter(Boolean)
    if (grey.length)
      problems.push(
        `Not protected by Cloudflare yet: set SSL/TLS to Full (strict), then switch ${grey.join(" and ")} to the orange cloud.`
      )
  }
  // www is the store's address. A bare domain that fails only loses its redirect.
  return { status, problems, days, broken: status === "connected" && !wwwOk }
}

// False when another store proved ownership of the same domain first.
async function markVerified(row: DomainRow) {
  try {
    await db().query(
      `update store_domains set status = 'verified', verified_at = now(), updated_at = now()
       where id = $1 and status = 'pending'`,
      [row.id]
    )
  } catch (e) {
    if ((e as { code?: string }).code === "23505") return false
    throw e
  }
  await forgetDomains([row.domain])
  return true
}

// Testkart emails the teacher and records that it did, so a failed send is tried again
// by the next check.
async function tellTeacher(storeId: number) {
  try {
    await api("teachapp/domain-down", {
      method: "POST",
      body: {},
      caller: { clientIp: "127.0.0.1", storeId },
      timeoutMs: 10_000,
    })
  } catch (e) {
    console.error(
      "[domains] could not tell the teacher",
      storeId,
      e instanceof Error ? e.message : e
    )
  }
}

// Saves the outcome. failing_since starts with the first failed check of a connected
// domain; down_at follows once it has lasted. One good check clears both.
async function save(
  row: DomainRow,
  status: Status,
  problem: string | null,
  broken: boolean
) {
  const { rows } = await db().query<{ down: boolean; told: boolean }>(
    `update store_domains set status = $2, problem = $3, checked_at = now(), updated_at = now(),
       connected_at = case when $2 = 'connected' then coalesce(connected_at, now()) else connected_at end,
       failing_since = case when $4 then coalesce(failing_since, now()) end,
       down_at = case when $4 and failing_since <= now() - make_interval(hours => $5)
         then coalesce(down_at, now()) end,
       down_notified_at = case when $4 then down_notified_at end
     where id = $1
     returning down_at is not null as down, down_notified_at is not null as told`,
    [row.id, status, problem, broken, DOWN_AFTER_HOURS]
  )
  return rows[0] ?? { down: false, told: true }
}

const running = new Map<number, Promise<DomainReport | null>>()

// One store's domain, or null when it has none. Presses while a check runs share its answer.
export function checkStoreDomain(storeId: number): Promise<DomainReport | null> {
  const current = running.get(storeId)
  if (current) return current
  const check = checkDomains({ storeId })
    .then((reports) => reports[0] ?? null)
    .finally(() => running.delete(storeId))
  running.set(storeId, check)
  return check
}

export async function checkDomains(
  only: { domain?: string; storeId?: number } = {}
): Promise<DomainReport[]> {
  const { rows } = await db().query<DomainRow>(
    `select d.id, d.store_id, d.domain, d.code, d.status, s.handle,
       d.down_at is not null as down
     from store_domains d join stores s on s.id = d.store_id
     where ($1::text is null or d.domain = $1)
       and ($2::int is null or d.store_id = $2)
     order by d.id`,
    [only.domain ?? null, only.storeId ?? null]
  )
  const reports: DomainReport[] = []
  for (const row of rows) {
    try {
      const { status, problems, days, broken } = await inspect(row)
      const problem = problems.join(" ") || null
      const { down, told } = await save(row, status, problem, broken)
      if (status !== row.status || down !== row.down) {
        await forgetDomains([row.domain])
        await forgetHandles([row.handle])
      }
      if (down && !told) await tellTeacher(row.store_id)
      reports.push({
        domain: row.domain,
        status,
        problem: down
          ? `${problem} ${storeHost(row.handle)} no longer redirects there until it works.`
          : problem,
        certificateDays: days,
      })
    } catch (e) {
      const message = e instanceof Error ? e.message : String(e)
      console.error("[domains] check failed", row.domain, message)
      reports.push({
        domain: row.domain,
        status: row.status,
        problem: `Check failed: ${message}`,
        certificateDays: null,
      })
    }
  }
  return reports
}
