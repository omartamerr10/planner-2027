# 2027 planner

A living glass planner for your day, body and year. A core that breathes and beats at your own WHOOP numbers, a garden that lives on the water you drink, a bar to load, a goal to score in, a jar for good things. It asks if you train today and reminds you an hour before.

**Next.** The card under the headline names the one thing to do now and takes the answer in a tap: training, water, creatine, a meal, the habit still open. Later hides it for an hour and a half. The bar below it opens the whole day.

**The plus button** takes anything in one line: `500 ml, 3 eggs, weight 75.4, bench 80kg 8,8,7, gym tomorrow 8pm, buy eggs`. English or Arabic. It shows what it understood before saving. What it is not sure of becomes a question and stays in the box. One undo takes that save back and nothing that came after it.

**Gym log.** Under Body, Training. Four routines or your own. It remembers every set, moves the weight up once all sets reach the top of the rep range, holds back when recovery is low, times the rest and marks records.

**Numbers to hit.** Goals for 2027 that count themselves, with a marker for where today should be. **Weekly review** closes the week in four steps and plans the training days of the next.

**Without WHOOP.** A three-tap check-in gives a readiness estimate, marked as one. Anything that writes to Apple Health can post steps, sleep, resting pulse, HRV and weight through a Shortcut: the bell, then Apple Health.

**Life** covers the rest: a flower with eight petals (sleep, move, food, calm, people, focus, growth, joy), a focus candle, a place to put worries down, people who drift away when you do not talk, an evening close-out, a bookshelf and what goes with your better moods.

**Food.** Type a line such as `200 g chicken, 150 g rice, 2 eggs`, in English or Arabic, scan a barcode, or copy a label once. 122 everyday foods and 32 dishes have plain names, and about 8,000 more come from the USDA database. It adds up calories, protein, carbs, fat, fibre, sugar, sodium and saturated fat, and says how much of the day was weighed and how much was guessed.

Calories burned come from WHOOP. Wrist devices are often [10 to 40% off](https://doi.org/10.3389/fdgth.2026.1820224), so after ten full food days and five weigh-ins the planner compares what you ate with what the scale did, and corrects the number. In a simulation of 200 made-up people, with a band that is typically 12% off and an honest food log, that halved the average error, from about 270 to 130 kcal a day.

**The garden.** Reach your water goal, 4 litres unless you change it, and a new plant stays for good. Under three quarters of the goal it wilts. Under half, or two dry days in a row, a plant dies. Trees, a pond and a lantern come with 7, 14 and 30 full days. Each day without added sugar brings a butterfly. More than a litre within an hour gets a warning instead of a reward, because kidneys clear about [0.5 to 1 litre an hour](https://pmc.ncbi.nlm.nih.gov/articles/PMC6735969/).

**Open it: https://omartamerr10.github.io/planner-2027/**

It starts with sample data. Yours never goes in this repository.

## Put it on your phone or computer

| Where | How |
| --- | --- |
| iPhone | Safari, Share, Add to Home Screen |
| Android | Chrome, menu, Install app |
| Windows, Mac, Linux | Chrome or Edge, install icon in the address bar |
| Mac, Safari | File, Add to Dock |

iPhones only allow notifications in the installed app, from iOS 16.4.

## Set-up, once

**1. The server.** A free Cloudflare Worker in your own account. It keeps devices in sync, reads WHOOP and sends the reminders.

1. Sign in at [dash.cloudflare.com](https://dash.cloudflare.com/), open **Workers & Pages**, **Create**, and import this repository from GitHub.
2. Leave every setting as it is. The name must stay `planner-2027`. Deploy.
3. Copy its address, `planner-2027.<yours>.workers.dev`.
4. In the planner press the bell, enter the address and choose a password. The first device to connect sets the password, so do this right away.

**2. Notifications.** On each device: the bell, then **Turn on notifications**.

**3. WHOOP.** The bell, then **Connect WHOOP**. It shows the two addresses to copy into a new app at [developer-dashboard.whoop.com](https://developer-dashboard.whoop.com/).

Every later device needs only the address and the password. Updates never ask for anything again.

## What it sends

| Alert | When |
| --- | --- |
| Training question | every day, once more four hours later if still open |
| Before training | 1 hour, or 30 min to 2 hours |
| After training | seconds after WHOOP has the workout |
| Morning recovery | when WHOOP has scored the night |
| Morning check-in | after waking, only when WHOOP has been silent |
| Plans | 10 minutes before each one |
| Supplements | at the time you set, once more if missed, and when a pack runs low |
| Water | every 90 minutes, or 45 min to 3 hours, since your last drink, until the goal is met or it is close to bedtime |
| Your garden | after waking: what grew or died |
| Added sugar | one question in the evening, and ten minutes after a craving |
| Food log | if nothing is logged a few hours after waking, and once in the evening |
| Weigh-in | every third day after waking, while you track food |
| Protein | only when behind |
| Focus candle | when it has burned down |
| Your people | when someone is drifting, and on birthdays |
| For your mind | one small idea for the area you left alone |
| Habits and mood, wind down | evening, from your own sleep hours |
| Weekly review, wins, WHOOP Age, red-day strain, WHOOP not syncing | when they apply |

Each has a switch and most have a time. Quiet hours hold everything back except training, plans and wind down.

## How WHOOP stays fresh

WHOOP calls the server when a sleep, recovery or workout is ready. The server also checks every ten minutes for day strain, and again when you open the planner. The first connection brings in your whole WHOOP history, and the server keeps it even if your membership ends. WHOOP Age is not in WHOOP's API, so it is typed in once a week.

## What is private

- The code is public. The data is not in it.
- Your plans, habits and WHOOP readings are stored in your browser and in your own Cloudflare account, readable by you and by nobody without the password.
- Two devices can change the same day, even offline: the changes are joined, entry by entry. If both changed the same single value, such as today's weight, the later one stays.
- The Apple Health key can only add readings. It cannot read anything, and making a new one switches the old one off.
- Scanning or searching a packaged product sends its number or name to Open Food Facts, through your server, and nothing else.
- The password never leaves your device. The server sees only a value derived from it, and stops guessing after eight wrong tries.
- What you type under *Put it down* is never stored or sent. Only a count is kept.
- Notifications are encrypted on the way to your phone. They can show health numbers on the lock screen: hide previews in your phone settings if you mind.
- Forgot the password? Delete the Worker, import it again, and connect a device that still has the data.

## Files

| File | What it does |
| --- | --- |
| `index.html`, `app.js`, `foods.json` | the planner. Built, so do not edit them by hand |
| `src/` | the source. `python3 src/build.py` rebuilds the site, and `src/out.html` for the copy inside Claude |
| `src/tests/` | browser and server checks. Their paths point at the machine they were written on |
| `site.js` | connection, alerts sheet and sample data for the website |
| `sw.js` | offline and showing notifications |
| `server/index.js` | sign-in, sync, WHOOP, the clock |
| `server/reminders.js` | what to say and when |
| `server/whoop.js`, `server/push.js` | WHOOP records, web push |
| `src/sync.js` | joins changes from two devices, and undo |
| `server/health.js` | reads what the Apple Health Shortcut sends |
| `server/food.js`, `src/build_foods.py` | packaged products, and the USDA table (release 28, public domain) |
| `zx/` | barcode reader, [zxing-wasm](https://github.com/Sec-ant/zxing-wasm), MIT |
| `wrangler.jsonc` | tells Cloudflare how to run it |

Not a medical device. Packaged food data: [Open Food Facts](https://world.openfoodfacts.org), ODbL. Fonts: Onest and Unbounded, SIL Open Font License.
