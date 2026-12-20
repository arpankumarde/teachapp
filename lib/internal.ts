// Caddy sets X-Real-IP on everything it forwards and overwrites what the visitor
// sent, so a request without it came from the server itself.
export function fromServerItself(request: Request) {
  return !request.headers.has("x-real-ip")
}
