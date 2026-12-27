<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->


## App structure

- Use a light Android activity theme and disable WebView automatic darkening with API guards so native rendering preserves the web artwork's colors.
- Keep the imported Quran app and its feature modules under `src/quran/` and `src/routes/`, while preserving the host's `src/start.ts`, `src/router.tsx`, `src/server.ts`, and pinned TanStack versions so the existing preview runtime remains intact.
- Keep Android launcher icon and splash assets synchronized with the supplied brand artwork across all density variants, so the installed app matches the web startup experience.
- Android builds (`CAPACITOR_BUILD=1`, via `cap:sync`) switch TanStack Start to SPA mode with a prerendered `index.html`, because the APK loads files offline and has no server; web builds stay server-rendered.
- The AdMob app ID must live in `android/app/src/main/AndroidManifest.xml` (via `@string/admob_app_id`) as well as `capacitor.config.ts`, because Google Mobile Ads crashes at launch without the manifest entry.
- Illuminated Book answers are composed on the device with no AI or server: `ask-illuminated.ts` ranks the bundled Quran/tafsir/hadith, then quotes matching excerpts from per-verse reference books on jsDelivr (`REFERENCE_BOOKS`); without internet it answers from the bundled texts alone, because the owner wants no dependency on Lovable or Gemini. `illuminated-question.ts` maps dialect words and detects the question kind, which picks the books and the answer's wording; Bukhari, Muslim and the sahih/hasan hadiths of the four Sunan are searched online and held in memory only.
- Murattal and mujawwad stream from mp3quran (CBR 128 kbps, so the media element seeks exactly) and are cached only by a download button; no recitation audio is bundled.

- Bundle the Arabic Quran, Muhammad Asad English meanings and Forty Nawawi; other hadith, tafsir and translations stay online and are stored only by a download button, because English reading must work without internet or extra downloads.
- Player auto-advance tags each audio source with its surah number so a stale source from the previous surah is never loaded or played.
- Both recitation players use the shared media-clock hook and source identity; derive time from the audio element and seekable ranges, never estimated timers, to prevent drift and stale durations; the hook pins the total once known, because VBR seeks make the browser stretch it near the end.
- Keep Qibla alignment in a pure angle-comparison helper with hysteresis, and expire missing sensor readings so the light cannot falsely remain green. Compass readings pass through the pure helpers in `compass-filter.ts` (smoothing, steadiness over recent readings, flat-phone check), and the light turns green only on a steady reading from a flat phone, because magnetic interference can point at the Qibla by accident.
- Keep app wording in the shared Arabic/English language provider, so the choice persists.
- Interstitials are preloaded and shown only synchronously with a page change (never when a load finishes later), and the shared banner-only path predicate is checked before showing, so no full-screen ad appears while the user stays on a page.
- Fixed overlays and bottom sheets offset their bottom by `--ad-banner-height`, because the native banner is drawn over the WebView.
- Load all application fonts from installed Fontsource packages in both stylesheets, using their declared family names, so APK text retains its typography without network access.
- Resolve devotional content through the shared local translation dictionary, load language-specific bundled hadith/tafsir editions, and keep favorite IDs independent of language so switching never loses saved items.

- Build all quiz levels from shared bank templates with explicit per-question difficulty and stage quotas, so content, progression and saved levels use the same rules.
- Initialize the daily question clock when local progress is first loaded without incrementing the display count, so startup cannot compete with first-run onboarding.

- Android builds compile JS/CSS for older WebViews (Chrome 79+, minSdk 24 = Android 7), so older phones can run the APK.
- The phone back button goes back through WebView history and exits the app only when there is no previous page (MainActivity callback).
- Personal data (listening/reading position, notes, memorization plan, stats) stays in localStorage via `src/quran/lib/personal-store.ts`; memorization rules are pure functions in `src/quran/lib/hifz.ts` with tests, so nothing personal leaves the phone.
- The murattal player's resume, speed, sleep timer and A–B/repeat-count features hang off the existing exact-seek `seekTo`, so resumed and looped positions stay frame-accurate.
- Unified search matches and highlights via `normalizeWithMap` in `quran-search.ts`, so diacritic-free queries highlight the original diacritized words.
- Share-as-image draws on a canvas and uses @capacitor/share + filesystem on native (WebView has no Web Share for files).
- The Android home-screen widget reads prayer times the prayer page pushes through the `PrayerWidget` plugin (SharedPreferences) and re-schedules itself after each prayer.
- Memorization reminders (ids 3, 4) are scheduled inside `applyReminders`, because it cancels and re-creates every pending notification.
- The Arabic Quran is bundled, so reading it never needs internet.
- Sira and history books for the Illuminated Book stay online (OpenITI on raw.githubusercontent, pinned to a commit): the app bundles only chapter titles, byte positions and a few telling words from each chapter's text (`public/data/history`, rebuilt by `scripts/build-history-index.py`) and reads one chapter with a Range request, because whole books are 3–35 MB; jsDelivr cannot be used here since it ranges over the compressed file.
- The memorization plan is a home screen whose screens (memorize, review) open through the `/hifz` search params, so each has its own back step and the phone back button returns to the plan.
- Online books (tafsir, hadith, translations, history) are fetched through `src/quran/lib/mirror.ts`, which retries the same path in the owner's fork (`MIRROR_OWNER`), so content survives if an upstream repository disappears.
- Bundled videos are H.264 tagged BT.709 limited range, because untagged video lets each phone decoder guess the color matrix and shift the colors.
- The Android build runs `scripts/android-css-compat.mjs` on the built stylesheet (color-mix opacity → `hsl(var() / a)`, vh before dvh/svh, a `transform` fallback for translate/scale/rotate), because WebViews older than Chrome 111 drop these and show solid gold surfaces and shifted sizes; keep new CSS features covered there.
- `prepare-android-build.mjs` first copies a newer `.output/public` build into `dist/client` (`syncWebBuild`), because outside Lovable the build writes to `.output/public` while Capacitor's `webDir` stays `dist/client`.
- The Android activity declares `android:colorMode="wideColorGamut"`, so the phone colour-manages the WebView like Chrome instead of stretching its sRGB colours in vivid screen modes (which tints the cream/gold palette yellow without showing in screenshots).
- Fix the screen yellow cast only with the native WebView filter (`DisplayTonePlugin`, 0 = off), never CSS, so authored colors and sizes stay.
- `android/app/build.gradle` fails the build when `assets/public` is older than `src/` (`checkWebBuildFresh`), because a skipped `cap:sync` silently ships an old web app.
- Every ad request goes through `init()` in `ads.ts`, which asks Google's consent service (UMP) first and requests no ad unless it answers `canRequestAds`, because AdMob policy requires consent in Europe; Settings shows the privacy-options entry only when Google requires it.
- The Android back callback re-enables itself after handing the press to the system, because Android 12+ keeps the activity alive in the background.
- Illuminated Book answers counting questions about the Quran itself (verses, letters, words, surahs, one surah's verses) from `quran-facts.ts` before any search, because no verse states them and the search returned unrelated verses.
