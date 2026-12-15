import { NextRequest, NextResponse } from "next/server";
import { CGError, searchCoins } from "@/lib/coingecko";

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q")?.trim() ?? "";
  if (q.length < 2) return NextResponse.json({ hits: [] });
  try {
    return NextResponse.json({ hits: await searchCoins(q.slice(0, 80)) });
  } catch (e) {
    const status = e instanceof CGError ? e.status : 502;
    return NextResponse.json({ error: (e as Error).message, hits: [] }, { status });
  }
}
