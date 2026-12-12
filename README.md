# ⏰ Laiko ratas

A picture calendar for small kids. The day is a round clock, then come the week, the month and the year,
so even a two-year-old can see that dinner is coming soon, that football is on Monday and that Christmas is
still many nights away.

<p align="center">
  <img src="screenshots/1-day.jpg" width="200" alt="The day as a round dial, with what is happening now and what comes next">
  <img src="screenshots/2-week.jpg" width="200" alt="The week: seven days in a row, today big, the weekend green">
  <img src="screenshots/3-month.jpg" width="200" alt="The month as a calendar page with the big days marked">
  <img src="screenshots/4-year.jpg" width="200" alt="The year as a ring of months with holidays and birthdays">
</p>

## Put it on your phone

1. Open the app's page in Chrome (Android) or Safari (iPhone).
2. Tap the menu (⋮ in Chrome, the share button in Safari) → **Add to Home screen**.
3. Open it from your home screen. It works like an app, even without internet, and it turns sideways too.

## What the kids see

Every thing has a **picture** and a **word in capitals** (for the one who is learning to read).
Tap anything to see it big, with its time and how long it lasts.

- **⏰ DIENA (day):** a round dial. Below it, **DABAR** (now) with a bar that fills up, and the next thing with
  one dot per 5 minutes. A few minutes before it starts, it wobbles and says **NETRUKUS!** (soon).
  Two looks to choose from:

  | Look | What it shows |
  |---|---|
  | **Sun & moon** | All 24 hours, noon at the top and midnight at the bottom. Day is light, night is dark with stars, and a sun (or moon) walks round. |
  | **24-hour clock** | A clock face with 1 to 24, 24 at the top, and one hand. The night hours are dark. Good for learning the time. |

  <img src="screenshots/5-clock24.jpg" width="200" alt="The 24-hour clock"> <img src="screenshots/6-countdown.jpg" width="200" alt="The countdown">

- **⏳ LAIKMATIS (timer):** the last button at the bottom opens a big Time Timer with 5, 10, 15, 20, 30 and
  40 minute choices; a running timer keeps going if you close it and is there when you come back.
  Below them, type any number of minutes (1 to 120) or use − and +, then start with ▶.
  Tapping the next thing on the day view opens the same timer for it: a coloured slice shrinks until it starts.
  A seconds hand sweeps round and the seconds count down, and the screen stays on while it is open.
  At the end it says **LAIKAS!**, the screen flashes, the phone buzzes and a bell rings three times.
- **📅 SAVAITĖ (week):** seven days in a row, numbered 1 to 7 in rainbow colours (Thursday is a green 4).
  Today is big and yellow, the weekend is green, past days get a ✓, and coming days show one 🌙 per night to sleep.
  Tap a day to see its things big.
- **🗓️ MĖNUO (month):** a calendar page, Monday first, with holidays, birthdays and trips marked, and
  **NETRUKUS**: what is coming and in how many nights.
- **🌍 METAI (year):** a ring of months coloured by season, with the big things around it (birthdays with the
  kid's face, trips, the main holidays) and a hand at today. Tap a month to see its full name in the middle and its
  things below; tap it again to open it.
- **Kid faces at the top:** tap a face to see only that kid's things (football is only for the oldest).
  Tap it again for everyone.

## Parents' corner

Hold the ⚙ gear (little fingers won't find it by accident). There you can:

- add **weekly things** (FUTBOLAS on Mondays 17:30–18:30, for one kid) and choose which also show on the week,
- add **dates**: one day (TEATRAS), several days (ATOSTOGOS) or every year (grandma's birthday),
  with an optional time to put them on the day dial too, and whether they also go on the year ring
  (by default only trips and yearly ones do, so the ring stays readable),
- choose each thing's **picture**: from about 300 emoji in groups, or a photo taken or picked on the phone,
  plus a colour,
- set the **kids**: names, a face or a photo, and birthdays,
- add **family birthdays** (mom, dad, grandparents) with the person's photo or a face, shown with a 🎂 and
  their age, on the month only or on the year ring too,
- set each built-in **Lithuanian holiday** to off, month only, or month and year ring (Kalėdos, Velykos,
  Užgavėnės, Joninės and more; Easter-based ones are worked out for every year), and **add your own**
  (a name day, an anniversary) that come back every year,
- pick the **day dial look**, getting-up and bed times, and when "soon" starts,
- choose what a day's **number** is: the weekday (Thursday is 4), the date, or both,
- **save a backup** file (everything) or a **settings** file (kids, faces, photos, looks) and load it
  on another phone; on a phone this opens the share sheet,
- optionally **share everything through a Google calendar**: every phone reads and changes one shared
  calendar, and things added in Google Calendar itself show up too. See [SETUP-GOOGLE.md](SETUP-GOOGLE.md).

**Private by design:** no account, no tracking, no internet needed. Everything is saved only on the phone,
unless you switch on Google Calendar sharing; then it goes only to your own Google calendar.

---

## For developers

Plain HTML, CSS and JavaScript in `docs/`, with no build step and no dependencies. It is an installable web app (PWA):
after the first visit it opens without internet, and everything is saved on the phone (`localStorage`).

| File | What it does |
|---|---|
| `docs/js/calendar.js` | Dates and words: weekly activities, events, birthdays, holidays, Easter |
| `docs/js/day.js` | The two day dials and the now / next cards |
| `docs/js/countdown.js` | The big countdown timer |
| `docs/js/week.js`, `month.js`, `year.js` | The other three views |
| `docs/js/parents.js` | Parents' corner and the editor |
| `docs/js/pictures.js` | Emoji groups and shrinking phone photos |
| `docs/js/store.js` | Saving, loading and the starting examples |
| `docs/js/config.js` | The Google client ID (empty: no Google Calendar option) |
| `docs/js/google.js` | Google sign-in and the Calendar API |
| `docs/js/sync.js` | Calendar mode: app items ⇄ calendar events, copying without doubles |
| `docs/sw.js` | Offline support |

### Run it locally

```
cd docs && python3 -m http.server 5080
```

Then open http://localhost:5080.

### Publish your own copy

Push to GitHub, then **Settings → Pages → Deploy from a branch → `main` → `/docs`**.
If you add or rename a file in `docs/`, add it to the list at the top of `docs/sw.js`.

## License

[MIT](LICENSE)
