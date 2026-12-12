# PillTrack

A tiny, mobile-first Progressive Web App for recording Acamol (paracetamol), Advil (ibuprofen) and Optalgin (metamizole/dipyrone). Vanilla HTML, CSS and JavaScript; no dependencies, backend, account, or analytics. English and Hebrew.

## Deploy on GitHub Pages

1. Create a repository named `pilltrack` (or any name) on GitHub. A public repository is suitable for free GitHub Pages hosting, because the source contains no personal records. **Never commit personal medication history or exported backups.**
2. Upload the contents of this folder (not the enclosing folder) to the root of the `main` branch. Keep the `icons/` directory intact. `tests/` is optional and is for developers only. All root HTML/CSS/JS files and the manifest are needed.
3. In the repository, open **Settings → Pages**. Under Build and deployment, choose **Deploy from a branch**, select `main` and `/ (root)`, and click **Save**.
4. Open the published HTTPS address shown by GitHub Pages. Typically it looks like `https://YOUR-USERNAME.github.io/pilltrack/`.
5. On the Android phone, open the page in Chrome. Use Chrome's menu → **Install app** or **Add to Home screen** (wording varies). Open once while online so the service worker can cache the assets.

For a local preview, run `python3 -m http.server 8000` in this folder, then visit `http://localhost:8000/`. Opening index.html directly via file:// is not a supported installation or persistence test.

## Before use — automatic label calculations

PillTrack is a medication-recording and arithmetic tool, not a clinically validated medical device. PillTrack automatically displays independent timing calculations against the official adult product-label limits, without requiring a confirmed personal plan. The calculations are based only on logged doses. They do not determine whether a medicine is appropriate after surgery or whether medicines can be combined. A completed countdown is not an instruction to take a dose. A stricter, genuinely clinician-confirmed plan can be entered in Settings; when enabled it replaces label mode. A confirmed but incomplete plan blocks checks rather than falling back to label mode.

| Medication | Usual interval | Absolute minimum | Whole tablets per dose | Maximum mg per rolling 24 hours | Maximum dosing occasions |
|---|---|---|---|---|---|
| Acamol 500 mg | 4–6 h | 4 h | 1–2 | 4000 | Not separately specified by cited label |
| Advil 200 mg | 6–8 h | 4 h | 1–2 | 1200 | 3 |
| Advil Forte 400 mg | 6–8 h | 4 h | 1 | Same shared 1200 | Same shared 3 |
| Optalgin 500 mg | 6–8 h | 6 h | 1–2 | 4000 | 4 |

