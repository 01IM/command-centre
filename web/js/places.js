// City search (free, no key): Open-Meteo geocoding. Gives name, country, coordinates and time zone.
import { netFetch } from './net.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export async function searchCities(q) {
  if (!q || q.trim().length < 2) return [];
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q.trim())}&count=7&language=en&format=json`;
  const res = await netFetch(url);
  if (!res.ok) throw new Error('City search is unavailable right now');
  const j = await res.json();
  return (j.results || []).map((r) => ({
    name: r.name, region: r.admin1 || '', country: r.country || '', cc: r.country_code || '',
    lat: +r.latitude.toFixed(4), lon: +r.longitude.toFixed(4), tz: r.timezone || '',
  }));
}

export const placeLabel = (p) => [p.name, p.region && p.region !== p.name ? p.region : '', p.country].filter(Boolean).join(', ');

// A search box with a result list underneath. Calls onPick(place) when a result is chosen.
export function cityPicker(host, { placeholder = 'Search for a city…', value = '', onPick, autofocus = false } = {}) {
  host.classList.add('city-picker');
  host.innerHTML = `<input type="search" class="cp-input" placeholder="${esc(placeholder)}" value="${esc(value)}" autocomplete="off" spellcheck="false"><div class="cp-results" role="listbox"></div>`;
  const input = host.querySelector('input'), box = host.querySelector('.cp-results');
  let timer = 0, seq = 0, results = [];
  const show = (html) => { box.innerHTML = html; box.hidden = !html; };
  show('');
  input.addEventListener('input', () => {
    clearTimeout(timer);
    const q = input.value;
    if (q.trim().length < 2) return show('');
    timer = setTimeout(async () => {
      const my = ++seq;
      show('<div class="cp-note">Searching…</div>');
      try {
        results = await searchCities(q);
        if (my !== seq) return;
        show(results.length ? results.map((r, i) => `<button type="button" class="cp-item" data-i="${i}"><b>${esc(r.name)}</b><small>${esc([r.region, r.country].filter(Boolean).join(', '))}</small></button>`).join('') : '<div class="cp-note">No places found</div>');
      } catch (e) { if (my === seq) show(`<div class="cp-note">${esc(e.message || 'Search failed')}</div>`); }
    }, 300);
  });
  box.addEventListener('click', (e) => {
    const b = e.target.closest('.cp-item'); if (!b) return;
    const p = results[+b.dataset.i];
    input.value = placeLabel(p); show('');
    onPick?.(p);
  });
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); box.querySelector('.cp-item')?.click(); } });
  if (autofocus) setTimeout(() => input.focus(), 50);
  return { input };
}

// Sensible regional defaults when someone picks where they live
const CURRENCY = { KW: 'KWD', AE: 'AED', SA: 'SAR', QA: 'QAR', BH: 'BHD', OM: 'OMR', PK: 'PKR', IN: 'INR', BD: 'BDT', GB: 'GBP', US: 'USD', CA: 'CAD', AU: 'AUD', NZ: 'NZD', MY: 'MYR', SG: 'SGD', TR: 'TRY', EG: 'EGP', JO: 'JOD', JP: 'JPY', CN: 'CNY', HK: 'HKD', CH: 'CHF', SE: 'SEK', NO: 'NOK', DK: 'DKK', ZA: 'ZAR', ID: 'IDR', TH: 'THB', PH: 'PHP', LK: 'LKR', NG: 'NGN', KE: 'KES', MA: 'MAD', IR: 'IRR', IQ: 'IQD', LB: 'LBP', RU: 'RUB', BR: 'BRL', MX: 'MXN' };
const EURO = 'AT BE CY DE EE ES FI FR GR HR IE IT LT LU LV MT NL PT SI SK'.split(' ');
export const currencyFor = (cc) => CURRENCY[cc] || (EURO.includes(cc) ? 'EUR' : 'USD');
// Aladhan calculation methods by country (falls back to Muslim World League)
const PRAYER = { KW: 9, SA: 4, AE: 16, QA: 10, BH: 8, OM: 8, PK: 1, IN: 1, BD: 1, EG: 5, TR: 13, SG: 11, MY: 17, ID: 20, IR: 7, US: 2, CA: 2, GB: 15, FR: 12, RU: 14, JO: 23, DZ: 19, TN: 18, MA: 21 };
export const prayerMethodFor = (cc) => PRAYER[cc] ?? 3;
