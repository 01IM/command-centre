// First-run welcome: name (required) → where you live (required) → photo → calendars → widgets & clocks.
// Static graphics only (no animation loops, blur or video), so it costs next to nothing to show.
import { state, setSetting } from './store.js';
import { cityPicker, placeLabel, currencyFor, prayerMethodFor } from './places.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const WIDGET_CHOICES = [
  ['weather', 'Weather', '7-day forecast and moon phase'],
  ['prayer', 'Prayer times', 'Daily times for where you live'],
  ['health', 'Sleep & heart rate', 'From a Fitbit, via Google Health'],
  ['budget', 'Finances', 'Expenses and a wishlist'],
  ['files', 'Files vault', 'Keep documents on this computer'],
  ['cube', 'Rubik’s cube timer', 'WCA scrambles and a timer'],
  ['overwatch', 'Overwatch seasons', 'Countdown to the next season'],
];
export const DEFAULT_WIDGETS = { weather: true, prayer: false, health: false, budget: true, files: true, cube: false, overwatch: false };
const CLOCK_SUGGESTIONS = [['London', 'Europe/London'], ['New York', 'America/New_York'], ['Dubai', 'Asia/Dubai'], ['Tokyo', 'Asia/Tokyo'], ['Paris', 'Europe/Paris'], ['Singapore', 'Asia/Singapore'], ['Sydney', 'Australia/Sydney'], ['Karachi', 'Asia/Karachi'], ['Mumbai', 'Asia/Kolkata'], ['Riyadh', 'Asia/Riyadh'], ['Los Angeles', 'America/Los_Angeles'], ['Toronto', 'America/Toronto']];

