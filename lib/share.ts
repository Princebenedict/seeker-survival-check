export type ShareOutcome = "shared" | "link" | "downloaded" | "cancelled";

export function buzz(ms = 10) {
  try {
    navigator.vibrate?.(ms);
  } catch {
    /* not supported */
  }
}

export async function shareCard(a: { id: string; name: string; percentile: number | null }): Promise<ShareOutcome> {
  const url = `${location.origin}/t/${encodeURIComponent(a.id)}`;
  const text =
    a.percentile !== null
      ? `${a.name} outlasts ${a.percentile} of every 100 tokens on Seeker Survival Check.`
      : `${a.name} on Seeker Survival Check.`;
  try {
    const res = await fetch(`/api/card/${encodeURIComponent(a.id)}`);
    if (!res.ok) throw new Error("card");
    const blob = await res.blob();
    const file = new File([blob], `${a.id}-survival.png`, { type: "image/png" });
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file], text: `${text} ${url}` });
      return "shared";
    }
    if (navigator.share) {
      await navigator.share({ title: a.name, text, url });
      return "link";
    }
    const href = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = href;
    link.download = file.name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(href), 4000);
    return "downloaded";
  } catch (e) {
    if ((e as Error).name === "AbortError") return "cancelled";
    if (navigator.share) {
      try {
        await navigator.share({ title: a.name, text, url });
        return "link";
      } catch {
        return "cancelled";
      }
    }
    throw e;
  }
}

export async function copyLink(id: string) {
  await navigator.clipboard.writeText(`${location.origin}/t/${encodeURIComponent(id)}`);
}
