# PillTrack v1.4.0

A tiny, mobile-first Progressive Web App for recording Acamol (paracetamol), Advil (ibuprofen) and Optalgin (metamizole/dipyrone). Vanilla HTML, CSS and JavaScript; no dependencies, backend, account, or analytics. English and Hebrew.

## Deploy on GitHub Pages

1. Create a repository named `pilltrack` (or any name) on GitHub. A public repository is suitable for free GitHub Pages hosting, because the source contains no personal records. **Never commit personal medication history or exported backups.**
2. Upload the contents of this folder (not the enclosing folder) to the root of the `main` branch. Keep the `icons/` directory intact. `tests/` is optional and is for developers only. All root HTML/CSS/JS files and the manifest are needed.
3. In the repository, open **Settings → Pages**. Under Build and deployment, choose **Deploy from a branch**, select `main` and `/ (root)`, and click **Save**.
4. Open the published HTTPS address shown by GitHub Pages. Typically it looks like `https://YOUR-USERNAME.github.io/pilltrack/`.
5. On the Android phone, open the page in Chrome. Use Chrome's menu → **Install app** or **Add to Home screen** (wording varies). Open once while online so the service worker can cache the assets.

For a local preview, run `python3 -m http.server 8000` in this folder, then visit `http://localhost:8000/`. Opening index.html directly via file:// is not a supported installation or persistence test.

## Before use — automatic label calculations

PillTrack is a medication-recording and arithmetic tool, not a clinically validated medical device. Version 1.4 automatically displays independent timing calculations against the official adult product-label limits, without requiring a confirmed personal plan. The calculations are based only on logged doses. They do not determine whether a medicine is appropriate after surgery or whether medicines can be combined. A completed countdown is not an instruction to take a dose. A stricter, genuinely clinician-confirmed plan can be entered in Settings; when enabled it replaces label mode. A confirmed but incomplete plan blocks checks rather than falling back to label mode.

| Medication | Usual interval | Absolute minimum | Whole tablets per dose | Maximum mg per rolling 24 hours | Maximum dosing occasions |
|---|---|---|---|---|---|
| Acamol 500 mg | 4–6 h | 4 h | 1–2 | 4000 | Not separately specified by cited label |
| Advil 200 mg | 6–8 h | 4 h | 1–2 | 1200 | 3 |
| Advil Forte 400 mg | 6–8 h | 4 h | 1 | Same shared 1200 | Same shared 3 |
| Optalgin 500 mg | 6–8 h | 6 h | 1–2 | 4000 | 4 |