export function runWelcome({ pickPhoto, addCalendar, openSyncSettings, onDone }) {
  const d = { name: '', place: null, photo: false, widgets: { ...DEFAULT_WIDGETS }, clocks: [] };
  const root = document.createElement('div');
  root.id = 'welcome';
  root.innerHTML = `<div class="wl-bg" aria-hidden="true"></div><div class="wl-card" role="dialog" aria-modal="true" aria-labelledby="wl-title"></div>`;
  document.body.appendChild(root);
  document.documentElement.classList.add('welcoming');
  const card = root.querySelector('.wl-card');
  const steps = ['name', 'place', 'photo', 'calendars', 'extras'];
  let i = 0;

  const dots = () => `<div class="wl-dots">${steps.map((_, k) => `<i class="${k === i ? 'on' : k < i ? 'done' : ''}"></i>`).join('')}</div>`;
  const foot = ({ back = true, skip = false, next = 'Continue', disabled = false } = {}) => `<div class="wl-foot">${back ? '<button type="button" class="btn ghost" data-w="back">Back</button>' : '<span></span>'}<span class="spacer"></span>${skip ? '<button type="button" class="btn ghost" data-w="skip">Skip</button>' : ''}<button type="submit" class="btn primary" ${disabled ? 'disabled' : ''}>${next}</button></div>`;

  const views = {
    name: () => `<img class="wl-logo" src="icons/icon-192.png" alt="">
      <h1 id="wl-title">Welcome to Command Centre</h1>
      <p class="wl-sub">Your meetings, to-dos, plans and life admin in one calm place. It takes a minute to set up.</p>
      <label class="wl-field"><span>What should we call you?</span><input name="name" value="${esc(d.name)}" placeholder="Your name" autocomplete="name" required maxlength="60"></label>
      <button type="button" class="link wl-sync" data-w="sync">Already set up on another device? Sign in to sync →</button>
      ${foot({ back: false })}`,
    place: () => `${dots()}<h1 id="wl-title">Where are you based, ${esc(d.name.split(/\s+/)[0])}?</h1>
      <p class="wl-sub">Used for your main clock, weather and prayer times. You can change it any time in Settings.</p>
      <div class="wl-field"><span>City</span><div data-picker></div></div>
      <div class="wl-chosen" ${d.place ? '' : 'hidden'}>${d.place ? `✓ ${esc(placeLabel(d.place))}<small>${esc(d.place.tz)}</small>` : ''}</div>
      ${foot({ disabled: !d.place })}`,
    photo: () => `${dots()}<h1 id="wl-title">Add a profile photo</h1>
      <p class="wl-sub">Optional. It shows in the sidebar and on your phone.</p>
      <button type="button" class="wl-avatar ${d.photo ? 'has' : ''}" data-w="photo"><span style="${d.photo ? `background-image:url('${d.photo}');color:transparent` : ''}">${esc(d.name.split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase())}</span><em>${d.photo ? 'Change photo' : 'Choose a photo'}</em></button>
      ${foot({ skip: !d.photo })}`,
    calendars: () => `${dots()}<h1 id="wl-title">Bring in your calendars</h1>
      <p class="wl-sub">Optional. Paste the private iCal link from Google Calendar or Outlook and your meetings appear on Home, with a Join button for Zoom and Teams.</p>
      <div class="wl-list">${(state.settings.calendars || []).map((c) => `<div class="wl-cal"><i style="background:${esc(c.color)}"></i>${esc(c.name)}</div>`).join('')}</div>
      <button type="button" class="btn ghost" data-w="cal">+ Add a calendar</button>
      <p class="wl-hint">Fitbit, Microsoft To Do and syncing across your phone and tablet can be connected later in Settings.</p>
      ${foot({ skip: true })}`,
    extras: () => `${dots()}<h1 id="wl-title">Make it yours</h1>
      <p class="wl-sub">Pick what shows up. You can change all of this later in Settings.</p>
      <div class="wl-toggles">${WIDGET_CHOICES.map(([k, t, s]) => `<label class="wl-toggle"><input type="checkbox" name="w-${k}" ${d.widgets[k] ? 'checked' : ''}><span><b>${t}</b><small>${s}</small></span></label>`).join('')}</div>
      <div class="wl-field"><span>World clocks (up to 3)</span><div class="wl-chips">${CLOCK_SUGGESTIONS.map(([n, tz]) => `<button type="button" class="wl-chip ${d.clocks.some((c) => c.tz === tz) ? 'on' : ''}" data-clock="${tz}" data-name="${n}">${n}</button>`).join('')}</div></div>
      ${foot({ next: 'Finish' })}`,
  };

  const paint = () => {
    card.innerHTML = `<form class="wl-step" novalidate>${views[steps[i]]()}</form>`;
    const form = card.querySelector('form');
    if (steps[i] === 'name') setTimeout(() => form.name.focus(), 30);
    if (steps[i] === 'place') {
      cityPicker(form.querySelector('[data-picker]'), { value: d.place ? placeLabel(d.place) : '', autofocus: !d.place, placeholder: 'Start typing your city…',
        onPick: (p) => { d.place = p; const c = form.querySelector('.wl-chosen'); c.hidden = false; c.innerHTML = `✓ ${esc(placeLabel(p))}<small>${esc(p.tz)}</small>`; form.querySelector('[type=submit]').disabled = false; } });
    }
    form.onsubmit = async (e) => {
      e.preventDefault();
      if (steps[i] === 'name') {
        const v = form.name.value.trim();
        if (!v) { form.name.focus(); form.name.classList.add('wl-err'); return; }
        d.name = v;
      }
      if (steps[i] === 'place' && !d.place) return;
      if (steps[i] === 'extras') {
        for (const [k] of WIDGET_CHOICES) d.widgets[k] = form[`w-${k}`].checked;
        return finish();
      }
      i++; paint();
    };
    form.onclick = async (e) => {
      const w = e.target.closest('[data-w]')?.dataset.w;
      const chip = e.target.closest('.wl-chip');
      if (chip) {
        const tz = chip.dataset.clock, on = d.clocks.findIndex((c) => c.tz === tz);
        if (on >= 0) d.clocks.splice(on, 1); else if (d.clocks.length < 3) d.clocks.push({ name: chip.dataset.name, tz });
        form.querySelectorAll('.wl-chip').forEach((c) => c.classList.toggle('on', d.clocks.some((x) => x.tz === c.dataset.clock)));
        return;
      }
      if (!w) return;
      if (w === 'back') { if (steps[i] === 'extras') for (const [k] of WIDGET_CHOICES) d.widgets[k] = form[`w-${k}`].checked; i = Math.max(0, i - 1); paint(); }
      if (w === 'skip') { i++; paint(); }
      if (w === 'photo') { const url = await pickPhoto(); if (url) { d.photo = url; paint(); } }
      if (w === 'cal') { await addCalendar(); paint(); }
      if (w === 'sync') { close(); openSyncSettings(); }
    };
  };

  const close = () => { root.remove(); document.documentElement.classList.remove('welcoming'); };
  const finish = async () => {
    const p = d.place;
    await setSetting('displayName', d.name);
    await setSetting('location', { name: p.name, label: p.name, lat: p.lat, lon: p.lon, tz: p.tz, country: p.country, cc: p.cc });
    if (!state.settings.currency) await setSetting('currency', currencyFor(p.cc));
    await setSetting('prayerMethod', prayerMethodFor(p.cc));
    await setSetting('holidayRegion', p.cc === 'KW' ? 'KW' : d.widgets.prayer ? 'islamic' : 'none');
    await setSetting('widgets', d.widgets);
    await setSetting('worldClocks', d.clocks.length ? d.clocks : [{ name: 'London', tz: 'Europe/London' }, { name: 'New York', tz: 'America/New_York' }, { name: 'Tokyo', tz: 'Asia/Tokyo' }].filter((c) => c.tz !== p.tz).slice(0, 3));
    await setSetting('onboarded', true);
    card.innerHTML = `<div class="wl-step wl-done"><img class="wl-logo" src="icons/icon-192.png" alt=""><h1>You're all set, ${esc(d.name.split(/\s+/)[0])}</h1><p class="wl-sub">Everything stays on your device. Turn on sync in Settings to see it on your phone and tablet too.</p><div class="wl-foot"><span class="spacer"></span><button type="button" class="btn primary" data-w="go">Open my dashboard</button></div></div>`;
    card.querySelector('[data-w=go]').onclick = () => { close(); onDone?.(); };
  };
  paint();
}
