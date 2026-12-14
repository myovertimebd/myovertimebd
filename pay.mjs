// Shared pay, holiday and Bangla-date logic. Dashboard, History and Pay Slip all use this.

export const num = (value, fallback = 0) => {
  if (value === "" || value === null || value === undefined) return fallback;
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
};

const HOLIDAYS_2026 = {
  "0-1": "New Year", "1-21": "Shaheed Day", "2-17": "Bangabandhu B-day",
  "2-19": "Eid-ul-Fitr", "2-20": "Eid-ul-Fitr", "2-21": "Eid-ul-Fitr", "2-22": "Eid-ul-Fitr", "2-23": "Eid-ul-Fitr",
  "2-26": "Independence Day", "3-14": "Pohela Boishakh", "4-1": "May Day",
  "4-28": "Eid-ul-Azha", "4-29": "Eid-ul-Azha", "4-30": "Eid-ul-Azha",
  "5-26": "Ashura", "7-5": "July Mass Uprising Day", "7-26": "Eid-e-Miladunnabi", "9-21": "Durga Puja",
  "11-16": "Victory Day", "11-25": "Christmas",
};

// Dates that fall on the same day every year. Moon/lunar holidays are only known for 2026 here.
const FIXED_KEYS = ["0-1", "1-21", "2-17", "2-26", "3-14", "4-1", "7-5", "11-16", "11-25"];
const FIXED_HOLIDAYS = Object.fromEntries(FIXED_KEYS.map((k) => [k, HOLIDAYS_2026[k]]));

// 2027 list as reported in December 2026; moon-dependent dates (Eid, Ashura, Milad...) may move by a day.
const HOLIDAYS_2027 = {
  ...FIXED_HOLIDAYS,
  "0-24": "Shab-e-Barat", "2-5": "Jumatul Bida", "2-7": "Shab-e-Qadr",
  "2-10": "Eid-ul-Fitr", "2-11": "Eid-ul-Fitr", "2-12": "Eid-ul-Fitr",
  "4-17": "Eid-ul-Azha", "4-18": "Eid-ul-Azha", "4-19": "Eid-ul-Azha", "4-20": "Buddha Purnima",
  "5-16": "Ashura", "7-15": "Eid-e-Miladunnabi", "7-25": "Janmashtami",
  "9-8": "Durga Puja", "9-9": "Durga Puja",
};

export const holidaysForYear = (year) =>
  year === 2026 ? HOLIDAYS_2026 : year === 2027 ? HOLIDAYS_2027 : FIXED_HOLIDAYS;
export const getHoliday = (date) => holidaysForYear(date.getFullYear())[`${date.getMonth()}-${date.getDate()}`] || null;

export const PAY_FIELDS = [
  "gross", "basic", "house", "medical", "transport", "food", "allowance",
  "bonus", "hourlyRate", "salaryStructure",
];

export const pickPay = (settings) => Object.fromEntries(PAY_FIELDS.map((k) => [k, settings[k]]));

// Returns the settings that were in force in a "YYYY-MM" month.
export function settingsForMonth(settings, month) {
  const history = Array.isArray(settings.salaryHistory) ? settings.salaryHistory : [];
  let match = null;
  for (const record of history) {
    if (record && typeof record.from === "string" && record.from <= month && (!match || record.from >= match.from)) {
      match = record;
    }
  }
  return match ? { ...settings, ...match } : settings;
}

// Adds a new salary from `from` onwards and keeps earlier months unchanged.
export function withNewSalary(settings, pay, from) {
  let history = Array.isArray(settings.salaryHistory) ? settings.salaryHistory : [];
  if (history.length === 0) history = [{ from: "0000-00", ...pickPay(settings) }];
  history = [...history.filter((r) => r.from < from), { from, ...pay }];
  return { ...settings, ...pay, salaryHistory: history };
}