Sources (Israeli Ministry of Health): [Acamol](https://mohpublic.z6.web.core.windows.net/IsraelDrugs/Rishum01_14_100532724.pdf), [Advil 200 mg](https://mohpublic.z6.web.core.windows.net/IsraelDrugs/Rishum01_2_281740922.pdf) and [Advil Forte 400 mg](https://mohpublic.z6.web.core.windows.net/IsraelDrugs/Rishum_20_510583121.pdf), [Optalgin](https://mohpublic.z6.web.core.windows.net/IsraelDrugs/Rishum01_26_398087125.pdf). These are upper bounds, not target doses. Optalgin reference is for adults above 53 kg; older people, organ impairment and other conditions may require lower doses. The app supports whole tablets/capsules of the listed strengths only. Verify the actual packages before recording; Advil strength must be explicitly selected when logging a dose (or marked unknown). Both hypothetical strengths are always shown in automatic mode, even if a previous unconfirmed plan specified a preferred strength. The two strengths share one ibuprofen total and one count of dosing occasions.

Combination references: [Hadassah postoperative guidance](https://he.hadassah.org.il/patient-information/instructions-for-continuing-treatment-after-surgery-in-a-day-hospital/) describes an anti-inflammatory such as Advil alongside either Acamol or Optalgin in postoperative plans. [NHS ibuprofen guidance](https://www.nhs.uk/medicines/ibuprofen-for-adults/) describes ibuprofen with paracetamol for suitable adults. Neither establishes a safe universal triple-drug regimen or a universal cross-drug spacing rule. No cross-drug timing is guessed or automatically approved. Ask a clinician or pharmacist before combining drugs. Advil can be unsuitable with bleeding risk, kidney problems, stomach ulcers, blood thinners or other NSAIDs. Do not rely on an arbitrary gap to remove interactions.

The tracker stores timestamp, tablet quantity and strength of each entry, not just elapsed timers. At precisely 24 hours an entry leaves the rolling total but remains in history. The label check computes separate hypothetical timings for every supported tablet quantity, using the latest of the minimum same-drug interval and expiration of relevant daily mg/occasion restrictions. Unknown recent strengths, future timestamps, invalid data and recent recorded label violations block automatic checks. Warnings about possible excess can appear while recording and after saving, but actual doses can always be recorded to preserve an accurate history. No guarantee of safety follows from an absence of warnings or from the expiration of a warning. Historical warnings are limited to the recent rolling window. If overdose is suspected, contact the Israel Poison Information Center at 04-7771900 (24/7) or urgent medical help immediately, even without symptoms. Severe/worsening postoperative pain, fever or bleeding needs medical review. Stop Optalgin and seek urgent medical attention for fever, chills, sore throat or painful mouth sores.

Record all relevant doses, including doses taken elsewhere. Other products containing the same active ingredients (e.g. Percocet or combination cold medicines) are not supported by this three-product log. If other medicines are involved, a dose is missing, or the product strength is unknown, totals can be incomplete and must not be relied on. There is no dose recommendation, automatic alternation or treatment ranking. The earliest timing is arithmetic only, not a recommendation. Personal clinical plans with contraindicated combinations, variable doses or more complex instructions are not supported by the fixed-plan mode.

## Privacy and reliability

- Records remain in this browser's localStorage. No medication data is sent to GitHub or any server by this app. The public GitHub repository contains app code only.
- Use one device, one browser profile, and preferably one app window. Local storage can be cleared/evicted; maintain a backup. The app cannot distinguish a freshly cleared storage from a new installation. The log does not sync between devices. Export/import backups via Settings; imported plans require renewed confirmation. Backups contain private medication history, so store them securely.
- In-app timing reminders are enabled by default on fresh installations; existing reminder preferences are preserved. Device notifications require browser permission. All browser reminders are best-effort while the app is running. In label mode the reminder reports only a recorded timing threshold, not a suggestion to take medicine. The app does not schedule dependable background alarms; Android/browser sleep can delay or suppress reminders. Verify the actual phone behavior before relying even on foreground reminders. A native Android wrapper (such as Capacitor) is the next step for scheduled device notifications.
- Keep the phone's clock accurate. Device clock changes, missing doses, browser storage loss and outdated medication plans can produce inaccurate results. If uncertain, use the clinician's instructions rather than the app.
- Service worker caches are scoped to this GitHub Pages project. When deploying new app versions, change the `CACHE` version in `service-worker.js`, close open app tabs/windows and reopen online to allow activation. Do not clear site data just to update the app, because this may erase the log.

## Code

- `index.html` — mobile interface and dialogs
- `style.css` — responsive layout and RTL styling
- `core.js` — pure medication log and configurable plan calculations
- `app.js` — UI, local storage, editing, notifications and backups
- `manifest.json`, `service-worker.js`, `icons/` — install and offline support
- `tests/core.test.cjs` — deterministic tests of the product-label references and synthetic confirmed plans, **not dosing instructions**

Run the calculation tests: `node tests/core.test.cjs`.

## Medication visibility

Acamol and Optalgin are visible by default; enable Advil or change the selection in Settings. Hidden medicines do not appear in normal timing results or reminders, but their full history is retained and checked for possible excesses. Use history to add or correct any dose. The check screen lists only dose quantities within recorded limits, or the single nearest countdown if none are within limits. Existing clinician-specific plans are preserved.

## Dose recording and corrections

One entry represents one dosing occasion. The label allows 1–2 tablets of Acamol or Optalgin in a single dose, not an automatic extra tablet later. The official Optalgin leaflet does not define a supplementary-dose interval. The timer always calculates the next new dose and never treats unused single-dose capacity as permission to take another tablet sooner. Use Edit last dose to correct an inaccurate record of tablets actually taken together; separately timed tablets must be logged at their actual times. Do not edit past records to anticipate future tablets. The log is for one person only; different people must use separate browser profiles/devices.

## Verification

Run `node tests/core.test.cjs`. These are arithmetic tests, not clinical validation. Actual Android installation, storage, offline behavior and notification delivery still require device testing.

### V1.7 logging fix

The new Edit last dose control introduced in V1.6 was accidentally selected as the first button in each medication card. V1.7 explicitly binds the `.log-button` for new doses and keeps the edit control separate. The storage key and medication calculation engine are unchanged. The cache version is bumped to V1.7.0. All 58 arithmetic tests pass. Mobile-sized Chromium interaction tests with isolated simulated storage passed logging Acamol, Optalgin and Advil, correcting the last entry, restoring the saved history in a fresh page and opening the log dialog in Hebrew. Real Android and service-worker update behavior were not tested. After deploying, close all instances of the old app and reopen online. Do not clear site data to update, as this can erase history.

### V1.8 automatic updates
Deploy every file (including `update.html`) together. If an older worker keeps serving stale pages, visit the same PillTrack website in the same browser with `/update.html` appended to its project directory, then select Open PillTrack after the update succeeds. Do not erase website data. The new service worker downloads a full versioned bundle, bypasses the HTTP cache for installation, and activates without requiring every tab to close. The app checks on startup, return to foreground, every five minutes while visible and manually under Settings. It reloads only outside open dialogs. The original storage key and core.js are unchanged. For future releases update the version in index.html, app.js, service-worker.js and update.html, including asset query strings. Actual Samsung Internet behavior requires device testing.

Validation: core arithmetic suite and simulated service-worker lifecycle tests pass. Localhost access from the Chromium test environment was blocked by administrator policy, so live browser migration, offline reload, and Samsung installation remain unverified.
