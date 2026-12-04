export const pad = (n: number) => String(n).padStart(2, '0');
export function dateInput(ms: number): string { const d = new Date(ms); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; }
export function toMs(date: string, time: string): number { return new Date(`${date}T${time || '00:00'}:00`).getTime(); }
export function inDays(n: number): string { const d = new Date(); d.setDate(d.getDate() + n); return dateInput(d.getTime()); }
export const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