Sources (Israeli Ministry of Health): [Acamol](https://mohpublic.z6.web.core.windows.net/IsraelDrugs/Rishum01_14_100532724.pdf), [Advil 200 mg](https://mohpublic.z6.web.core.windows.net/IsraelDrugs/Rishum01_2_281740922.pdf) and [Advil Forte 400 mg](https://mohpublic.z6.web.core.windows.net/IsraelDrugs/Rishum_20_510583121.pdf), [Optalgin](https://mohpublic.z6.web.core.windows.net/IsraelDrugs/Rishum01_26_398087125.pdf). These are upper bounds, not target doses. Optalgin reference is for adults above 53 kg; older people, organ impairment and other conditions may require lower doses. The app supports whole tablets/capsules of the listed strengths only. Verify the actual packages before recording; Advil strength must be explicitly selected when logging a dose (or marked unknown). Both hypothetical strengths are always shown in automatic mode, even if a previous unconfirmed plan specified a preferred strength. The two strengths share one ibuprofen total and one count of dosing occasions.

Combination references: [Hadassah postoperative guidance](https://he.hadassah.org.il/patient-information/instructions-for-continuing-treatment-after-surgery-in-a-day-hospital/) describes an anti-inflammatory such as Advil alongside either Acamol or Optalgin in postoperative plans. [NHS ibuprofen guidance](https://www.nhs.uk/medicines/ibuprofen-for-adults/) describes ibuprofen with paracetamol for suitable adults. Neither establishes a safe universal triple-drug regimen or a universal cross-drug spacing rule. No cross-drug timing is guessed or automatically approved. Ask the surgical ward or pharmacist before combining drugs. Advil can be unsuitable with bleeding risk, kidney problems, stomach ulcers, blood thinners or other NSAIDs. Do not rely on an arbitrary gap to remove interactions.

The tracker stores timestamp, tablet quantity and strength of each entry, not just elapsed timers. At precisely 24 hours an entry leaves the rolling total but remains in history. The label check computes separate hypothetical timings for every supported tablet quantity, using the latest of the minimum same-drug interval and expiration of relevant daily mg/occasion restrictions. Unknown recent strengths, future timestamps, invalid data and recent recorded label violations block automatic checks. Warnings about possible excess can appear while recording and after saving, but actual doses can always be recorded to preserve an accurate history. No guarantee of safety follows from an absence of warnings or from the expiration of a warning. Historical warnings are limited to the recent rolling window. If overdose is suspected, contact the Israel Poison Information Center at 04-7771900 (24/7) or urgent medical help immediately, even without symptoms. Severe/worsening postoperative pain, fever or bleeding needs medical review. Stop Optalgin and seek urgent medical attention for fever, chills, sore throat or painful mouth sores.

Record all relevant doses, including hospital doses. Other products containing the same active ingredients (e.g. Percocet or combination cold medicines) are not supported by this three-product log. If other medicines are involved, a dose is missing, or the product strength is unknown, totals can be incomplete and must not be relied on. There is no dose recommendation, automatic alternation or treatment ranking. The earliest timing is arithmetic only, not a recommendation. Personal clinical plans with contraindicated combinations, variable doses or more complex instructions are not supported by the fixed-plan mode.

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

## Verification of this delivery

Version 1.1 adds label ceilings, label-history warnings and maximum dosing occasions. See the tests for calculation coverage. Version 1.0 was previously checked using simulated browser storage. 26 calculation tests passed. The v1.1 mobile UI smoke test used simulated storage; it verified the official reference rows, dosing-occasion fields, logged-dose warning and Hebrew interface. Direct browser navigation to a mock HTTPS origin was blocked in the authoring environment. On-device UI, real storage, offline and notification testing remain necessary. This app has not undergone clinical validation. Existing backups are accepted; plans missing required dosing-occasion caps remain unconfigured until updated and reconfirmed.

## Version 1.2 changes

Acamol is yellow, Advil is blue, and Optalgin remains purple. The main cards display adult package ceilings as reference, including Advil 200 mg (six capsules) and 400 mg (three capsules) with a shared 1,200 mg and three-occasion limit. Settings can reload numeric label limits, which clears fixed doses and cross-medication approvals. No personal plan is automatically enabled. Advil label: https://mohpublic.z6.web.core.windows.net/IsraelDrugs/Rishum01_16_192313824.pdf . On-device tests remain outstanding.

## Version 1.3 verification

43 deterministic calculation tests passed (including 12 new label-arithmetic tests). Syntax checks passed for core.js and app.js. A mobile-size Chromium smoke test with simulated in-memory localStorage passed automatic calculations, both Advil strengths, one/two tablet rows, pre-save excess warnings, edit/delete/undo, Hebrew RTL and possible-excess blocking. Actual Android installation, persistence, offline behavior and notifications still require on-device testing. No clinical validation has been performed. Existing records are preserved by the unchanged storage key; back up before updating.


## Version 1.4 changes and verification

Automatic label timers require no setup. The main screen no longer prompts for configuration in normal label mode. The optional clinician-specific fixed plan is collapsed inside Settings; a previously confirmed plan is preserved rather than silently replaced by less restrictive label arithmetic. Automatic mode shows both Advil strengths and all supported whole-tablet dose sizes, with explicit strength selection when recording Advil. No additional cross-medication interval is added in automatic mode; simultaneous records of different active ingredients do not conflict or reset each other's timers. This is arithmetic only, not permission to continue a supervised hospital combination at home or to use all three maximum doses. Record all relevant hospital and home doses before relying on the numbers.

47 deterministic calculation tests passed, including simultaneous three-drug logging, independent countdowns, the shared ibuprofen interval across formulations, and automatic calculations with no setup. A mobile-sized Chromium UI smoke test passed no-setup workflow, collapsed optional plan, explicit strength selection, per-quantity results, all-medications-waiting summary, warnings, edit/delete/undo and Hebrew RTL, using simulated in-memory localStorage. Actual Android storage, service-worker installation/offline behavior and notification delivery are not verified in this environment.
