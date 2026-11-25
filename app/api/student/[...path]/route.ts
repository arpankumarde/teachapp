import { proxy } from "@/lib/proxy"

type Ctx = { params: Promise<{ path: string[] }> }

export async function GET(request: Request, { params }: Ctx) {
  return proxy("student", request, (await params).path)
}

export async function POST(request: Request, { params }: Ctx) {
  return proxy("student", request, (await params).path)
}
