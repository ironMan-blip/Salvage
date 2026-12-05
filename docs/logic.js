// Salvage prototype logic: pricing ladder, SMS parsing, matching. No backend; pure functions.

export const FOODS = {
  tomato:  { en: 'Tomato',       bn: 'টমেটো',       unit: 'kg',  price: 40,  alias: ['TOMATO', 'টমেটো'] },
  potato:  { en: 'Potato',       bn: 'আলু',          unit: 'kg',  price: 30,  alias: ['POTATO', 'ALU', 'আলু'] },
  brinjal: { en: 'Brinjal',      bn: 'বেগুন',        unit: 'kg',  price: 50,  alias: ['BRINJAL', 'BEGUN', 'বেগুন'] },
  gourd:   { en: 'Bottle gourd', bn: 'লাউ',          unit: 'kg',  price: 40,  alias: ['GOURD', 'LAU', 'লাউ'] },
  chilli:  { en: 'Green chilli', bn: 'কাঁচা মরিচ',   unit: 'kg',  price: 120, alias: ['CHILLI', 'MORICH', 'মরিচ'] },
  beans:   { en: 'Beans',        bn: 'শিম',          unit: 'kg',  price: 60,  alias: ['BEANS', 'SHIM', 'শিম'] },
  mango:   { en: 'Mango',        bn: 'আম',           unit: 'kg',  price: 100, alias: ['MANGO', 'AM', 'আম'] },
  yogurt:  { en: 'Yogurt',       bn: 'দই',           unit: 'cup', price: 60,  alias: ['YOGURT', 'DOI', 'দই'] },
  bread:   { en: 'Bread',        bn: 'পাউরুটি',      unit: 'pack', price: 70, alias: ['BREAD', 'PAURUTI', 'পাউরুটি'] },
};

// Rescue ladder by hours left before the "use by" time. Food moves down only when time runs out.
export const LADDER = [
  { id: 'full',      min: 48,  off: 0,   en: 'Full price',  bn: 'পূর্ণ দাম',      buyers: ['shop', 'processor', 'restaurant'] },
  { id: 'markdown',  min: 24,  off: 30,  en: 'Markdown',    bn: 'ছাড়',            buyers: ['shop', 'processor', 'restaurant'] },
  { id: 'processor', min: 12,  off: 50,  en: 'Processors',  bn: 'প্রক্রিয়াকারী',   buyers: ['processor'] },
  { id: 'restaurant',min: 4,   off: 60,  en: 'Restaurants', bn: 'রেস্তোরাঁ',       buyers: ['restaurant'] },
  { id: 'foodbank',  min: 0,   off: 100, en: 'Food bank',   bn: 'ফুড ব্যাংক',      buyers: ['foodbank'] },
  { id: 'compost',   min: -Infinity, off: 100, en: 'Feed / compost', bn: 'পশুখাদ্য / কম্পোস্ট', buyers: [] },
];

export const GRADE = { A: 1, B: 0.85, C: 0.6 };

export function ladderStep(hoursLeft) {
  // Past "use by" (0h) is never sold or donated: compost only.
  if (!(hoursLeft > 0)) return LADDER[LADDER.length - 1];
  return LADDER.find(s => hoursLeft >= s.min);
}

export function pricePerUnit(food, grade, hoursLeft) {
  const step = ladderStep(hoursLeft);
  const base = FOODS[food].price * (GRADE[grade] ?? GRADE.B);
  return Math.round(base * (100 - step.off) / 100);
}

const BN_DIGITS = '০১২৩৪৫৬৭৮৯';
const toLatin = s => s.replace(/[০-৯]/g, d => BN_DIGITS.indexOf(d));
const UNIT_RE = /^(\d+(?:\.\d+)?)\s*(KG|কেজি|CUP|CUPS|কাপ|PCS|PACK|প্যাকেট)?$/i;

// "TOMATO 300KG B 3D" -> { food, qty, grade, hours }. Grade defaults to B, hours to 72.
export function parseSms(text) {
  const raw = toLatin(String(text || '').trim().toUpperCase());
  if (!raw) return { ok: false, error: 'empty' };
  const tokens = raw.replace(/(\d)\s+(KG|কেজি|CUPS?|কাপ|PCS|PACK|প্যাকেট)\b/gi, '$1$2').split(/\s+/);
  let food, qty, grade = 'B', hours = 72;
  for (const t of tokens) {
    const f = Object.keys(FOODS).find(k => FOODS[k].alias.includes(t));
    if (f && !food) { food = f; continue; }
    const q = t.match(UNIT_RE);
    if (q && qty === undefined) { qty = Number(q[1]); continue; }
    if (/^[ABC]$/.test(t)) { grade = t; continue; }
    const h = t.match(/^(\d+)(H|D)$/);
    if (h) { hours = Number(h[1]) * (h[2] === 'D' ? 24 : 1); continue; }
  }
  if (!food) return { ok: false, error: 'food' };
  if (!(qty > 0) || qty > 100000) return { ok: false, error: 'qty' };
  if (!(hours > 0) || hours > 24 * 30) return { ok: false, error: 'hours' };
  return { ok: true, food, qty, grade, hours };
}

// Nearest buyer whose type fits the current ladder step.
export function bestMatch(buyers, hoursLeft) {
  const step = ladderStep(hoursLeft);
  return buyers.filter(b => step.buyers.includes(b.type)).sort((a, b) => a.km - b.km)[0] || null;
}

// shortcut: one flat factor for all foods, replace with per-food published emission factors before the pilot.
export const CO2_PER_KG = 2.5;
