# PillTrack v1.2.0

A tiny, mobile-first Progressive Web App for recording Acamol (paracetamol), Advil (ibuprofen) and Optalgin (metamizole/dipyrone). Vanilla HTML, CSS and JavaScript; no dependencies, backend, account, or analytics. English and Hebrew.

## Deploy on GitHub Pages

1. Create a repository named `pilltrack` (or any name) on GitHub. A public repository is suitable for free GitHub Pages hosting, because the source contains no personal records. **Never commit personal medication history or exported backups.**
2. Upload the contents of this folder (not the enclosing folder) to the root of the `main` branch. Keep the `icons/` directory intact. `tests/` is optional and is for developers only. All root HTML/CSS/JS files and the manifest are needed.
3. In the repository, open **Settings → Pages**. Under Build and deployment, choose **Deploy from a branch**, select `main` and `/ (root)`, and click **Save**.
4. Open the published HTTPS address shown by GitHub Pages. Typically it looks like `https://YOUR-USERNAME.github.io/pilltrack/`.
5. On the Android phone, open the page in Chrome. Use Chrome's menu → **Install app** or **Add to Home screen** (wording varies). Open once while online so the service worker can cache the assets.

For a local preview, run `python3 -m http.server 8000` in this folder, then visit `http://localhost:8000/`. Opening index.html directly via file:// is not a supported installation or persistence test.

## Before use

This is a medication **recording tool**, not medical advice or a validated medical device. The tablet strengths listed are product choices; verify the exact packages. Acamol and Optalgin are initially set to the supplied 500 mg assumptions, while Advil is initially unknown (200 or 400 mg selectable at entry). The official adult label minimum intervals, mg ceilings and applicable dose-count ceilings are prefilled. Fixed doses and cross-drug gaps remain empty and clinical confirmation is required. Existing untouched plans receive the same presets without losing history; custom plans remain unchanged. Settings includes a separate official adult product-label reference with Ministry of Health links. The app flags recorded violations of general label ceilings, but absence of a warning does not establish safety. Do not infer an approved personal plan from the product labels or tests.

Logging and elapsed-time tracking work without a dosing plan. Ask a pharmacist or the surgical team to confirm the actual postoperative plan, including the exact products, approved fixed single dose, minimum same-drug intervals, rolling 24-hour maximum in mg and dosing occasions (required for Advil and Optalgin), all directional cross-medication spacing, other medicines, and patient-specific restrictions. Use Settings to review the prefilled limits, enter the confirmed fixed doses, strength and combination permissions, and confirm that every relevant dose is recorded. A zero cross-medication gap is allowed only if the clinician explicitly confirms it. The app cannot handle prohibited combinations, additional medicines containing the same ingredients, changing/variable doses, food or time-of-day restrictions, tapering, organ impairment, or other complex instructions. Do not enable its plan checks in those situations. The app checks the supplied fixed dose against the recorded rules, not whether medication is clinically appropriate.

The tracker stores timestamp, tablet quantity and actual strength for each entry. At precisely 24 hours an entry leaves the rolling total, but remains in history. Unknown strengths prevent plan checks. An entry that conflicts with the configured plan can be recorded, but further checks are blocked while the exception is relevant. If a possible overdose occurs, contact urgent medical help or a poison centre immediately; do not wait for a timer. Edits/deletions/backdated entries prompt history reconfirmation. Changing an entered product strength from the confirmed plan disables checks until reconfirmed.

## Privacy and reliability

- Records remain in this browser's localStorage. No medication data is sent to GitHub or any server by this app. The public GitHub repository contains app code only.
- Use one device, one browser profile, and preferably one app window. Local storage can be cleared/evicted; maintain a backup. The app cannot distinguish a freshly cleared storage from a new installation. The log does not sync between devices. Export/import backups via Settings; imported plans require renewed confirmation. Backups contain private medication history, so store them securely.
- Browser reminders are optional and best-effort while the app is running. The app does not schedule dependable background alarms; Android/browser sleep can delay or suppress reminders. Verify the actual phone behavior before relying even on foreground reminders. A native Android wrapper (such as Capacitor) is the next step for scheduled device notifications.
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
