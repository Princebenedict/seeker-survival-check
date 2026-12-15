import { analyze } from "@/lib/analyze";
import { renderCard } from "@/lib/card";

export async function GET(req: Request, { params }: { params: { id: string } }) {
  const landscape = new URL(req.url).searchParams.get("f") === "og";
  try {
    return await renderCard(await analyze(params.id), landscape);
  } catch (e) {
    return new Response((e as Error).message || "Card unavailable", { status: 502 });
  }
}
