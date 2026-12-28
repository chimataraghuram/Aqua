/**
 * Content-script-safe mirror of Aqua's bundled festival windows. Content
 * scripts must remain classic MV3 scripts, so this intentionally contains no
 * module import or network dependency. Keep dates and window rules aligned
 * with frontend/components/winter/seasonal/festival-calendar.ts.
 */
type Festival = 'new-year' | 'christmas' | 'republic-day' | 'independence-day' | 'children-day' | 'sankranti' | 'maha-shivaratri' | 'holi' | 'ugadi' | 'rama-navami' | 'raksha-bandhan' | 'janmashtami' | 'ganesh-chaturthi' | 'navaratri' | 'dussehra' | 'diwali' | 'eid-ul-fitr' | 'buddha-purnima' | 'onam' | 'govardhan-puja' | 'bhai-dooj';
type DateTuple = readonly [number, number];

const dates: Record<Exclude<Festival, 'new-year' | 'christmas' | 'republic-day' | 'independence-day' | 'children-day'>, Record<number, DateTuple>> = {
  sankranti: { 2026: [1, 14], 2027: [1, 15], 2028: [1, 15], 2029: [1, 14], 2030: [1, 14], 2031: [1, 15] },
  'maha-shivaratri': { 2026: [2, 15], 2027: [3, 6], 2028: [2, 23], 2029: [2, 11], 2030: [3, 2], 2031: [2, 20] },
  holi: { 2026: [3, 4], 2027: [3, 23], 2028: [3, 11], 2029: [3, 1], 2030: [3, 20], 2031: [3, 9] },
  ugadi: { 2026: [3, 19], 2027: [4, 7], 2028: [3, 27], 2029: [4, 14], 2030: [4, 3], 2031: [3, 24] },
  'rama-navami': { 2026: [3, 26], 2027: [4, 15], 2028: [4, 3], 2029: [4, 22], 2030: [4, 12], 2031: [4, 1] },
  'raksha-bandhan': { 2026: [8, 28], 2027: [8, 17], 2028: [8, 5], 2029: [8, 23], 2030: [8, 13], 2031: [8, 2] },
  janmashtami: { 2026: [9, 4], 2027: [8, 25], 2028: [8, 13], 2029: [9, 1], 2030: [8, 21], 2031: [8, 9] },
  'ganesh-chaturthi': { 2026: [9, 14], 2027: [9, 4], 2028: [8, 23], 2029: [9, 11], 2030: [9, 1], 2031: [9, 20] },
  navaratri: { 2026: [10, 11], 2027: [9, 30], 2028: [9, 19], 2029: [10, 8], 2030: [9, 28], 2031: [10, 17] },
  dussehra: { 2026: [10, 20], 2027: [10, 9], 2028: [9, 27], 2029: [10, 16], 2030: [10, 6], 2031: [10, 25] },
  diwali: { 2026: [11, 8], 2027: [10, 29], 2028: [10, 17], 2029: [11, 5], 2030: [10, 26], 2031: [11, 14] },
  'eid-ul-fitr': { 2026: [3, 20], 2027: [3, 10], 2028: [2, 27], 2029: [2, 15], 2030: [2, 5], 2031: [1, 25] },
  'buddha-purnima': { 2026: [5, 1], 2027: [5, 20], 2028: [5, 8], 2029: [5, 27], 2030: [5, 17], 2031: [5, 7] },
  onam: { 2026: [8, 26], 2027: [9, 12], 2028: [9, 1], 2029: [8, 26], 2030: [9, 9], 2031: [8, 31] },
  'govardhan-puja': { 2026: [11, 10], 2027: [10, 30], 2028: [10, 18], 2029: [11, 6], 2030: [10, 27], 2031: [11, 15] },
  'bhai-dooj': { 2026: [11, 11], 2027: [10, 31], 2028: [11, 20], 2029: [11, 9], 2030: [10, 29], 2031: [11, 17] },
};

