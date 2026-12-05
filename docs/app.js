// Salvage app prototype: views, router and demo state (localStorage only).
import { FOODS, LADDER, GRADE, ladderStep, pricePerUnit, parseSms, bestMatch, CO2_PER_KG } from './logic.js';
import { T } from './i18n.js';

// Motion is optional: if it fails to load, views just appear without animating.
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
let animate = () => {};
if (!still) import('https://cdn.jsdelivr.net/npm/motion@12/+esm').then(m => { animate = m.animate; }).catch(() => {});

// ---------- class recipes (Tailwind + daisyUI) ----------
const C = {
  title: 'mb-1.5 text-[28px] leading-tight font-extrabold tracking-[-0.01em]',
  h3: 'mt-8 mb-3 text-lg font-bold',
  sub: 'mb-5 text-muted',
  card: 'card mb-3 rounded-2xl bg-white p-4',
  tap: 'transition-transform active:scale-[0.985]',
  row: 'flex items-baseline justify-between gap-3',
  big: 'text-[30px] leading-none font-extrabold font-stretch-extra-condensed',
  huge: 'text-[64px] leading-[0.9] font-extrabold tracking-[0.04em] font-stretch-extra-condensed',
  meta: 'text-sm text-muted',
  btn: 'btn mt-2.5 h-13 w-full rounded-full border-0 text-[17px] font-bold shadow-none',
  lime: 'bg-lime text-ink hover:bg-[#cfe80f]', dark: 'bg-ink text-white hover:bg-[#262626]', ghost: 'bg-soft text-ink hover:bg-line', bad: 'bg-transparent text-bad hover:bg-[#ffe1dd]',
  label: 'mt-3.5 mb-1.5 block font-semibold',
  input: 'input h-12 w-full rounded-xl border-2 border-line text-[17px] focus:border-ink focus:outline-none',
  select: 'select h-12 w-full rounded-xl border-2 border-line text-[17px] focus:border-ink focus:outline-none',
  hint: 'mt-1.5 text-sm text-muted',
  err: 'font-semibold text-bad',
};
const TAG = { full: 'bg-[#e6f4ea]', markdown: 'bg-[#fff1c2]', processor: 'bg-[#ffe0d3]', restaurant: 'bg-[#ffd0e0]', foodbank: 'bg-[#dbe8ff]', compost: 'bg-[#e2dcd8]' };

