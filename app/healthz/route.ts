export function GET() {
  return Response.json(
    { ok: true, version: process.env.DEPLOYMENT_VERSION ?? "dev" },
    { headers: { "Cache-Control": "no-store" } }
  )
}
