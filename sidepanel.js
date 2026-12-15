'use strict';

/* ---------- Built-in countries and their possible UTC offsets (min:max, DST included) ---------- */
const TZ_DATA = "Afghanistan:4.5:4.5;Albania:1:2;Algeria:1:1;Andorra:1:2;Angola:1:1;Argentina:-3:-3;Armenia:4:4;Australia:8:11;Austria:1:2;Azerbaijan:4:4;Bahamas:-5:-4;Bahrain:3:3;Bangladesh:6:6;Barbados:-4:-4;Belarus:3:3;Belgium:1:2;Belize:-6:-6;Benin:1:1;Bhutan:6:6;Bolivia:-4:-4;Bosnia and Herzegovina:1:2;Botswana:2:2;Brazil:-5:-2;Brunei:8:8;Bulgaria:2:3;Burkina Faso:0:0;Burundi:2:2;Cambodia:7:7;Cameroon:1:1;Canada:-8:-2.5;Cape Verde:-1:-1;Chad:1:1;Chile:-6:-3;China:8:8;Colombia:-5:-5;Comoros:3:3;Congo:1:2;Costa Rica:-6:-6;Croatia:1:2;Cuba:-5:-4;Cyprus:2:3;Czech Republic:1:2;Czechia:1:2;Denmark:1:2;Djibouti:3:3;Dominican Republic:-4:-4;Ecuador:-6:-5;Egypt:2:3;El Salvador:-6:-6;Eritrea:3:3;Estonia:2:3;Eswatini:2:2;Ethiopia:3:3;Fiji:12:13;Finland:2:3;France:1:2;Gabon:1:1;Gambia:0:0;Georgia:4:4;Germany:1:2;Ghana:0:0;Greece:2:3;Guatemala:-6:-6;Guinea:0:0;Guyana:-4:-4;Haiti:-5:-4;Honduras:-6:-6;Hong Kong:8:8;Hungary:1:2;Iceland:0:0;India:5.5:5.5;Indonesia:7:9;Iran:3.5:3.5;Iraq:3:3;Ireland:0:1;Israel:2:3;Italy:1:2;Ivory Coast:0:0;Jamaica:-5:-5;Japan:9:9;Jordan:3:3;Kazakhstan:5:5;Kenya:3:3;Kosovo:1:2;Kuwait:3:3;Kyrgyzstan:6:6;Laos:7:7;Latvia:2:3;Lebanon:2:3;Lesotho:2:2;Liberia:0:0;Libya:2:2;Liechtenstein:1:2;Lithuania:2:3;Luxembourg:1:2;Macau:8:8;Macedonia:1:2;North Macedonia:1:2;Madagascar:3:3;Malawi:2:2;Malaysia:8:8;Maldives:5:5;Mali:0:0;Malta:1:2;Mauritania:0:0;Mauritius:4:4;Mexico:-8:-5;Moldova:2:3;Monaco:1:2;Mongolia:8:8;Montenegro:1:2;Morocco:0:1;Mozambique:2:2;Myanmar:6.5:6.5;Namibia:2:2;Nepal:5.75:5.75;Netherlands:1:2;New Zealand:12:13.75;Nicaragua:-6:-6;Niger:1:1;Nigeria:1:1;North Korea:9:9;Norway:1:2;Oman:4:4;Pakistan:5:5;Palestine:2:3;Panama:-5:-5;Papua New Guinea:10:11;Paraguay:-4:-3;Peru:-5:-5;Philippines:8:8;Poland:1:2;Portugal:-1:1;Puerto Rico:-4:-4;Qatar:3:3;Romania:2:3;Russia:2:12;Rwanda:2:2;Saudi Arabia:3:3;Senegal:0:0;Serbia:1:2;Seychelles:4:4;Sierra Leone:0:0;Singapore:8:8;Slovakia:1:2;Slovenia:1:2;Somalia:3:3;South Africa:2:2;South Korea:9:9;South Sudan:2:2;Spain:0:2;Sri Lanka:5.5:5.5;Sudan:2:2;Suriname:-3:-3;Sweden:1:2;Switzerland:1:2;Syria:3:3;Taiwan:8:8;Tajikistan:5:5;Tanzania:3:3;Thailand:7:7;Togo:0:0;Trinidad and Tobago:-4:-4;Tunisia:1:1;Turkey:3:3;Türkiye:3:3;Turkmenistan:5:5;Uganda:3:3;Ukraine:2:3;United Arab Emirates:4:4;United Kingdom:0:1;United States:-10:-4;Uruguay:-3:-3;Uzbekistan:5:5;Venezuela:-4:-4;Vietnam:7:7;Yemen:3:3;Zambia:2:2;Zimbabwe:2:2";
const DEFAULT_TZ = {};
TZ_DATA.split(';').forEach(s => { const p = s.split(':'); DEFAULT_TZ[p[0]] = [parseFloat(p[1]), parseFloat(p[2])]; });
// Different spellings Fiverr may use for the same country (alias -> name shown in the list)
const ALIAS = { 'türkiye': 'turkey', 'czechia': 'czech republic', 'macedonia': 'north macedonia' };
const canon = n => { const l = String(n || '').trim().toLowerCase(); return ALIAS[l] || l; };

