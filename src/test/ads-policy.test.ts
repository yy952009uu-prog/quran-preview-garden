import { beforeEach, describe, expect, it, vi } from "vitest";

const ads = vi.hoisted(() => ({
  initialize: vi.fn().mockResolvedValue(undefined),
  addListener: vi.fn().mockResolvedValue({ remove: vi.fn().mockResolvedValue(undefined) }),
  prepareInterstitial: vi.fn().mockResolvedValue(undefined),
  showInterstitial: vi.fn().mockResolvedValue(undefined),
  prepareRewardVideoAd: vi.fn().mockResolvedValue(undefined),
  showRewardVideoAd: vi.fn().mockResolvedValue(undefined),
  showBanner: vi.fn().mockResolvedValue(undefined),
  requestConsentInfo: vi.fn(),
  showConsentForm: vi.fn(),
}));
const consent = (status: string, canRequestAds: boolean, form = true) =>
  ({ status, canRequestAds, isConsentFormAvailable: form, privacyOptionsRequirementStatus: status === "NOT_REQUIRED" ? "NOT_REQUIRED" : "REQUIRED" });
vi.mock("@capacitor/core", () => ({ Capacitor: { isNativePlatform: () => true } }));
vi.mock("@capacitor-community/admob", () => ({
  AdMob: ads,
  BannerAdPluginEvents: { SizeChanged: "size", FailedToLoad: "failed" },
  RewardAdPluginEvents: { Rewarded: "reward", Dismissed: "dismissed", FailedToShow: "failed" },
  BannerAdPosition: { BOTTOM_CENTER: "bottom" },
  BannerAdSize: { ADAPTIVE_BANNER: "adaptive" },
  AdmobConsentStatus: { NOT_REQUIRED: "NOT_REQUIRED", OBTAINED: "OBTAINED", REQUIRED: "REQUIRED", UNKNOWN: "UNKNOWN" },
  PrivacyOptionsRequirementStatus: { NOT_REQUIRED: "NOT_REQUIRED", REQUIRED: "REQUIRED", UNKNOWN: "UNKNOWN" },
}));

beforeEach(() => {
  vi.resetModules();
  vi.clearAllMocks();
  ads.prepareInterstitial.mockResolvedValue(undefined);
  ads.requestConsentInfo.mockResolvedValue(consent("NOT_REQUIRED", true, false));
  window.history.replaceState({}, "", "/");
});

describe("native banner-only enforcement", () => {
  it.each(["/prayer-times", "/qibla", "/quran-audio/1", "/quran-tajweed/1", "/quran-written/1"])("blocks all full-screen ads on %s", async path => {
    const { onPageChange, showRewarded } = await import("@/quran/lib/ads");
    await onPageChange("/hadith"); // an image ad is loaded and waiting
    window.history.replaceState({}, "", path);
    await onPageChange(path);
    expect(await showRewarded()).toBe(false);
    expect(ads.showInterstitial).not.toHaveBeenCalled();
    expect(ads.prepareRewardVideoAd).not.toHaveBeenCalled();
    expect(ads.showRewardVideoAd).not.toHaveBeenCalled();
  });
});

describe("image ads appear only at the moment of navigation", () => {
  it("never shows an ad that finished loading after the page opened", async () => {
    window.history.replaceState({}, "", "/hadith");
    const { onPageChange } = await import("@/quran/lib/ads");
    await onPageChange("/hadith");
    expect(ads.prepareInterstitial).toHaveBeenCalledOnce();
    expect(ads.showInterstitial).not.toHaveBeenCalled();
  });

  it("shows the already loaded ad on the next page change", async () => {
    const { onPageChange } = await import("@/quran/lib/ads");
    await onPageChange("/hadith");
    window.history.replaceState({}, "", "/duas");
    await onPageChange("/duas");
    expect(ads.showInterstitial).toHaveBeenCalledOnce();
  });

  it("waits ten minutes before the next image ad", async () => {
    const { onPageChange } = await import("@/quran/lib/ads");
    await onPageChange("/hadith");
    await onPageChange("/duas");
    await onPageChange("/hadith");
    await onPageChange("/duas");
    expect(ads.showInterstitial).toHaveBeenCalledOnce();
  });
});

describe("ad consent where the law requires it", () => {
  it("asks for consent before the first ad and requests no ad when it is not granted", async () => {
    ads.requestConsentInfo.mockResolvedValue(consent("REQUIRED", false));
    ads.showConsentForm.mockResolvedValue(consent("REQUIRED", false));
    const { onPageChange, setBanner, showRewarded, adPrivacyOptionsRequired } = await import("@/quran/lib/ads");
    await onPageChange("/hadith");
    await setBanner(true);
    expect(await showRewarded()).toBe(false);
    expect(ads.showConsentForm).toHaveBeenCalled();
    expect(ads.prepareInterstitial).not.toHaveBeenCalled();
    expect(ads.showBanner).not.toHaveBeenCalled();
    expect(ads.prepareRewardVideoAd).not.toHaveBeenCalled();
    expect(await adPrivacyOptionsRequired()).toBe(true);
  });

  it("loads ads once the user has answered the consent form", async () => {
    ads.requestConsentInfo.mockResolvedValue(consent("REQUIRED", false));
    ads.showConsentForm.mockResolvedValue(consent("OBTAINED", true));
    const { onPageChange } = await import("@/quran/lib/ads");
    await onPageChange("/hadith");
    expect(ads.showConsentForm).toHaveBeenCalledOnce();
    expect(ads.prepareInterstitial).toHaveBeenCalledOnce();
  });

  it("shows no form and no privacy entry where consent is not required", async () => {
    const { onPageChange, adPrivacyOptionsRequired } = await import("@/quran/lib/ads");
    await onPageChange("/hadith");
    expect(ads.showConsentForm).not.toHaveBeenCalled();
    expect(ads.prepareInterstitial).toHaveBeenCalledOnce();
    expect(await adPrivacyOptionsRequired()).toBe(false);
  });

  it("requests no ad when the consent check itself fails", async () => {
    ads.requestConsentInfo.mockRejectedValue(new Error("offline"));
    const { onPageChange } = await import("@/quran/lib/ads");
    await onPageChange("/hadith");
    expect(ads.prepareInterstitial).not.toHaveBeenCalled();
  });
});
