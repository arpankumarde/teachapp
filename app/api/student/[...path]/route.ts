import { forward } from "@/lib/forward"

type Ctx = { params: Promise<{ path: string[] }> }

export async function GET(request: Request, { params }: Ctx) {
  return forward("student", request, (await params).path)
}

export async function POST(request: Request, { params }: Ctx) {
  return forward("student", request, (await params).path)
}