/* ---------- Injected into each Fiverr tab (must be self-contained) ---------- */
async function scrapeProfile(countryList) {
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const path = location.pathname.split('/').filter(Boolean);
  const reserved = new Set(['categories','search','inbox','orders','notifications','users','pro','business',
    'start_selling','support','logo-maker','manage_orders','dashboard','settings','cart','checkout','lists','favorites','resources','gigs','cp','teams','tos','static','pages']);
  const out = { isProfile: false, url: location.origin + location.pathname, username: path[0] || '',
                name: '', isGig: false, pageUrl: location.origin + location.pathname, country: '', rating: null, reviews: null, reviewsText: '', topRated: false, vettedPro: false, localHour: null, localMin: null, localText: '', scrapedAt: Date.now() };
  // A profile page is /username ; a gig page is /username/gig-name (the seller is still a lancer to check)
  const isGig = path.length === 2;
  if ((path.length !== 1 && !isGig) || reserved.has(path[0].toLowerCase())) return out;
  out.isGig = isGig;
  out.url = location.origin + '/' + path[0];     // lancer's profile URL

  const timeRe = /(\d{1,2}):(\d{2})\s*([AaPp])\.?[Mm]\.?\s*local time|(\d{1,2}):(\d{2})\s*local time/i;
  // Wait up to ~6s for the profile to render.
  let text = '';
  for (let i = 0; i < 24; i++) {
    text = document.body ? document.body.innerText : '';
    if (timeRe.test(text) || /About me/i.test(text) || (isGig && /About this gig/i.test(text))) { if (timeRe.test(text) || i >= 6 || (isGig && i >= 3)) break; }
    await sleep(250);
  }
  const tm = text.match(timeRe);
  if (isGig && !/About this gig/i.test(text)) return out;   // some other two-part page, not a gig
  const esc = path[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const hasHandle = new RegExp('@' + esc, 'i').test(text);
  // A profile without any local time is still a profile (it becomes a candidate)
  if (!isGig && !tm && !hasHandle && !document.querySelector('h1') && !/About me|Contact me|Average response time|Message /i.test(text)) return out;
  out.isProfile = true;
  out.scrapedAt = Date.now();

  if (tm) {
    let h, m;
    if (tm[1] !== undefined) {
      h = parseInt(tm[1], 10); m = parseInt(tm[2], 10);
      const pm = tm[3].toLowerCase() === 'p';
      if (pm && h < 12) h += 12;
      if (!pm && h === 12) h = 0;
    } else { h = parseInt(tm[4], 10); m = parseInt(tm[5], 10); }
    out.localHour = h; out.localMin = m; out.localText = tm[0].replace(/\s*local time/i, '').trim();
  }

  // Name
  const h1 = document.querySelector('h1');
  out.name = isGig ? path[0] : ((h1 && h1.textContent.trim()) || document.title.split(/[|\-–]/)[0].trim());

  // Badges of verified lancers (Top Rated / Vetted Pro) in the profile header
  for (const el of document.querySelectorAll('body *')) {
    if (el.children.length > 2) continue;
    const own = Array.from(el.childNodes).filter(n => n.nodeType === 3).map(n => n.textContent).join('').trim();
    if (!own || own.length > 30) continue;
    const isTop = /^top rated/i.test(own), isVet = /^vetted pro$/i.test(own);
    if (!isTop && !isVet) continue;
    if (el.getBoundingClientRect().top + window.scrollY < 600) { if (isTop) out.topRated = true; else out.vettedPro = true; }
  }
  if (/Vetted by Fiverr Pro/i.test(text)) out.vettedPro = true;

  // Country: leaf element in the profile header whose own text is exactly a country name
  let countryEl = null;
  const set = new Set(countryList.map(c => c.toLowerCase()));
  const els = document.querySelectorAll('body *');
  for (const el of els) {
    if (el.children.length > 1) continue;
    const own = Array.from(el.childNodes).filter(n => n.nodeType === 3).map(n => n.textContent).join('').trim();
    if (!own || own.length > 40 || !set.has(own.toLowerCase())) continue;
    const top = el.getBoundingClientRect().top + window.scrollY;
    if (top < 700) { out.country = own; countryEl = el; break; }
  }
  // On a gig page the seller's display name is the first line of the block that holds the country
  if (isGig && countryEl) {
    let node = countryEl;
    for (let i = 0; i < 6 && node.parentElement; i++) {
      node = node.parentElement;
      const lines = (node.innerText || '').split('\n').map(t => t.trim()).filter(Boolean);
      const first = lines[0];
      if (lines.length >= 2 && first && first.length < 60 && first.toLowerCase() !== out.country.toLowerCase() &&
          !/contact me|speak|^\d/i.test(first)) { out.name = first; break; }
    }
  }
  // Reviews: the number in parentheses next to the star rating, e.g. "5.0 (182)" or "4.8 (8.7k)"
  const revRe = /^(?:(\d(?:\.\d)?)\s*)?\(\s*([\d.,]+)\s*([kKmM])?\+?\s*\)$/;
  for (const el of document.querySelectorAll('body *')) {
    if (el.children.length > 4) continue;
    const t = (el.textContent || '').trim();
    if (!t || t.length > 24 || t.indexOf('(') < 0) continue;
    const m = t.match(revRe);
    if (!m) continue;
    if (!(el.getBoundingClientRect().top + window.scrollY < 700)) continue;
    let n = parseFloat(m[2].replace(/,/g, ''));
    if (isNaN(n)) continue;
    if (m[3]) n *= /k/i.test(m[3]) ? 1000 : 1000000;
    out.reviews = Math.round(n); out.reviewsText = m[2] + (m[3] || '');
    if (m[1]) out.rating = parseFloat(m[1]);
    break;
  }
  if (out.reviews !== null && out.rating === null) {
    for (const el of document.querySelectorAll('body *')) {
      if (el.children.length > 0) continue;
      const t = (el.textContent || '').trim();
      if (/^[0-5]\.\d$/.test(t) && el.getBoundingClientRect().top + window.scrollY < 700) { out.rating = parseFloat(t); break; }
    }
  }
  return out;
}

/* ---------- state ---------- */
const results = new Map();   // tabId -> result
let settings = { country: '', overrides: {}, customCountries: [], tolerance: 30, hideVerified: true, revMin: '', revMax: '',
                 maxDiff: '', from: '', to: '', auto: true, onlyMatch: false };
const $ = id => document.getElementById(id);

/* ---------- country helpers ---------- */
const isCustom = name => settings.customCountries.some(c => c.name === name);
function rangeOf(name) {
  if (!name) return null;
  if (settings.overrides[name]) return settings.overrides[name];
  const c = settings.customCountries.find(x => x.name === name);
  if (c) return [c.min, c.max];
  return DEFAULT_TZ[name] || null;
}
// Range for any spelling of a country name (used with the country written on the lancer's profile)
function rangeOfAny(name) {
  const k = canon(name);
  const names = Object.keys(settings.overrides).concat(settings.customCountries.map(c => c.name), Object.keys(DEFAULT_TZ));
  const hit = names.find(n => canon(n) === k);
  return hit ? rangeOf(hit) : null;
}
function setRange(name, min, max) {
  const c = settings.customCountries.find(x => x.name === name);
  if (c) { c.min = min; c.max = max; return; }
  const d = DEFAULT_TZ[name];
  if (d && d[0] === min && d[1] === max) delete settings.overrides[name];
  else settings.overrides[name] = [min, max];
}
function detectionNames() {      // what the page scraper looks for
  return Object.keys(DEFAULT_TZ).concat(settings.customCountries.map(c => c.name));
}
function persist() { chrome.storage.local.set({ settingsV2: settings }); }

/* ---------- time helpers ---------- */
// Lancer's real UTC offset (minutes) = their local time - current UTC time, folded into -12h..+14h.
function utcOffset(localMin, ts) {
  const d = new Date(ts);
  let off = localMin - (d.getUTCHours() * 60 + d.getUTCMinutes());
  while (off > 14 * 60) off -= 1440;
  while (off < -12 * 60) off += 1440;
  return Math.round(off / 15) * 15;
}
// Time that the country's zones (UTC+min .. UTC+max) show right now, built from the PC clock in UTC.
// Returns how many minutes the lancer's local time is away from that expected window (0 = inside).
function timeCheck(localMin, ts, rg) {
  const d = new Date(ts);
  const u = d.getUTCHours() * 60 + d.getUTCMinutes();
  const span = (rg[1] - rg[0]) * 60;
  const start = (((u + rg[0] * 60) % 1440) + 1440) % 1440;
  const delta = (((localMin - start) % 1440) + 1440) % 1440;
  let dist = 0;
  if (span < 1440 && delta > span) dist = Math.min(delta - span, 1440 - delta);
  return { dist, from: start, to: (start + span) % 1440 };
}
function fmtDiff(min) {
  if (min === null || min === undefined) return '-';
  const sign = min > 0 ? '+' : min < 0 ? '-' : '±';
  const a = Math.abs(min);
  return sign + Math.floor(a / 60) + (a % 60 ? ':' + String(a % 60).padStart(2, '0') : '') + 'h';
}
function fmtUtc(offMin) {
  const sign = offMin >= 0 ? '+' : '-', a = Math.abs(offMin);
  return 'UTC' + sign + Math.floor(a / 60) + (a % 60 ? ':' + String(a % 60).padStart(2, '0') : '');
}
function fmtMin(m) { return m >= 60 ? Math.floor(m / 60) + 'h ' + (m % 60 ? (m % 60) + 'm' : '') : m + 'm'; }
function hhmm(min) {
  min = ((min % 1440) + 1440) % 1440;
  return String(Math.floor(min / 60)).padStart(2, '0') + ':' + String(min % 60).padStart(2, '0');
}
function toMin(str) { if (!str) return null; const [h, m] = str.split(':').map(Number); return h * 60 + m; }

/* ---------- matching ---------- */
function enrich(r) {
  if (r.error) return { ...r, status: 'err', reasons: [r.error], hidden: false };
  const e = { ...r };
  const reasons = [];
  const hasTime = r.localHour !== null;
  e.hidden = !!settings.hideVerified && (r.topRated || r.vettedPro);
  e.badge = r.topRated ? 'Top Rated' : r.vettedPro ? 'Vetted Pro' : '';

  if (hasTime) {
    e.L = r.localHour * 60 + r.localMin;
    e.utcMin = utcOffset(e.L, r.scrapedAt);
    e.utc = fmtUtc(e.utcMin);
    e.diff = e.utcMin + new Date(r.scrapedAt).getTimezoneOffset();   // lancer offset - my PC offset
  } else { e.L = null; e.utcMin = null; e.utc = ''; e.diff = null; }

  // 1) country requested
  if (settings.country) {
    if (!r.country) { if (hasTime) reasons.push('Country not found'); }
    else if (canon(r.country) !== canon(settings.country)) reasons.push('Country: ' + r.country);
  }
  // 2) local time must fit the time expected for the country written on the profile
  e.expected = '';
  if (!reasons.length && r.country && hasTime) {
    const rg = rangeOfAny(r.country);
    if (rg) {
      const tc = timeCheck(e.L, r.scrapedAt, rg);
      e.expected = hhmm(tc.from) + ' - ' + hhmm(tc.to);
      const tol = parseFloat(settings.tolerance);
      if (tc.dist > (isNaN(tol) ? 0 : tol))
        reasons.push('Local time ' + hhmm(e.L) + ' is ' + fmtMin(tc.dist) + ' outside the expected ' + e.expected + ' for ' + r.country);
    }
  }
  // 3) optional extra filters (only when the local time could be read)
  const maxD = parseFloat(settings.maxDiff);
  if (hasTime && !isNaN(maxD) && Math.abs(e.diff) > maxD * 60) reasons.push('Time difference ' + fmtDiff(e.diff) + ' > ' + maxD + 'h');
  const f = toMin(settings.from), t = toMin(settings.to);
  if (hasTime && f !== null && t !== null) {
    const c = e.L;
    const inside = f <= t ? (c >= f && c <= t) : (c >= f || c <= t);
    if (!inside) reasons.push('Their time ' + hhmm(c) + ' is outside ' + settings.from + '-' + settings.to);
  }

  // 4) number of reviews range
  const rMin = parseFloat(settings.revMin), rMax = parseFloat(settings.revMax);
  e.revUnknown = false;
  if (!isNaN(rMin) || !isNaN(rMax)) {
    if (r.reviews === null || r.reviews === undefined) e.revUnknown = true;
    else {
      if (!isNaN(rMin) && r.reviews < rMin) reasons.push('Reviews ' + r.reviewsText + ' is below ' + rMin);
      if (!isNaN(rMax) && r.reviews > rMax) reasons.push('Reviews ' + r.reviewsText + ' is above ' + rMax);
    }
  }

  e.reasons = reasons;
  const notes = [];
  if (!hasTime) notes.push('No local time on this page');
  if (e.revUnknown) notes.push('Review count not found');
  e.note = notes.length ? notes.join(' / ') + ' - candidate, check manually' : '';
  if (reasons.length) e.status = 'ng';
  else if (notes.length) e.status = 'cand';
  else e.status = 'ok';
  return e;
}

function allUnique() {
  const seen = new Set(), arr = [];
  const ordered = [...results.values()].sort((a, b) => (b.localHour !== null && b.localHour !== undefined) - (a.localHour !== null && a.localHour !== undefined));
  for (const r of ordered) {
    const key = (r.username || r.url || '').toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    arr.push(enrich(r));
  }
  return arr;
}
function currentList() {
  const rank = { ok: 0, cand: 1, ng: 2, err: 3 };
  return allUnique().filter(x => !x.hidden).sort((a, b) => rank[a.status] - rank[b.status]);
}

/* ---------- go to profile ---------- */
async function goToProfile(x) {
  try {
    if (x.tabId) {
      const t = await chrome.tabs.get(x.tabId);
      await chrome.tabs.update(t.id, { active: true });
      await chrome.windows.update(t.windowId, { focused: true });
      return;
    }
  } catch (e) { /* tab was closed */ }
  chrome.tabs.create({ url: x.url });
}

/* ---------- scanning ---------- */
async function scanTab(tab) {
  let path = [];
  try { path = new URL(tab.url).pathname.split('/').filter(Boolean); } catch (e) {}
  try {
    const [res] = await chrome.scripting.executeScript({
      target: { tabId: tab.id }, func: scrapeProfile, args: [detectionNames()]
    });
    const r = res && res.result;
    if (!r || !r.isProfile) { results.delete(tab.id); return; }
    results.set(tab.id, { ...r, tabId: tab.id, windowId: tab.windowId });
  } catch (e) {
    if (path.length === 1) {
      results.set(tab.id, { tabId: tab.id, windowId: tab.windowId, url: tab.url.split('?')[0],
        username: path[0], name: tab.title || path[0], country: '', error: 'Could not read tab (sleeping/loading?). Reload it and scan again.' });
    } else results.delete(tab.id);
  }
}
async function scanAll() {
  $('btnScan').disabled = true; $('btnScan').textContent = 'Scanning...';
  try {
    const tabs = await chrome.tabs.query({ url: ['https://*.fiverr.com/*'] });
    const ids = new Set(tabs.map(t => t.id));
    for (const id of [...results.keys()]) if (!ids.has(id)) results.delete(id);
    await Promise.all(tabs.map(scanTab));
  } finally {
    $('btnScan').disabled = false; $('btnScan').textContent = 'Scan opened tabs';
    render();
  }
}

/* ---------- render ---------- */
function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}
const LABEL = { ok: 'MATCH', cand: 'CANDIDATE', ng: 'REJECTED', err: 'ERROR' };
function render() {
  const now = new Date();
  $('myTime').textContent = hhmm(now.getHours() * 60 + now.getMinutes());
  $('myTz').textContent = '(' + fmtUtc(-now.getTimezoneOffset()) + ', ' + Intl.DateTimeFormat().resolvedOptions().timeZone + ')';

  const unique = allUnique();
  const list = currentList();
  const open = results.size;
  const cnt = s => list.filter(x => x.status === s).length;
  $('stOpen').textContent = open; $('stOk').textContent = cnt('ok'); $('stCand').textContent = cnt('cand');
  $('stNg').textContent = cnt('ng'); $('stErr').textContent = cnt('err');
  const hiddenN = unique.filter(x => x.hidden).length, dup = open - unique.length;
  const notes = [];
  if (hiddenN) notes.push(hiddenN + ' verified lancer(s) (Top Rated / Vetted Pro) hidden');
  if (dup > 0) notes.push(dup + ' duplicate tab(s) ignored');
  $('dupNote').hidden = !notes.length; $('dupNote').textContent = notes.join(' - ');
  try {
    chrome.action.setBadgeText({ text: open ? String(open) : '' });
    chrome.action.setBadgeBackgroundColor({ color: '#1dbf73' });
  } catch (e) {}

  $('summary').textContent = list.length ? 'Click a result to go to that lancer\'s profile page.'
    : (open ? 'No lancers to show (verified lancers are hidden).' : 'No Fiverr profile pages found. Open lancer profile pages in tabs, then click "Scan opened tabs".');

  const box = $('list'); box.innerHTML = '';
  list.forEach(x => {
    const item = el('div', 'item ' + x.status);
    item.title = 'Go to profile page';
    item.addEventListener('click', ev => { ev.preventDefault(); goToProfile(x); });
    const top = el('div', 'top');
    const left = el('div');
    const a = el('a', 'name', x.name || x.username);
    a.href = x.url;
    left.append(a, el('div', 'user', '@' + x.username));
    top.append(left, el('span', 'badge ' + x.status, LABEL[x.status]));
    item.append(top);

    if (!x.error) {
      const meta = el('div', 'meta');
      const add = (k, v) => { const d = el('div'); d.append(el('span', '', k + ': '), document.createTextNode(v)); meta.append(d); };
      add('Page', x.isGig ? 'Gig page' : 'Profile page');
      add('Country', x.country || 'not found');
      add('Reviews', x.reviews === null || x.reviews === undefined ? 'not found' : (x.rating ? x.rating.toFixed(1) + ' \u2605 ' : '') + '(' + x.reviewsText + ')');
      add('Local time', x.L === null ? 'not found' : hhmm(x.L));
      add('Zone', x.utc || '-');
      add('Diff vs my PC', fmtDiff(x.diff));
      if (x.expected) add('Expected', x.expected);
      item.append(meta);
    }
    if (x.reasons.length) item.append(el('div', 'reason', x.reasons.join(' / ')));
    if (x.note) item.append(el('div', 'note', x.note));
    item.append(el('div', 'open', (x.isGig ? 'Go to gig page \u2197' : 'Go to profile page \u2197')));
    box.append(item);
  });
}

