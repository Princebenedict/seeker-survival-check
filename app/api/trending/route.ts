import { NextResponse } from "next/server";
import { CGError, trending } from "@/lib/coingecko";

export async function GET() {
  try {
    return NextResponse.json(
      { hits: await trending() },
      { headers: { "Cache-Control": "public, s-maxage=600" } }
    );
  } catch (e) {
    const status = e instanceof CGError ? e.status : 502;
    return NextResponse.json({ error: (e as Error).message, hits: [] }, { status });
  }
}