const greetings: Record<Festival, string> = {
  'new-year': '🎉 Happy New Year 🎆', christmas: '🎄 Merry Christmas 🎅', sankranti: '🪁 Happy Sankranti & Pongal 🌾',
  'republic-day': 'Happy Republic Day', 'independence-day': 'Happy Independence Day', 'children-day': "Happy Children's Day", 'eid-ul-fitr': '🌙 Eid Mubarak 🏮',
  'buddha-purnima': '🪷 Happy Buddha Purnima 🪷', onam: '🚣 Happy Onam 🌼',
  'govardhan-puja': '🏔️ Happy Govardhan Puja 🌿', 'bhai-dooj': '🪔 Happy Bhai Dooj 🪔',
  'maha-shivaratri': '🔱 Happy Maha Shivaratri 🌙', holi: '🌈 Happy Holi 🎨', ugadi: '🌿 Happy Ugadi 🥭',
  'rama-navami': '🪔 Happy Sri Rama Navami 🏹', 'raksha-bandhan': '🧵 Happy Raksha Bandhan 💝',
  janmashtami: '🦚 Happy Janmashtami 🪈', 'ganesh-chaturthi': '🐘 Happy Ganesh Chaturthi 🪔',
  navaratri: '🪔 Happy Navaratri 💃', dussehra: '🏹 Happy Dussehra 🌼', diwali: '🪔 Happy Diwali ✨',
};

const localDay = (year: number, month: number, day: number, offset = 0) => new Date(year, month - 1, day + offset);

export function contentSeasonalEvent(now: Date) {
  const year = now.getFullYear();
  const candidates: Array<{ festival: Festival; start: Date; end: Date }> = [];
  // Preserve the existing winter-season legacy window for 2026 exactly;
  // subsequent years use the recurring Christmas registry window.
  const christmasStart = localDay(year, 12, year === 2026 ? 19 : 20);
  const christmasEnd = localDay(year, 12, year === 2026 ? 31 : 27);
  if (now >= christmasStart && now < christmasEnd) candidates.push({ festival: 'christmas', start: christmasStart, end: christmasEnd });
  // The legacy 2027 Sankranti theme remains authoritative for its original
  // window and takes precedence over the recurring lunar occurrence.
  if (year === 2027 && now >= localDay(2027, 1, 12) && now < localDay(2027, 1, 18)) {
    candidates.push({ festival: 'sankranti', start: localDay(2027, 1, 12), end: localDay(2027, 1, 18) });
  }
  const newYearYear = now.getMonth() === 0 && now.getDate() < 3 ? year - 1 : year;
  const newYearStart = localDay(newYearYear, 12, 31);
  const newYearEnd = localDay(newYearYear + 1, 1, newYearYear === 2026 ? 4 : 3);
  if (now >= newYearStart && now < newYearEnd) candidates.push({ festival: 'new-year', start: newYearStart, end: newYearEnd });
  const fixed: Array<[Festival, number, number]> = [['republic-day', 1, 26], ['independence-day', 8, 15], ['children-day', 11, 14]];
  fixed.forEach(([festival, month, day]) => {
    const start = localDay(year, month, day);
    const end = localDay(year, month, day, 1);
    if (now >= start && now < end) candidates.push({ festival, start, end });
  });
  (Object.keys(dates) as Array<Exclude<Festival, 'new-year' | 'christmas' | 'republic-day' | 'independence-day' | 'children-day'>>).forEach(festival => {
    const date = dates[festival][year];
    if (!date) return;
    const [month, day] = date;
    const offsets: Record<string, [number, number]> = { sankranti: [-1, 3], holi: [-1, 2], diwali: [-2, 3], 'ganesh-chaturthi': [0, 3], dussehra: [0, 1], navaratri: [0, 9], 'eid-ul-fitr': [0, 1], 'buddha-purnima': [0, 1], onam: [0, 1], 'govardhan-puja': [0, 1], 'bhai-dooj': [0, 1] };
    const [startOffset, endOffset] = offsets[festival] || [-1, 1];
    const start = localDay(year, month, day, startOffset);
    const end = localDay(year, month, day, endOffset);
    if (now >= start && now < end) candidates.push({ festival, start, end });
  });
  const selected = candidates.sort((a, b) => b.start.getTime() - a.start.getTime())[0];
  return selected ? { festival: selected.festival, greeting: greetings[selected.festival], boundary: selected.end } : undefined;
}