const svg = d => `<svg class="size-5.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICON = {
  home: svg('<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>'),
  new: svg('<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>'),
  sms: svg('<path d="M21 12a8 8 0 0 1-11.6 7.1L4 21l1.9-5.4A8 8 0 1 1 21 12z"/>'),
  impact: svg('<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'),
  alerts: svg('<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0"/>'),
  next: svg('<path d="m9 6 6 6-6 6"/>'),
};

// ---------- data ----------
const BUYERS = [
  { id: 'b1', type: 'processor',  en: 'Sauce & pickle maker', bn: 'সস ও আচার কারখানা', area: 'Bogura Sadar', km: 6 },
  { id: 'b2', type: 'processor',  en: 'Dried-food maker',     bn: 'শুকনো খাবার কারখানা', area: 'Gazipur', km: 14 },
  { id: 'b3', type: 'restaurant', en: 'Restaurant kitchen',   bn: 'রেস্তোরাঁর রান্নাঘর', area: 'Dhanmondi', km: 2 },
  { id: 'b4', type: 'shop',       en: 'Discount shop',        bn: 'ছাড়ের দোকান', area: 'Mirpur', km: 3 },
  { id: 'b5', type: 'foodbank',   en: 'Food bank',            bn: 'ফুড ব্যাংক', area: 'Mohammadpur', km: 4 },
];
const ROLES = {
  farmer:     { kind: 'seller', en: 'Farmer',          bn: 'কৃষক',            area: 'Shibganj, Bogura', who: { en: 'Lists crops by app or SMS', bn: 'অ্যাপ বা SMS-এ ফসল তালিকা করেন' } },
  shop:       { kind: 'seller', en: 'Superstore',      bn: 'সুপারশপ',          area: 'Gulshan, Dhaka',   who: { en: 'Clears near-expiry stock', bn: 'মেয়াদ শেষের কাছাকাছি পণ্য বিক্রি' } },
  processor:  { kind: 'buyer',  buyer: 'b1', en: 'Processor',  bn: 'প্রক্রিয়াকারী', who: { en: 'Sauce, pickle and drying', bn: 'সস, আচার ও শুকানো' } },
  restaurant: { kind: 'buyer',  buyer: 'b3', en: 'Restaurant', bn: 'রেস্তোরাঁ',     who: { en: 'Buys food with hours left', bn: 'কয়েক ঘণ্টা বাকি খাবার কেনে' } },
  bank:       { kind: 'buyer',  buyer: 'b5', en: 'Food bank / NGO', bn: 'ফুড ব্যাংক / এনজিও', who: { en: 'Takes free donations', bn: 'বিনামূল্যে দান গ্রহণ' } },
};
const KG_PER = { kg: 1, cup: 0.1, pack: 0.4 };
const FEE = 0.10; // shortcut: flat 10% sale fee, the team still has to settle 8–12%.


// ---------- state (localStorage only) ----------
const KEY = 'salvage-proto-v1';
function seed() {
  return {
    lang: 'en', role: null, clock: 0, next: 1046,
    listings: [
      mk(1040, 'tomato', 300, 'B', 60, 'sms', 'farmer'),
      mk(1041, 'yogurt', 40, 'A', 40, 'app', 'shop'),
      mk(1042, 'brinjal', 80, 'C', 10, 'sms', 'farmer'),
      { ...mk(1043, 'potato', 500, 'B', 30, 'sms', 'farmer'), status: 'paid', buyerId: 'b1', price: 18, createdAt: -40, pickedAt: -22, code: '3301' },
      { ...mk(1044, 'bread', 60, 'A', 3, 'app', 'shop'), status: 'donated', buyerId: 'b5', price: 0, createdAt: -10, pickedAt: -7, code: '8812' },
      { ...mk(1045, 'mango', 120, 'B', 20, 'sms', 'farmer'), status: 'paid', buyerId: 'b3', price: 43, createdAt: -30, pickedAt: -14, code: '5520' },
    ],
    sms: [],
  };
  function mk(n, food, qty, grade, hours, channel, by) {
    return { id: 'S-' + n, food, qty, grade, useBy: hours, channel, by, status: 'listed', createdAt: 0, sample: true };
  }
}
let S;
try { S = JSON.parse(localStorage.getItem(KEY)) || seed(); } catch { S = seed(); }
const save = () => localStorage.setItem(KEY, JSON.stringify(S));

// ---------- helpers ----------
const t = k => T[S.lang][k];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const name = o => o[S.lang] || o.en;
const left = l => l.useBy - S.clock;
const tk = n => 'Tk ' + Math.round(n).toLocaleString('en-IN');
const role = () => ROLES[S.role];
const me = () => role()?.buyer && BUYERS.find(b => b.id === role().buyer);
const buyerById = id => BUYERS.find(b => b.id === id);
const sellerArea = l => ROLES[l.by]?.area || '';
const unitLbl = f => FOODS[f].unit;
const priceLbl = (l, p, unit) => ['compost', 'rejected'].includes(l.status) ? '—' : p ? tk(p) + (unit || '') : t('free');
function priceOf(l) { return l.status === 'listed' ? pricePerUnit(l.food, l.grade, left(l)) : l.price; }

// Listings past use-by are never sold: move them to compost. Match the rest to the nearest fitting buyer.
function tick() {
  for (const l of S.listings) {
    if (l.status === 'listed' && left(l) <= 0) l.status = 'compost';
    if (l.status === 'listed') l.alertedTo = bestMatch(BUYERS, left(l))?.id || null;
  }
}
function toast(msg) {
  const el = document.getElementById('toast');
  el.innerHTML = `<div class="alert rounded-2xl border-0 bg-ink text-white">${esc(msg)}</div>`;
  animate(el.firstChild, { opacity: [0, 1], y: [20, 0] }, { duration: 0.24, ease: [0.22, 1, 0.36, 1] });
  clearTimeout(toast.h); toast.h = setTimeout(() => el.replaceChildren(), 2400);
}
function newListing(food, qty, grade, hours, channel) {
  const l = { id: 'S-' + S.next++, food, qty, grade, useBy: S.clock + hours, channel, by: S.role, status: 'listed', createdAt: S.clock };
  S.listings.unshift(l); tick(); save();
  return l;
}

// ---------- views ----------
function stepTag(l) {
  const st = l.status === 'listed' ? ladderStep(left(l)) : null;
  const badge = 'badge shrink-0 rounded-full border-0 font-semibold';
  return st ? `<span class="${badge} ${TAG[st.id]}">${name(st)}${st.off && st.off < 100 ? ' −' + st.off + '%' : ''}</span>` : `<span class="${badge} bg-ink text-white">${t('st_' + l.status)}</span>`;
}
function listCard(l) {
  const f = FOODS[l.food], h = left(l), p = priceOf(l);
  return `<a class="${C.card} ${C.tap}" href="#/l/${l.id}">
    <div class="${C.row}"><b class="text-lg">${name(f)} · ${l.qty} ${f.unit}</b>${stepTag(l)}</div>
    <div class="${C.row} mt-2"><span class="${C.big}">${priceLbl(l, p, `<span class="${C.meta}">/${f.unit}</span>`)}</span>
    <span class="${C.meta}">${l.status === 'listed' ? (h > 0 ? h + ' ' + t('hLeft') : t('pastUse')) : l.id} · ${t('grade')} ${l.grade}</span></div>
    <div class="${C.meta} mt-1.5">${esc(sellerArea(l))}${l.sample ? ' · ' + t('sample') : ''}</div>
  </a>`;
}

const views = {
  roles() {
    const group = kind => `<div class="grid gap-2">${Object.entries(ROLES).filter(([, r]) => r.kind === kind).map(([k, r]) => `<button class="flex cursor-pointer items-center gap-3 rounded-2xl bg-white p-4 text-left transition-colors hover:bg-soft ${C.tap}" type="button" data-role="${k}"><span class="grid flex-1 gap-0.5"><b class="text-lg">${name(r)}</b><span class="${C.meta}">${name(r.who)}</span></span><span class="text-muted">${ICON.next}</span></button>`).join('')}</div>`;
    return `<h2 class="${C.title}">${t('pick')}</h2><p class="${C.sub}">${t('pickSub')}</p>
    <h3 class="mb-2 font-semibold text-muted">${t('sellGroup')}</h3>${group('seller')}
    <h3 class="mt-6 mb-2 font-semibold text-muted">${t('buyGroup')}</h3>${group('buyer')}`;
  },
  home() {
    if (role().kind === 'seller') {
      const mine = S.listings.filter(l => l.by === S.role);
      return `<h2 class="${C.title}">${t('homeSeller')}</h2><p class="${C.sub}">${t('homeSellerSub')}</p>
      <div class="mb-5 grid grid-cols-2 gap-2"><a class="${C.btn} ${C.lime} mt-0" href="#/new">${t('newTitle')}</a><a class="${C.btn} ${C.ghost} mt-0" href="#/sms">${t('smsTitle')}</a></div>
      ${mine.map(listCard).join('') || `<div class="${C.card} text-muted">${t('none')}</div>`}`;
    }
    const b = me();
    const open = S.listings.filter(l => l.status === 'listed' && ladderStep(left(l)).buyers.includes(b.type));
    const mine = S.listings.filter(l => l.buyerId === b.id);
    return `<h2 class="${C.title}">${t('homeBuyer')}</h2><p class="${C.sub}">${name(b)}, ${b.area}. ${t('homeBuyerSub')}</p>
      ${open.map(listCard).join('') || `<div class="${C.card}">${t('noAlerts')}</div>`}
      <h3 class="${C.h3}">${t('myPickups')}</h3>
      ${mine.map(listCard).join('') || `<div class="${C.card} text-muted">${t('none')}</div>`}`;
  },
  new() {
    const def = S.role === 'shop' ? 'yogurt' : 'tomato';
    const opts = Object.entries(FOODS).map(([k, f]) => `<option value="${k}"${k === def ? ' selected' : ''}>${name(f)} (${f.unit})</option>`).join('');
    return `<h2 class="${C.title}">${t('newTitle')}</h2><p class="${C.sub}">${t('newSub')}</p>
    <form id="newForm" class="${C.card}" novalidate>
      <label class="${C.label}" for="nf">${t('food')}</label><select class="${C.select}" id="nf" name="food">${opts}</select>
      <label class="${C.label}" for="nq">${t('qty')}</label><input class="${C.input}" id="nq" name="qty" type="number" inputmode="decimal" min="1" max="100000" required value="${S.role === 'shop' ? 40 : 300}">
      <span class="${C.label}" id="ngl">${t('grade')}</span>
      <div class="grid grid-cols-3 gap-1 rounded-xl bg-soft p-1" role="group" aria-labelledby="ngl">${Object.keys(GRADE).map(g => `<button class="btn h-10 rounded-lg border-0 bg-transparent font-bold shadow-none aria-pressed:bg-ink aria-pressed:text-white" type="button" data-g="${g}" aria-pressed="${g === 'B'}">${g}</button>`).join('')}</div>
      <p class="${C.hint}">${t('gradeHint')}</p>
      <label class="${C.label}" for="nh">${t('hours')}</label><input class="${C.input}" id="nh" name="hours" type="number" inputmode="numeric" min="1" max="720" required value="${S.role === 'shop' ? 48 : 72}">
      <div class="card mt-5 rounded-2xl bg-soft p-4"><div class="${C.row}"><span>${t('priceNow')}</span><b class="${C.big}" id="prev"></b></div><div class="${C.meta}" id="prevStep"></div></div>
      <p class="${C.err}" id="nerr" role="alert"></p>
      <button class="${C.btn} ${C.lime}" type="submit">${t('create')}</button>
    </form>`;
  },
  sms() {
    const ex = S.lang === 'bn' ? ['টমেটো ৩০০কেজি B', 'দই ৪০কাপ A 2D'] : ['TOMATO 300KG B', 'YOGURT 40CUP A 2D', 'BRINJAL 80KG C 10H'];
    const voice = 'webkitSpeechRecognition' in window || 'SpeechRecognition' in window;
    const bubble = 'chat-bubble max-w-[82%] text-[15px] break-words whitespace-pre-wrap';
    return `<h2 class="${C.title}">${t('smsTitle')}</h2><p class="${C.sub}">${t('smsSub')}</p>
    <div class="flex min-h-80 flex-col rounded-2xl bg-[#ece3dd] p-3" id="thread" aria-live="polite">${S.sms.map(m => m.me
      ? `<div class="chat chat-end"><div class="${bubble} bg-ink text-white">${esc(m.text)}</div></div>`
      : `<div class="chat chat-start"><div class="${bubble} bg-white text-ink">${esc(m.text)}</div></div>`).join('')}</div>
    <form class="mt-2.5 grid grid-cols-[1fr_auto_auto] gap-2" id="smsForm">
      <label class="sr-only" for="smsIn">SMS</label>
      <input class="${C.input} uppercase" id="smsIn" placeholder="${t('smsPh')}" autocomplete="off" maxlength="60">
      ${voice ? `<button class="btn h-12 rounded-full border-0 px-4 font-bold shadow-none ${C.ghost}" type="button" id="voiceBtn">${t('voice')}</button>` : '<span></span>'}
      <button class="btn h-12 rounded-full border-0 px-5 font-bold shadow-none ${C.dark}" type="submit">${t('send')}</button>
    </form>
    <div class="mt-3 flex flex-wrap gap-2">${ex.map(e => `<button class="btn btn-sm rounded-full border-0 bg-soft font-semibold text-ink shadow-none hover:bg-line" type="button" data-ex="${esc(e)}">${esc(e)}</button>`).join('')}</div>`;
  },
  l(id) {
    const l = S.listings.find(x => x.id === id);
    if (!l) return `<p>Not found.</p><a class="${C.btn} ${C.lime}" href="#/home">Back</a>`;
    const f = FOODS[l.food], h = left(l), p = priceOf(l), step = ladderStep(h);
    const isSeller = role().kind === 'seller', b = me();
    const buyer = buyerById(l.buyerId), alerted = buyerById(l.alertedTo);
    const head = `<a href="#/home" class="${C.meta} link link-hover">← ${t(isSeller ? 'myFood' : 'alerts')}</a>
      <h2 class="${C.title} mt-3">${name(f)} · ${l.qty} ${f.unit}</h2>
      <p class="${C.sub}">${l.id} · ${t('grade')} ${l.grade} · ${l.channel.toUpperCase()} · ${t('area')}: ${esc(sellerArea(l))}${!isSeller && b ? ' · ' + t('dist') + ' ' + b.km + ' km' : ''}</p>
      <div class="${C.card}"><div class="${C.row}"><span>${t('priceNow')}</span>${stepTag(l)}</div>
      <div class="${C.row} mt-2"><span class="${C.huge} text-5xl">${priceLbl(l, p)}</span><span class="${C.meta}">${p && priceLbl(l, p) !== '—' ? tk(p * l.qty) + ' ' + t('total') : ''}</span></div>
      ${l.status === 'listed' ? `<div class="${C.meta} mt-1.5">${h} ${t('hLeft')}</div>` : ''}</div>`;
    const cur = l.status === 'listed' ? step : (l.status === 'compost' ? LADDER[5] : null);
    const ci = cur ? LADDER.indexOf(cur) : -1;
    const ladder = `<div class="${C.card}"><b class="mb-1">${t('ladder')}</b><ol class="m-0 list-none p-0">${LADDER.map((s, i) => {
      const now = cur === s, past = i < ci;
      return `<li class="grid grid-cols-[14px_1fr_auto] items-center gap-2.5 py-2 ${now ? 'font-bold text-ink' : 'text-muted'} ${past ? 'line-through' : ''}">
        <span class="size-3 rounded-full ${now ? 'bg-tomato ring-4 ring-[#ffd8ca]' : 'bg-line'}"></span><span>${name(s)}</span>
        <span class="${C.meta}">${s.min === -Infinity ? t('pastUse') : '≥ ' + s.min + ' h'}${s.id === 'foodbank' ? ' · ' + t('free') : s.off && s.off < 100 ? ' · −' + s.off + '%' : ''}</span></li>`;
    }).join('')}</ol></div>`;
    const order = ['listed', 'pickup', 'paid'];
    const at = l.status === 'donated' ? 2 : order.indexOf(l.status);
    const timeline = ['rejected', 'compost'].includes(l.status) ? '' :
      `<div class="${C.card}"><b>${t('status')}</b><ul class="steps steps-vertical min-h-0">${['st_listed', 'st_pickup', l.status === 'donated' ? 'st_donated' : 'st_paid'].map((k, i) => `<li class="step ${i <= at ? 'step-success' : 'text-muted'}">${t(k)}</li>`).join('')}</ul></div>`;

    let act = '';
    if (l.status === 'listed' && isSeller) {
      act = `<div class="${C.card} bg-soft"><div>${alerted ? `${t('alertSent')}: <b>${name(alerted)}</b>, ${alerted.area} · ${alerted.km} km` : t('noMatch')}</div></div>`;
    } else if (l.status === 'listed' && b && step.buyers.includes(b.type)) {
      act = `<button class="${C.btn} ${C.lime}" type="button" data-act="accept">${b.type === 'foodbank' ? t('acceptDon') : t('accept')}</button>`;
    } else if (l.status === 'pickup') {
      act = `<div class="${C.card}"><b>${t('pickupAt')}</b><div>${t('van')}</div><div class="${C.meta}">${buyer ? name(buyer) + ', ' + buyer.area : ''}</div></div>`;
      if (isSeller) act += `<div class="${C.card}"><div class="${C.meta}">${t('code')}</div><div class="${C.huge}">${l.code}</div><p class="${C.hint}">${t('codeHint')}</p></div>`;
      else if (b && l.buyerId === b.id) act += `<form class="${C.card}" id="recvForm" novalidate><b>${t('receive')}</b>
          <label class="${C.label}" for="rc">${t('enterCode')}</label><input class="${C.input} text-[28px] tracking-[.3em]" id="rc" inputmode="numeric" maxlength="4" autocomplete="off">
          <p class="${C.hint}">${t('codeDemo')} ${l.code}</p><p class="${C.err}" id="rerr" role="alert"></p>
          <button class="${C.btn} ${C.lime}" type="submit">${t('okFood')}</button>
          <label class="${C.label}" for="rr">${t('reason')}</label><select class="${C.select}" id="rr"><option value="spoiled">${t('r_spoiled')}</option><option value="grade">${t('r_grade')}</option><option value="weight">${t('r_weight')}</option></select>
          <button class="${C.btn} ${C.bad}" type="button" data-act="reject">${t('reject')}</button></form>`;
    } else if (l.status === 'paid' || l.status === 'donated') {
      const gross = l.price * l.qty, fee = Math.round(gross * FEE);
      act = l.status === 'paid' ? `<div class="${C.card}"><b>${tk(gross - fee)} ${t('paidMsg')}</b>
          <div class="${C.row} ${C.meta} mt-2"><span>${t('buyerPays')}</span><span>${tk(gross)}</span></div>
          <div class="${C.row} ${C.meta}"><span>${t('fee')}</span><span>− ${tk(fee)}</span></div>
          <div class="${C.row}"><b>${t('sellerGets')}</b><b>${tk(gross - fee)}</b></div></div>`
        : `<div class="${C.card}"><div><b>${t('st_donated')}</b> → ${buyer ? name(buyer) : ''}</div></div>`;
    } else if (l.status === 'compost') act = `<div class="${C.card}">${t('compostMsg')}</div>`;
    else if (l.status === 'rejected') act = `<div class="${C.card}"><b>${t('rejectedMsg')}</b><div class="${C.meta}">${t('reason')}: ${t('r_' + l.reason)}</div></div>`;
    const cancelBtn = l.status === 'listed' && isSeller ? `<button class="${C.btn} ${C.bad}" type="button" data-act="cancel">${t('cancel')}</button>` : '';
    return head + act + timeline + ladder + cancelBtn;
  },
  impact() {
    const done = S.listings.filter(l => l.status === 'paid' || l.status === 'donated');
    const lost = S.listings.filter(l => l.status === 'compost' || l.status === 'rejected');
    const kg = done.reduce((a, l) => a + l.qty * KG_PER[unitLbl(l.food)], 0);
    const pct = done.length + lost.length ? Math.round(100 * done.length / (done.length + lost.length)) : 0;
    const avgH = done.length ? (done.reduce((a, l) => a + (l.pickedAt - l.createdAt), 0) / done.length).toFixed(1) : '0';
    const by = {};
    for (const l of done) { const k = l.status === 'donated' ? 'foodbank' : (buyerById(l.buyerId)?.type === 'restaurant' ? 'restaurant' : buyerById(l.buyerId)?.type === 'processor' ? 'processor' : 'markdown'); by[k] = (by[k] || 0) + l.qty * KG_PER[unitLbl(l.food)]; }
    const max = Math.max(1, ...Object.values(by));
    const stat = (v, k) => `<div class="stat rounded-2xl bg-white p-4"><div class="stat-value ${C.huge} text-[44px]">${v}</div><div class="stat-desc text-sm whitespace-normal text-muted">${t(k)}</div></div>`;
    return `<h2 class="${C.title}">${t('impTitle')}</h2><p class="${C.sub}">${t('impSub')}</p>
    <div class="grid grid-cols-2 gap-2.5">${stat(Math.round(kg), 'kg')}${stat(Math.round(kg * CO2_PER_KG), 'co2')}${stat(pct + '%', 'before')}${stat(avgH, 'pickupH')}</div>
    <div class="${C.card} mt-3"><b>${t('byStep')}</b>
      ${LADDER.slice(1, 5).map(s => `<div class="my-1.5 grid grid-cols-[96px_1fr_56px] items-center gap-2 text-sm"><span>${name(s)}</span><progress class="progress h-3 text-tomato" value="${Math.round(100 * (by[s.id] || 0) / max)}" max="100"></progress><span class="${C.meta}">${Math.round(by[s.id] || 0)} kg</span></div>`).join('')}
    </div>
    <p class="${C.hint}">${t('co2Note')}</p>
    <button class="${C.btn} ${C.dark}" type="button" onclick="print()">${t('report')}</button>`;
  },
};

// ---------- router ----------
function render() {
  document.documentElement.lang = S.lang;
  let [, view, arg] = location.hash.split('/');
  if (!S.role) view = 'roles';
  else if (!views[view] || view === 'roles') view = 'home';
  if ((view === 'new' || view === 'sms') && role().kind !== 'seller') view = 'home';
  tick();
  const main = document.getElementById('main');
  main.innerHTML = `<div>${views[view](arg)}</div>`;
  animate(main.firstChild, { opacity: [0, 1], y: [10, 0] }, { duration: 0.32, ease: [0.22, 1, 0.36, 1] });
  document.getElementById('langBtn').textContent = t('lang');
  const rb = document.getElementById('roleBtn');
  rb.textContent = S.role ? name(role()) : t('switchRole');
  rb.hidden = !S.role;
  const clock = document.getElementById('clock');
  clock.hidden = !S.role;
  const pill = 'btn btn-sm rounded-full border-0 font-semibold shadow-none';
  clock.innerHTML = `<span class="text-white/70">${t('clock')}</span><b class="text-xl font-extrabold text-lime font-stretch-extra-condensed">+${S.clock} h</b><span class="flex-1"></span><button class="${pill} bg-lime text-ink hover:bg-[#cfe80f]" type="button" data-act="plus6">${t('plus6')}</button><button class="${pill} bg-white/12 text-white hover:bg-white/20" type="button" data-act="reset">${t('reset')}</button>`;
  const tabs = document.getElementById('tabs');
  tabs.hidden = !S.role;
  if (S.role) {
    const items = role().kind === 'seller' ? [['home', t('myFood'), 'home'], ['new', t('newL'), 'new'], ['sms', t('sms'), 'sms'], ['impact', t('impact'), 'impact']] : [['home', t('alerts'), 'alerts'], ['impact', t('impact'), 'impact']];
    tabs.innerHTML = items.map(([h, lbl, ic]) => `<a class="transition-colors hover:text-white ${h === view ? 'dock-active text-lime' : ''}" href="#/${h}" ${h === view ? 'aria-current="page"' : ''}>${ICON[ic]}<span class="dock-label text-xs font-semibold">${lbl}</span></a>`).join('');
  }
  wire(view, arg);
}

function wire(view, arg) {
  const $ = s => document.querySelector(s);
  if (view === 'new') {
    let g = 'B';
    const upd = () => {
      const food = $('#nf').value, h = Number($('#nh').value) || 0, st = ladderStep(h);
      const p = pricePerUnit(food, g, h);
      $('#prev').textContent = st.id === 'compost' ? '—' : p ? tk(p) + '/' + FOODS[food].unit : t('free');
      $('#prevStep').textContent = name(st);
    };
    document.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { g = b.dataset.g; document.querySelectorAll('[data-g]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); upd(); });
    $('#newForm').oninput = upd; upd();
    $('#newForm').onsubmit = e => {
      e.preventDefault();
      const qty = Number($('#nq').value), h = Number($('#nh').value);
      if (!(qty > 0 && qty <= 100000)) return $('#nerr').textContent = T[S.lang].smsErr.qty;
      if (!(h >= 1 && h <= 720)) return $('#nerr').textContent = T[S.lang].smsErr.hours;
      const l = newListing($('#nf').value, qty, g, h, 'app');
      toast(t('created')); location.hash = '#/l/' + l.id;
    };
  }
  if (view === 'sms') {
    const form = $('#smsForm'), input = $('#smsIn');
    const th = $('#thread'); th.scrollTop = th.scrollHeight;
    form.onsubmit = e => {
      e.preventDefault();
      const text = input.value.trim(); if (!text) return;
      S.sms.push({ me: true, text });
      const r = parseSms(text);
      if (r.ok) {
        const l = newListing(r.food, r.qty, r.grade, r.hours, 'sms');
        const p = pricePerUnit(r.food, r.grade, r.hours);
        S.sms.push({ me: false, text: t('smsOk')({ ...r, food: name(FOODS[r.food]), unit: FOODS[r.food].unit }, l.id, p ? tk(p) + '/' + FOODS[r.food].unit : t('free')) });
      } else S.sms.push({ me: false, text: T[S.lang].smsErr[r.error] });
      save(); render(); document.getElementById('smsIn')?.focus();
    };
    document.querySelectorAll('[data-ex]').forEach(b => b.onclick = () => { input.value = b.dataset.ex; input.focus(); });
    const vb = $('#voiceBtn');
    if (vb) vb.onclick = () => {
      const R = window.SpeechRecognition || window.webkitSpeechRecognition, rec = new R();
      rec.lang = S.lang === 'bn' ? 'bn-BD' : 'en-IN';
      vb.textContent = t('listening');
      rec.onresult = ev => { input.value = ev.results[0][0].transcript; };
      rec.onend = () => { vb.textContent = t('voice'); };
      rec.start();
    };
  }
  if (view === 'l') {
    const l = S.listings.find(x => x.id === arg); if (!l) return;
    const act = $('[data-act=accept]');
    if (act) act.onclick = () => {
      tick(); if (l.status !== 'listed') return render();
      Object.assign(l, { status: 'pickup', buyerId: me().id, price: pricePerUnit(l.food, l.grade, left(l)), code: String(1000 + Math.floor(Math.random() * 9000)), pickedAt: S.clock });
      save(); toast(t('booked')); render();
    };
    const cancel = $('[data-act=cancel]');
    if (cancel) cancel.onclick = () => { S.listings = S.listings.filter(x => x !== l); save(); location.hash = '#/home'; };
    const rf = $('#recvForm');
    if (rf) {
      rf.onsubmit = e => {
        e.preventDefault();
        if ($('#rc').value.trim() !== l.code) return $('#rerr').textContent = t('wrongCode');
        // Use-by passed while in transit: never sold.
        if (left(l) <= 0) { l.status = 'compost'; save(); return render(); }
        l.status = l.price > 0 ? 'paid' : 'donated'; save(); toast(t('paidT')); render();
      };
      $('[data-act=reject]').onclick = () => { l.status = 'rejected'; l.reason = $('#rr').value; save(); toast(t('rejT')); render(); };
    }
  }
}

document.addEventListener('click', e => {
  const r = e.target.closest('[data-role]');
  if (r) { S.role = r.dataset.role; save(); location.hash = '#/home'; render(); return; }
  const a = e.target.closest('[data-act]');
  if (a?.dataset.act === 'plus6') { S.clock += 6; tick(); save(); toast(t('moved')); render(); }
  if (a?.dataset.act === 'reset') { const { lang, role } = S; S = seed(); S.lang = lang; S.role = role; save(); toast(t('resetT')); render(); }
});
document.getElementById('langBtn').onclick = () => { S.lang = S.lang === 'en' ? 'bn' : 'en'; save(); render(); };
document.getElementById('roleBtn').onclick = e => { e.preventDefault(); S.role = null; save(); history.replaceState(null, '', '#/'); render(); };
addEventListener('hashchange', () => { render(); document.getElementById('main').focus({ preventScroll: true }); scrollTo(0, 0); });
render();
