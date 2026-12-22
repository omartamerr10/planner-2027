# 2027 planner

A living glass planner for your day, body and year. A core that breathes and beats at your own WHOOP numbers, a tank to fill, a bar to load, a goal to score in, a jar for good things.

**Open it: https://omartamerr10.github.io/planner-2027/**

It starts with sample data. Yours never goes in this repository in readable form.

## Put it on your phone or computer

| Where | How |
| --- | --- |
| iPhone | Safari, Share, Add to Home Screen |
| Android | Chrome, menu, Install app |
| Windows, Mac, Linux | Chrome or Edge, install icon in the address bar |
| Mac, Safari | File, Add to Dock |

It opens in its own window and works offline.

## Make it yours

Press **Make it mine**, or Settings, then **WHOOP, sync and my data**.

On iPhone, install it first and do this inside the installed app. It keeps its own data, separate from Safari.

1. **Bring my data.** In the planner inside Claude, not on the website: Settings, Copy everything. On the website, press **Paste and bring it in**.
2. **WHOOP, live.** Needs the one-time set-up below.
3. **Sync between devices.** Create a [fine-grained token](https://github.com/settings/personal-access-tokens/new) with only *Account permissions, Gists, Read and write*. Use the same token and passphrase on each device.

## WHOOP set-up, once

1. Create an app at [developer.whoop.com](https://developer-dashboard.whoop.com/).
   - Redirect URL: `https://omartamerr10.github.io/planner-2027/connect/`
   - Scopes: recovery, cycles, sleep, workout, body measurement, offline
2. In the website's set-up sheet press **Make one** to get a passphrase. Save it in your password manager.
3. In this repository: Settings, Secrets and variables, Actions, add three secrets:
   - `WHOOP_CLIENT_ID`
   - `WHOOP_CLIENT_SECRET`
   - `SYNC_PASSPHRASE`, the passphrase from step 2
4. Open the [connect page](https://omartamerr10.github.io/planner-2027/connect/), sign in to WHOOP, copy the code.
5. Actions, **WHOOP readings**, Run workflow, paste the code.
6. In the planner, enter the passphrase and connect.

After that it refreshes every hour by itself.

## What is private and what is not

- The code is public. The planner data stays in your browser.
- WHOOP readings are stored in the `planner-data` branch, encrypted with AES-256-GCM. The key comes from your passphrase. Anyone can download that file, so use the generated passphrase, not a short one.
- Sync uses one secret gist, encrypted the same way.
- WHOOP Age and Pace of Aging are not in WHOOP's API. They are typed in once a week.

## Files

| File | What it does |
| --- | --- |
| `index.html`, `app.js` | the planner |
| `site.js` | storage, encryption, sync and sample data for the website |
| `sw.js` | offline |
| `sync/whoop.mjs`, `.github/workflows/whoop.yml` | the hourly WHOOP job |
| `connect/` | the WHOOP sign-in return page |

Not a medical device. Fonts: Onest and Unbounded, SIL Open Font License.