/* ---------- XLS export (Excel-compatible HTML table) ---------- */
function esc(s) { return String(s === undefined || s === null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function downloadXls() {
  let list = currentList().filter(x => !x.error);
  if (settings.onlyMatch) list = list.filter(x => x.status === 'ok' || x.status === 'cand');
  if (!list.length) { alert('Nothing to download. Scan first.'); return; }
  const stamp = new Date();
  const p = n => String(n).padStart(2, '0');
  const fname = 'fiverr_lancers_' + stamp.getFullYear() + p(stamp.getMonth() + 1) + p(stamp.getDate()) + '_' + p(stamp.getHours()) + p(stamp.getMinutes()) + '.xls';
  const head = ['No', 'Name', 'Username', 'Country', 'Lancer local time', 'Expected local time', 'UTC zone', 'Time diff vs my PC', 'Rating', 'Reviews', 'Result', 'Reason / note', 'Found on', 'URL'];
  let html = '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="UTF-8">' +
    '<!--[if gte mso 9]><xml><x:ExcelWorkbook><x:ExcelWorksheets><x:ExcelWorksheet><x:Name>Lancers</x:Name></x:ExcelWorksheet></x:ExcelWorksheets></x:ExcelWorkbook></xml><![endif]-->' +
    '</head><body><table border="1"><tr>' + head.map(h => '<th style="background:#1dbf73;color:#fff">' + h + '</th>').join('') + '</tr>';
  list.forEach((x, i) => {
    html += '<tr>' + [
      i + 1, x.name, x.username, x.country, x.L === null ? '' : hhmm(x.L), x.expected, x.utc, fmtDiff(x.diff), x.rating === null || x.rating === undefined ? '' : x.rating, x.reviewsText || '',
      LABEL[x.status], x.reasons.concat(x.note ? [x.note] : []).join(' / '), x.isGig ? 'Gig page' : 'Profile page', '<a href="' + esc(x.url) + '">' + esc(x.url) + '</a>'
    ].map((v, idx) => idx === 13 ? '<td>' + v + '</td>' : '<td style="mso-number-format:\'\\@\'">' + esc(v) + '</td>').join('') + '</tr>';
  });
  html += '</table></body></html>';
  const blob = new Blob(['\ufeff' + html], { type: 'application/vnd.ms-excel;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = fname; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

/* ---------- country UI ---------- */
function populateSelect() {
  const sel = $('fCountry'); sel.innerHTML = '';
  const opt = (v, t) => { const o = document.createElement('option'); o.value = v; o.textContent = t; return o; };
  sel.append(opt('', '— Any country (no filter) —'));
  if (settings.customCountries.length) {
    const g = document.createElement('optgroup'); g.label = 'My countries';
    settings.customCountries.slice().sort((a, b) => a.name.localeCompare(b.name)).forEach(c => g.append(opt(c.name, c.name)));
    sel.append(g);
  }
  const g2 = document.createElement('optgroup'); g2.label = 'All countries';
  Object.keys(DEFAULT_TZ).filter(n => !ALIAS[n.toLowerCase()]).sort((a, b) => a.localeCompare(b))
    .forEach(n => g2.append(opt(n, n)));
  sel.append(g2);
  if (settings.country && !rangeOf(settings.country)) settings.country = '';
  sel.value = settings.country;
}
function tzHintText(min, max) {
  const pc = -new Date().getTimezoneOffset();
  return 'Their time vs my PC: ' + fmtDiff(min * 60 - pc) + ' to ' + fmtDiff(max * 60 - pc) + '  (my PC is ' + fmtUtc(pc) + ')';
}
function updateTzUi() {
  const name = settings.country, rg = rangeOf(name);
  $('tzBox').hidden = !name || !rg;
  $('btnDel').disabled = !isCustom(name);
  if (name && rg) {
    $('tzMin').value = rg[0]; $('tzMax').value = rg[1];
    $('tzHint').textContent = tzHintText(rg[0], rg[1]);
    $('btnResetTz').hidden = isCustom(name) || !settings.overrides[name];
  }
}
function onTzInput() {
  const name = settings.country; if (!name) return;
  const min = parseFloat($('tzMin').value), max = parseFloat($('tzMax').value);
  if (isNaN(min) || isNaN(max) || min > max) return;
  setRange(name, min, max); persist();
  $('tzHint').textContent = tzHintText(min, max);
  $('btnResetTz').hidden = isCustom(name) || !settings.overrides[name];
  render();
}
function onCountryChange() {
  settings.country = $('fCountry').value;
  persist(); updateTzUi(); render();
}
function showAddForm(show) {
  $('addForm').hidden = !show; $('addMsg').textContent = '';
  if (show) { $('newName').value = ''; $('newMin').value = ''; $('newMax').value = ''; $('newName').focus(); }
}
function saveNewCountry() {
  const name = $('newName').value.trim();
  const min = parseFloat($('newMin').value), max = parseFloat($('newMax').value);
  const msg = t => { $('addMsg').textContent = t; };
  if (!name) return msg('Enter a country name.');
  if (isNaN(min) || isNaN(max)) return msg('Enter the UTC range (e.g. 1 to 2).');
  if (min > max) return msg('"UTC from" must be smaller than or equal to "UTC to".');
  if (min < -12 || max > 14) return msg('UTC must be between -12 and +14.');
  const exists = Object.keys(DEFAULT_TZ).concat(settings.customCountries.map(c => c.name))
    .some(n => canon(n) === canon(name));
  if (exists) return msg('That country already exists in the list.');
  settings.customCountries.push({ name, min, max });
  settings.country = name;
  persist(); populateSelect(); updateTzUi(); showAddForm(false); render();
}
function deleteCountry() {
  const name = settings.country;
  if (!isCustom(name)) return;
  if (!confirm('Delete "' + name + '" from your added countries?')) return;
  settings.customCountries = settings.customCountries.filter(c => c.name !== name);
  delete settings.overrides[name];
  settings.country = '';
  persist(); populateSelect(); updateTzUi(); render();
}

/* ---------- other settings ---------- */
function loadSettingsToUi() {
  $('fTol').value = settings.tolerance; $('fRevMin').value = settings.revMin; $('fRevMax').value = settings.revMax; $('fHideVerified').checked = settings.hideVerified;
  $('fMaxDiff').value = settings.maxDiff; $('fFrom').value = settings.from; $('fTo').value = settings.to;
  $('fAuto').checked = settings.auto; $('optOnlyMatch').checked = settings.onlyMatch;
}
function readUi() {
  settings.tolerance = $('fTol').value === '' ? 0 : parseFloat($('fTol').value);
  settings.revMin = $('fRevMin').value; settings.revMax = $('fRevMax').value;
  settings.hideVerified = $('fHideVerified').checked;
  settings.maxDiff = $('fMaxDiff').value; settings.from = $('fFrom').value; settings.to = $('fTo').value;
  settings.auto = $('fAuto').checked; settings.onlyMatch = $('optOnlyMatch').checked;
  persist(); render();
}

/* ---------- init ---------- */
(async function init() {
  $('ver').textContent = 'v' + chrome.runtime.getManifest().version;
  const saved = await chrome.storage.local.get('settingsV2');
  if (saved.settingsV2) settings = { ...settings, ...saved.settingsV2 };
  if (!settings.overrides) settings.overrides = {};
  if (!Array.isArray(settings.customCountries)) settings.customCountries = [];
  loadSettingsToUi(); populateSelect(); updateTzUi();

  ['fTol', 'fRevMin', 'fRevMax', 'fHideVerified', 'fMaxDiff', 'fFrom', 'fTo', 'fAuto', 'optOnlyMatch'].forEach(id => {
    $(id).addEventListener('input', readUi); $(id).addEventListener('change', readUi);
  });
  $('fCountry').addEventListener('change', onCountryChange);
  $('tzMin').addEventListener('input', onTzInput);
  $('tzMax').addEventListener('input', onTzInput);
  $('btnResetTz').addEventListener('click', () => {
    delete settings.overrides[settings.country]; persist(); updateTzUi(); render();
  });
  $('btnAdd').addEventListener('click', () => showAddForm($('addForm').hidden));
  $('btnCancelNew').addEventListener('click', () => showAddForm(false));
  $('btnSaveNew').addEventListener('click', saveNewCountry);
  $('btnDel').addEventListener('click', deleteCountry);
  $('btnScan').addEventListener('click', scanAll);
  $('btnXls').addEventListener('click', downloadXls);

  chrome.tabs.onUpdated.addListener(async (tabId, info, tab) => {
    if (!settings.auto || info.status !== 'complete' || !tab.url || !/^https:\/\/([^/]*\.)?fiverr\.com\//.test(tab.url)) return;
    await scanTab(tab); render();
  });
  chrome.tabs.onRemoved.addListener(tabId => { if (results.delete(tabId)) render(); });

  setInterval(render, 30000);   // keep "My time" clock fresh
  render();
  scanAll();
})();
