import { afterEach, describe, expect, it, vi } from "vitest";
import { booksFor, loadReferenceText } from "@/quran/lib/ask-illuminated";
afterEach(() => vi.unstubAllGlobals());

describe("online reference library", () => {
  it("uses all six tafsir books, prioritizing the question kind", () => {
    expect(booksFor("ruling").map(book => book.id)).toEqual(["qurtubi", "saadi", "ibnkathir", "baghawi", "tabari", "wasit"]);
  });
  it("opens the surah edition when a per-verse reference is missing", async () => {
    const fetcher = vi.fn(async (address: string) => address.endsWith("/ar-test/2.json")
      ? Response.json([{ surah: 2, ayah: 1, text: "شرح الآيات" }])
      : Response.json({}, { status: 404 }));
    vi.stubGlobal("fetch", fetcher);
    expect(await loadReferenceText("ar-test", 2, 3)).toBe("شرح الآيات");
    expect(fetcher).toHaveBeenCalledWith(expect.stringContaining("/ar-test/2.json"), expect.anything());
  });
});