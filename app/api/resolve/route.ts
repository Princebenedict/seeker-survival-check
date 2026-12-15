import { NextRequest, NextResponse } from "next/server";
import { CGError, resolveAddress } from "@/lib/coingecko";

export async function GET(req: NextRequest) {
  const kind = req.nextUrl.searchParams.get("kind");
  const value = req.nextUrl.searchParams.get("value") ?? "";
  if ((kind !== "evm" && kind !== "solana") || value.length < 30 || value.length > 60) {
    return NextResponse.json({ error: "That does not look like a contract address." }, { status: 400 });
  }
  try {
    return NextResponse.json({ id: await resolveAddress(kind, value) });
  } catch (e) {
    const status = e instanceof CGError ? e.status : 502;
    return NextResponse.json({ error: (e as Error).message }, { status });
  }
}
