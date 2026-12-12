// Talking to Google: sign-in (Google Identity Services, in the browser, no server)
// and the Calendar API. Only this file knows about tokens and URLs.

import { GOOGLE_CLIENT_ID } from './config.js';

const SCOPES = [
  'https://www.googleapis.com/auth/calendar.events',               // read and change events
  'https://www.googleapis.com/auth/calendar.calendarlist.readonly', // list calendars to pick one
].join(' ');
const API = 'https://www.googleapis.com/calendar/v3';
const TOKEN_KEY = 'laiko-ratas-google-token';

export const googleReady = () => Boolean(GOOGLE_CLIENT_ID);

// A sign-in lasts about an hour. It is kept so reopening the app within that hour needs no tap.
let token = null;
try {
  const saved = JSON.parse(localStorage.getItem(TOKEN_KEY) || 'null');
  if (saved && saved.expires > Date.now() + 60000) token = saved;
} catch { /* none */ }

export const signedIn = () => Boolean(token && token.expires > Date.now() + 30000);

function keepToken(t) {
  token = t;
  try {
    if (t) localStorage.setItem(TOKEN_KEY, JSON.stringify(t));
    else localStorage.removeItem(TOKEN_KEY);
  } catch { /* fine */ }
}

let gisLoading = null;
function loadGis() {
  if (window.google?.accounts?.oauth2) return Promise.resolve();
  if (!gisLoading) {
    gisLoading = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'https://accounts.google.com/gsi/client';
      s.async = true;
      s.onload = () => resolve();
      s.onerror = () => { gisLoading = null; reject(new Error('Could not reach Google. Is the internet on?')); };
      document.head.appendChild(s);
    });
  }
  return gisLoading;
}

// Opens Google's sign-in window. Must be called from a tap (browsers block the window otherwise).
// The first time Google asks for permission; later it usually just closes again by itself.
export async function signIn() {
  if (!googleReady()) throw new Error('No Google client ID in config.js yet');
  await loadGis();
  return new Promise((resolve, reject) => {
    const client = window.google.accounts.oauth2.initTokenClient({
      client_id: GOOGLE_CLIENT_ID,
      scope: SCOPES,
      callback: (r) => {
        if (r.error) return reject(new Error(r.error_description || r.error));
        keepToken({ access: r.access_token, expires: Date.now() + (Number(r.expires_in) || 3600) * 1000 });
        resolve();
      },
      error_callback: (e) => reject(new Error(e.type === 'popup_closed' ? 'Sign-in was closed' : e.message || e.type || 'Sign-in failed')),
    });
    client.requestAccessToken({ prompt: '' });
  });
}

export function signOut() {
  if (token && window.google?.accounts?.oauth2) {
    try { window.google.accounts.oauth2.revoke(token.access, () => {}); } catch { /* fine */ }
  }
  keepToken(null);
}

export class NeedSignIn extends Error {}

async function api(path, { method = 'GET', body, query } = {}) {
  if (!signedIn()) throw new NeedSignIn('Sign in to Google again');
  const url = new URL(API + path);
  for (const [k, v] of Object.entries(query || {})) if (v !== undefined && v !== '') url.searchParams.set(k, v);
  let res;
  try {
    res = await fetch(url, {
      method,
      headers: { Authorization: `Bearer ${token.access}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error('No internet connection');
  }
  if (res.status === 401) { keepToken(null); throw new NeedSignIn('Sign in to Google again'); }
  if (res.status === 204 || res.status === 410 || (method === 'DELETE' && res.status === 404)) return null;   // deleted (or already gone)
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.error?.message || `Google said ${res.status}`);
  return data;
}

// Calendars this account can change (its own, and ones shared with "make changes").
export async function writableCalendars() {
  const out = [];
  let pageToken;
  do {
    const r = await api('/users/me/calendarList', { query: { minAccessRole: 'writer', pageToken } });
    out.push(...(r.items || []));
    pageToken = r.nextPageToken;
  } while (pageToken);
  return out.map((c) => ({ id: c.id, name: c.summaryOverride || c.summary, color: c.backgroundColor, primary: Boolean(c.primary) }));
}

const cal = (id) => `/calendars/${encodeURIComponent(id)}/events`;

// All events of a calendar, repeating ones as one event with its rule (not every repeat).
export async function listEvents(calendarId, since) {
  const out = [];
  let pageToken;
  do {
    const r = await api(cal(calendarId), { query: { maxResults: 2500, singleEvents: 'false', timeMin: since, pageToken } });
    out.push(...(r.items || []));
    pageToken = r.nextPageToken;
  } while (pageToken);
  return out.filter((e) => e.status !== 'cancelled');
}

// An event this app made earlier, found by the app's own id (so a retry never makes a second one).
export async function findByAppId(calendarId, appId) {
  const r = await api(cal(calendarId), { query: { sharedExtendedProperty: `lrid=${appId}`, maxResults: 5 } });
  return (r.items || []).find((e) => e.status !== 'cancelled') || null;
}

export const insertEvent = (calendarId, ev) => api(cal(calendarId), { method: 'POST', body: ev });
export const patchEvent = (calendarId, id, ev) => api(`${cal(calendarId)}/${encodeURIComponent(id)}`, { method: 'PATCH', body: ev });
export const deleteEvent = (calendarId, id) => api(`${cal(calendarId)}/${encodeURIComponent(id)}`, { method: 'DELETE' });
