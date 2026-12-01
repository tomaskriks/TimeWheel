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
  Four looks to choose from:

  <img src="screenshots/day-looks.jpg" alt="The four day dials: sun and moon, real clock, day pie, countdown">

  | Look | What it shows |
  |---|---|
  | **Sun & moon** | All 24 hours, noon at the top and midnight at the bottom. Day is light, night is dark with stars, and a sun (or moon) walks round. |
  | **Real clock** | A normal 12-hour clock face with hands, with the next 12 hours coloured in. Good for learning the clock. |
  | **Day pie** | Only the awake hours, from getting up to bedtime. The pie gets eaten as the day goes. |
  | **Countdown** | Like a Time Timer: the coloured part shrinks until the next thing starts. |

- **📅 SAVAITĖ (week):** seven days in a row. Today is big and yellow, the weekend is green, past days get a ✓,
  and coming days show one 🌙 per night to sleep. Tap a day to see its things big.
- **🗓️ MĖNUO (month):** a calendar page, Monday first, with holidays, birthdays and trips marked, and
  **NETRUKUS**: what is coming and in how many nights.
- **🌍 METAI (year):** a ring of months coloured by season, with holidays, birthdays (with the kid's face) and
  trips around it, and a hand at today. Tap a month to open it.
- **Kid faces at the top:** tap a face to see only that kid's things (football is only for the oldest).
  Tap it again for everyone.

## Parents' corner

Hold the ⚙ gear (little fingers won't find it by accident). There you can:

- add **weekly things** (FUTBOLAS on Mondays 17:30–18:30, for one kid) and choose which also show on the week,
- add **dates**: one day (TEATRAS), several days (ATOSTOGOS) or every year (grandma's birthday),
  with an optional time to put them on the day dial too,
- choose each thing's **picture**: from about 300 emoji in groups, or a photo taken or picked on the phone,
  plus a colour,
- set the **kids**: names, faces and birthdays,
- switch the built-in **Lithuanian holidays** on or off (Kalėdos, Velykos, Užgavėnės, Joninės and more;
  Easter-based ones are worked out for every year),
- pick the **day dial look**, getting-up and bed times, and when "soon" starts,
- **save a backup** file and load it on another phone.

**Private by design:** no account, no tracking, no internet needed. Everything is saved only on the phone.

---

## For developers

Plain HTML, CSS and JavaScript in `docs/`, with no build step and no dependencies. It is an installable web app (PWA):
after the first visit it opens without internet, and everything is saved on the phone (`localStorage`).

| File | What it does |
|---|---|
| `docs/js/calendar.js` | Dates and words: weekly activities, events, birthdays, holidays, Easter |
| `docs/js/day.js` | The four day dials and the now / next cards |
| `docs/js/week.js`, `month.js`, `year.js` | The other three views |
| `docs/js/parents.js` | Parents' corner and the editor |
| `docs/js/pictures.js` | Emoji groups, Lithuanian word suggestions, shrinking phone photos |
| `docs/js/store.js` | Saving, loading and the starting examples |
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
