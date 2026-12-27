import { describe, expect, it } from "vitest";
import { readHadithList } from "@/quran/lib/hadith-list";

describe("offline hadith list", () => {
  it("drops the rows that carry no hadith text", () => {
    const book = {
      hadiths: [
        { hadithnumber: 1, text: "" },
        { hadithnumber: 2, text: "   " },
        { hadithnumber: 3, text: "  only this one  " },
      ],
    };
    expect(readHadithList(book)).toEqual([{ hadithnumber: 3, text: "only this one" }]);
  });

  it("reads the arab field the bundled arabic books use", () => {
    expect(readHadithList({ hadith: [{ hadithnumber: 7, arab: "حديث", text: "" }] })).toEqual([
      { hadithnumber: 7, text: "حديث" },
    ]);
  });
});
