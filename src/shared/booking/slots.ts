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
