// Génération des créneaux d'une campagne de réservation. Pur.
/** Heures au format "HH:mm". Renvoie les minutes de début de chaque créneau depuis minuit. */
export function generateSlots(start: string, end: string, durationMin: number, gapMin = 0): number[] {
  const s = toMinutes(start);
  const e = toMinutes(end);
  const out: number[] = [];
  if (!(durationMin > 0) || e <= s) return out;
  for (let t = s; t + durationMin <= e; t += durationMin + gapMin) out.push(t);
  return out;
}
export function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + (m || 0);
}
export function fromMinutes(min: number): string {
  return `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;
}

// ——— Plusieurs plages et plusieurs jours ———
export type TimeRange = { from: string; to: string };

/** Créneaux (minutes depuis minuit) de toutes les plages d'une journée, triés, sans doublon. */
export function slotsForRanges(ranges: TimeRange[], durationMin: number, gapMin = 0): number[] {
  const all = new Set<number>();
  for (const r of ranges) for (const m of generateSlots(r.from, r.to, durationMin, gapMin)) all.add(m);
  return [...all].sort((a, b) => a - b);
}

// Dates au format "AAAA-MM-JJ", calculées en UTC pour ne dépendre d'aucun fuseau.
const parse = (date: string) => new Date(`${date}T00:00:00Z`);
const iso = (d: Date) => d.toISOString().slice(0, 10);
/** 1 = lundi … 7 = dimanche. */
export function isoWeekday(date: string): number {
  const d = parse(date).getUTCDay();
  return d === 0 ? 7 : d;
}
export function addDays(date: string, n: number): string {
  const d = parse(date);
  d.setUTCDate(d.getUTCDate() + n);
  return iso(d);
}
/** Premier jour d'école (lundi à vendredi) à partir de `date` incluse. */
export function schoolDayFrom(date: string): string {
  let d = date;
  while (isoWeekday(d) > 5) d = addDays(d, 1);
  return d;
}
/** Jour d'école suivant `date`. */
export function nextSchoolDay(date: string): string {
  return schoolDayFrom(addDays(date, 1));
}
/** Du lundi au vendredi de la semaine de `date`. */
export function schoolWeek(date: string): string[] {
  const monday = addDays(date, 1 - isoWeekday(date));
  return [0, 1, 2, 3, 4].map((i) => addDays(monday, i));
}
/** Le mercredi n'a pas d'après-midi : on ne garde que les plages finies à 13h. */
export function rangesForDay(date: string, ranges: TimeRange[]): TimeRange[] {
  return isoWeekday(date) === 3 ? ranges.filter((r) => toMinutes(r.to) <= 13 * 60) : ranges;
}
