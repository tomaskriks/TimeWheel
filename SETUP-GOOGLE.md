# Sharing through Google Calendar: one-time setup

This lets every phone (yours, your wife's, the tablet) use one shared Google calendar.
Activities, dates, birthdays and your own holidays live there. Faces, photos and the other
settings stay on each phone; move them with **Save settings / Load settings** in the app.

It is free: no card, no billing account. It takes about 15 minutes.
On a phone, open the pages below in Chrome with **⋮ → Desktop site** switched on.

## 1. Make the shared calendar

1. Open **calendar.google.com** (desktop site).
2. On the left, next to **Other calendars**, tap **+** → **Create new calendar**.
   Name it e.g. **Laiko ratas**, then **Create calendar**.
3. Open that calendar's **Settings and sharing** → **Share with specific people** → add your wife's
   Google address with **Make changes to events**.

## 2. Make a Google Cloud project

1. Open **console.cloud.google.com** and sign in.
2. At the top, open the project picker → **New project**. Name it **Laiko ratas** → **Create**,
   and make sure it is the selected project.

## 3. Switch on the Calendar API

1. Menu (☰) → **APIs & Services** → **Library**.
2. Search **Google Calendar API** → open it → **Enable**.

## 4. Set up sign-in

1. Menu (☰) → **Google Auth Platform** (it may be called **OAuth consent screen**).
   If asked, tap **Get started**:
   - App name: **Laiko ratas**; user support email: yours
   - Audience: **External**
   - Contact email: yours; agree to the policy → **Create**
2. **Audience** → under **Test users** → **Add users** → add your address **and your wife's** → **Save**.
   Leave the app in **Testing**. Only test users can sign in, which is what you want.
3. **Clients** → **Create client**:
   - Application type: **Web application**
   - Name: **Laiko ratas**
   - **Authorized JavaScript origins** → **Add URI** → `https://tomaskriks.github.io`
     (exactly this: no slash or folder at the end)
   - Leave **Authorized redirect URIs** empty → **Create**
4. Copy the **Client ID** (it ends in `.apps.googleusercontent.com`).
   If Google shows a client secret too, ignore it: this app doesn't use one.

## 5. Put the client ID into the app

1. On GitHub open **docs/js/config.js** → ✏️ (edit).
2. Paste the ID between the quotes:
   `export const GOOGLE_CLIENT_ID = '1234-abc.apps.googleusercontent.com';`
3. **Commit changes**. The site updates in a minute or two (close and reopen the app to get it).

The client ID is not a secret. Google only accepts it from `https://tomaskriks.github.io`, and only
your test users can sign in.

## 6. Switch the app over (on each phone)

1. Hold ⚙ → **Sharing between phones** → **📅 Google Calendar**.
2. Google's sign-in opens. You will see **"Google hasn't verified this app"**: tap **Continue**
   (it is your own app), then allow access to the calendar.
3. Choose **Laiko ratas** from the list.
4. On the first phone, say **Copy** when asked: its activities, dates and birthdays go into the calendar.
   On the other phones, say **Not now**: they already get everything from the calendar.
5. On the first phone, tap **⬆ Save settings** and send the file to the others; there, **⬇ Load settings**
   gives them the same kids, faces and photos.

## Good to know

- **Adding things in Google Calendar works too.** Start the title with an emoji for the picture:
  `🎭 Teatras` shows 🎭 and **TEATRAS**. Without an emoji it gets a ⭐.
  An event that repeats weekly with a time becomes a weekly activity (on the day dial);
  one-off, several-day and yearly events become dates. Events repeating monthly are left out.
- **A sign-in lasts about an hour.** After that, a small 🔄 button appears next to ⚙: tap it to connect
  again. Until then the screens show the last copy, also without internet.
- **Changes from other phones** show up when the app is opened, every few minutes while it is open,
  or with **🔄 Sync now** in the parents' corner.
- **Saving needs internet** in calendar mode; without it the app says it could not save.
- **Going back:** **📱 Phone only** keeps a copy of everything in the calendar on that phone.
- **"Access blocked" or "origin_mismatch"** at sign-in: the address in step 4.3 doesn't match;
  check it is exactly `https://tomaskriks.github.io`. Changes there can take a few minutes to start working.
- **"Access denied" / "not a test user":** add that Google address under Audience → Test users.
