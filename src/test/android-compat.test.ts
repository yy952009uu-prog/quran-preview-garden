import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
// @ts-expect-error plain build script without type declarations
import { androidCssCompat } from "../../scripts/android-css-compat.mjs";
// @ts-expect-error plain build script without type declarations
import { syncWebBuild } from "../../scripts/prepare-android-build.mjs";

describe("Android stylesheet for older phone WebViews", () => {
  it("keeps translucent theme colors translucent instead of solid", () => {
    const out: string = androidCssCompat(".a{border-color:hsl(var(--accent))}@supports (color:color-mix(in lab, red, red)){.a{border-color:color-mix(in oklab, hsl(var(--accent)) 40%, transparent)}}");
    expect(out).toBe(".a{border-color:hsl(var(--accent))}.a{border-color:hsl(var(--accent) / 40%)}");
  });
  it("leaves color mixes it cannot rewrite behind their support check", () => {
    const css = "@supports (color:color-mix(in lab, red, red)){.a{color:color-mix(in oklab, currentcolor 50%, transparent)}}";
    expect(androidCssCompat(css)).toBe(css);
  });
  it("keeps a var() value valid on old WebViews and adds dvh only where it is understood", () => {
    expect(androidCssCompat(".a{padding:0 11vw calc(22dvh + var(--nav))}").replace(/\n/g, "")).toBe(
      ".a{padding:0 11vw calc(22vh + var(--nav))}@supports (height:1dvh){.a{padding:0 11vw calc(22dvh + var(--nav))}}",
    );
  });
  it("repeats layered rules without the layer for WebViews that drop @layer, before unlayered rules", () => {
    const out: string = androidCssCompat("@layer base,utilities;@layer utilities{.u{color:red}}@layer base{.b{color:blue}}.own{color:green}").replace(/\n/g, "");
    expect(out).toBe(
      "@layer base,utilities;@supports not (text-emphasis:dot){.b{color:blue}.u{color:red}}@layer utilities{.u{color:red}}@layer base{.b{color:blue}}.own{color:green}",
    );
  });
  it("gives dvh and svh sizes a vh value first", () => {
    expect(androidCssCompat(".a{min-height:calc(100dvh - 3rem)}")).toBe(".a{min-height:calc(100vh - 3rem);min-height:calc(100dvh - 3rem)}");
  });
  it("writes translate, rotate and scale as one transform only where they are unknown", () => {
    const out: string = androidCssCompat(".s{--tw-scale-x:95%;--tw-scale-y:95%;scale:var(--tw-scale-x) var(--tw-scale-y)}.r{rotate:180deg}");
    expect(out).toContain(".s{--tw-scale-x:95%;--tw-scale-y:95%;scale:var(--tw-scale-x) var(--tw-scale-y)}");
    expect(out).toContain("@supports not (translate:0px){.s{--compat-scale-x:0.95;--compat-scale-y:0.95;transform:translate(");
    expect(out).toContain("@supports not (translate:0px){.r{--compat-rotate:180deg;transform:");
  });
});

describe("Android web build folder", () => {
  it("copies a newer .output/public build into dist/client", async () => {
    const root = mkdtempSync(join(tmpdir(), "web-build-"));
    try {
      mkdirSync(join(root, ".output/public/assets"), { recursive: true });
      mkdirSync(join(root, "dist/client"), { recursive: true });
      writeFileSync(join(root, "dist/client/index.html"), "old");
      utimesSync(join(root, "dist/client/index.html"), new Date(1000), new Date(1000));
      writeFileSync(join(root, ".output/public/index.html"), "new");
      writeFileSync(join(root, ".output/public/assets/app.js"), "js");
      await syncWebBuild(root);
      expect(readFileSync(join(root, "dist/client/index.html"), "utf8")).toBe("new");
      expect(existsSync(join(root, "dist/client/assets/app.js"))).toBe(true);
    } finally { rmSync(root, { recursive: true, force: true }); }
  });
  it("keeps dist/client when there is no .output/public build", async () => {
    const root = mkdtempSync(join(tmpdir(), "web-build-"));
    try {
      mkdirSync(join(root, "dist/client"), { recursive: true });
      writeFileSync(join(root, "dist/client/index.html"), "only");
      await syncWebBuild(root);
      expect(readFileSync(join(root, "dist/client/index.html"), "utf8")).toBe("only");
    } finally { rmSync(root, { recursive: true, force: true }); }
  });
});