export function calculateEntry(entry, settings) {
  const date = String(entry.date || "");
  const s = settingsForMonth(settings, date.slice(0, 7));
  const result = { ot: 0, otPay: 0, tiffin: 0, night: 0, friday: 0, other: 0, holiday: null, multiplier: 1, total: 0 };

  if (entry.type && entry.type !== "work") {
    result.other = num(entry.amount);
  } else {
    const [y, m, d] = date.split("-").map(Number);
    result.holiday = getHoliday(new Date(y, m - 1, d));
    result.multiplier = result.holiday ? num(s.holidayMultiplier, 2) || 2 : 1;
    result.ot = num(entry.ot);
    result.otPay = result.ot * num(s.hourlyRate) * result.multiplier;
    result.tiffin = entry.tiffin ? num(s.tiffinRate, 30) : 0;
    result.night = entry.night ? num(s.nightRate, 50) : 0;
    result.friday = num(entry.friday);
  }
  result.total = result.otPay + result.tiffin + result.night + result.friday + result.other;
  return result;
}

// Totals for one "YYYY-MM" month, or for every entry (without salary) when month is "all".
export function calculateMonth(entries, settings, month) {
  const t = { totalHrs: 0, otEarnings: 0, tiffinAmt: 0, nightAmt: 0, tiffinCount: 0, nightCount: 0, other: 0, fixedMonthly: 0, grandTotal: 0 };
  for (const entry of entries) {
    if (!entry.date || (month !== "all" && !entry.date.startsWith(month))) continue;
    const r = calculateEntry(entry, settings);
    t.totalHrs += r.ot;
    t.otEarnings += r.otPay + r.friday;
    t.tiffinAmt += r.tiffin;
    t.nightAmt += r.night;
    t.other += r.other;
    if (r.tiffin || (entry.tiffin && (!entry.type || entry.type === "work"))) t.tiffinCount++;
    if (r.night || (entry.night && (!entry.type || entry.type === "work"))) t.nightCount++;
  }
  if (month !== "all") {
    const s = settingsForMonth(settings, month);
    t.fixedMonthly = num(s.gross) + num(s.bonus);
  }
  t.grandTotal = t.fixedMonthly + t.otEarnings + t.tiffinAmt + t.nightAmt + t.other;
  return t;
}

export const BN_MONTHS = ["বৈশাখ", "জ্যৈষ্ঠ", "আষাঢ়", "শ্রাবণ", "ভাদ্র", "আশ্বিন", "কার্তিক", "অগ্রহায়ণ", "পৌষ", "মাঘ", "ফাল্গুন", "চৈত্র"];

// Bangladesh calendar as revised in 2019: [Gregorian month, day] of the 1st of each Bangla month.
const BN_STARTS = [[3, 14], [4, 15], [5, 15], [6, 16], [7, 16], [8, 16], [9, 17], [10, 16], [11, 16], [0, 15], [1, 14], [2, 15]];

export function getBanglaDate(input) {
  const date = new Date(input.getFullYear(), input.getMonth(), input.getDate());
  let monthIndex = 0;
  let start = null;
  for (const year of [date.getFullYear() - 1, date.getFullYear()]) {
    BN_STARTS.forEach(([m, d], i) => {
      const candidate = new Date(year, m, d);
      if (candidate <= date && (!start || candidate > start)) { start = candidate; monthIndex = i; }
    });
  }
  const [nextM, nextD] = BN_STARTS[(monthIndex + 1) % 12];
  let end = new Date(start.getFullYear(), nextM, nextD);
  if (end <= start) end = new Date(start.getFullYear() + 1, nextM, nextD);
  const days = Math.round((end - start) / 86400000);
  const day = Math.round((date - start) / 86400000) + 1;
  const afterNewYear = date >= new Date(date.getFullYear(), 3, 14);
  return { day, monthIndex, year: date.getFullYear() - (afterNewYear ? 593 : 594), start, days };
}
