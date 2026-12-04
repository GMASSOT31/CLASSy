// Faux serveur de la démo : tout vit dans le navigateur (localStorage), données fictives uniquement.
import { useSyncExternalStore } from 'react';
import { smsInfo } from '../../shared/sms/segments';

export type Student = { id: string; first: string; last: string; classe: string; phone: string };
export type Message = {
  id: string;
  body: string;
  to: string[]; // ids d'élèves
  createdAt: number;
  runAt: number;
  status: 'scheduled' | 'simulated' | 'canceled';
  credits: number;
  apptId?: string;
  label?: string;
};
export type Appointment = {
  id: string;
  studentId?: string;
  family: string;
  start: number;
  duration: number;
  title: string;
  campaignId?: string;
  status: 'confirmed' | 'canceled';
  origin: 'teacher' | 'parent';
};
export type Campaign = {
  id: string;
  title: string;
  location: string;
  duration: number;
  slots: number[]; // instants de début (ms)
  createdAt: number;
};
export type State = {
  user: { name: string } | null;
  school: string;
  students: Student[];
  messages: Message[];
  appts: Appointment[];
  campaigns: Campaign[];
  credits: number;
  feedback: string[];
  draft: string;
};

const KEY = 'classy-demo-v2';
const uid = () => Math.random().toString(36).slice(2, 10);
const DAY = 86400000;

function at(daysFromNow: number, h: number, m = 0): number {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  d.setHours(h, m, 0, 0);
  return d.getTime();
}

function seed(): State {
  const raw: [string, string, string][] = [
    ['Léa', 'Martin', 'CP'], ['Jules', 'Bernard', 'CP'], ['Chloé', 'Dubois', 'CP'], ['Hugo', 'Thomas', 'CP'],
    ['Emma', 'Robert', 'CP'], ['Louis', 'Richard', 'CP'], ['Alice', 'Petit', 'CE1'], ['Gabriel', 'Durand', 'CE1'],
    ['Jade', 'Leroy', 'CE1'], ['Arthur', 'Moreau', 'CE1'], ['Rose', 'Simon', 'CE1'], ['Nathan', 'Laurent', 'CE1'],
    ['Lina', 'Lefebvre', 'CM2'], ['Paul', 'Michel', 'CM2'], ['Zoé', 'Garcia', 'CM2'], ['Adam', 'David', 'CM2'],
  ];
  // Numéros fictifs (plage réservée aux œuvres de fiction).
  const students = raw.map(([first, last, classe], i) => ({ id: 's' + i, first, last, classe, phone: '+336399800' + String(10 + i) }));
  const m1 = 'Bonjour, la sortie au musée a lieu jeudi. Merci de prévoir un pique-nique et une gourde.';
  const m2 = 'Rappel : réunion de rentrée mardi à 18h dans la classe.';
  const cp = students.filter((s) => s.classe === 'CP').map((s) => s.id);
  return {
    user: null,
    school: 'École élémentaire Buffon',
    students,
    messages: [
      { id: uid(), body: m1, to: cp, createdAt: Date.now() - 3 * DAY, runAt: at(2, 17), status: 'scheduled', credits: cp.length },
      { id: uid(), body: m2, to: students.map((s) => s.id), createdAt: Date.now() - 9 * DAY, runAt: Date.now() - 9 * DAY, status: 'simulated', credits: students.length },
    ],
    appts: [
      { id: uid(), studentId: 's6', family: 'Alice Petit', start: at(1, 16, 45), duration: 15, title: 'Rendez-vous individuel', status: 'confirmed', origin: 'teacher' },
    ],
    campaigns: [],
    credits: 100,
    feedback: [],
    draft: '',
  };
}

let state: State = load();
const listeners = new Set<() => void>();

function load(): State {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as State;
  } catch { /* stockage indisponible : la démo fonctionne en mémoire */ }
  return seed();
}
function set(next: State) {
  state = next;
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* ignoré */ }
  listeners.forEach((l) => l());
}
export function useStore(): State {
  return useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, () => state);
}
export const getState = () => state;
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => { if (e.key === KEY) { state = load(); listeners.forEach((l) => l()); } });
}

// ——— Texte ———
/** Nom affiché aux familles (démo : la directrice de l'école pilote). */
export function teacherLabel(st: State = state): string {
  const n = st.user?.name ?? '';
  return /^[ée]milie$/i.test(n) ? 'Mme Forner' : n;
}
export const VARIABLES = ["Prénom de l'enfant", "Nom de l'école", "Nom de l'enseignant"] as const;
export function render(body: string, s: Student | undefined, st: State = state): string {
  return body
    .replaceAll("[Prénom de l'enfant]", s?.first ?? 'Léa')
    .replaceAll("[Nom de l'école]", st.school)
    .replaceAll("[Nom de l'enseignant]", teacherLabel(st));
}
export function costFor(body: string, ids: string[], st: State = state): number {
  const seen = new Set<string>();
  let total = 0;
  for (const id of ids) {
    const s = st.students.find((x) => x.id === id);
    if (!s || seen.has(s.phone)) continue; // un seul SMS par numéro
    seen.add(s.phone);
    total += Math.max(1, smsInfo(render(body, s, st)).segments);
  }
  return total;
}
export function uniqueRecipients(ids: string[], st: State = state): number {
  return new Set(ids.map((id) => st.students.find((x) => x.id === id)?.phone).filter(Boolean)).size;
}

// ——— Actions ———
export const actions = {
  login(name: string) { set({ ...state, user: { name } }); },
  logout() { set({ ...state, user: null }); },
  reset() { const user = state.user; set({ ...seed(), user }); },
  setDraft(draft: string) { set({ ...state, draft }); },
  addStudent(s: Omit<Student, 'id'>): Student {
    const st = { ...s, id: uid() };
    set({ ...state, students: [st, ...state.students] });
    return st;
  },
  removeStudent(id: string) { set({ ...state, students: state.students.filter((s) => s.id !== id) }); },
  /** Renvoie false si le solde est insuffisant. */
  sendMessage(body: string, to: string[], runAt: number | null, extra: Partial<Message> = {}): Message | null {
    const credits = costFor(body, to);
    if (credits > state.credits) return null;
    const now = Date.now();
    const msg: Message = { id: uid(), body, to, createdAt: now, runAt: runAt ?? now, status: runAt && runAt > now ? 'scheduled' : 'simulated', credits, ...extra };
    set({ ...state, messages: [msg, ...state.messages], credits: state.credits - credits, draft: '' });
    return msg;
  },
  cancelMessage(id: string) {
    const m = state.messages.find((x) => x.id === id);
    if (!m || m.status !== 'scheduled') return;
    set({ ...state, credits: state.credits + m.credits, messages: state.messages.map((x) => (x.id === id ? { ...x, status: 'canceled' } : x)) });
  },
  /** Passe en « Simulé » les messages dont l'heure est arrivée. */
  tick() {
    const now = Date.now();
    if (state.messages.some((m) => m.status === 'scheduled' && m.runAt <= now))
      set({ ...state, messages: state.messages.map((m) => (m.status === 'scheduled' && m.runAt <= now ? { ...m, status: 'simulated' } : m)) });
  },
  addAppointment(a: Omit<Appointment, 'id' | 'status'>, reminders: { confirm: boolean; j7: boolean; j1: boolean }): Appointment {
    const appt: Appointment = { ...a, id: uid(), status: 'confirmed' };
    set({ ...state, appts: [...state.appts, appt] });
    if (a.studentId) {
      const when = new Date(a.start);
      const day = when.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
      const hour = when.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }).replace(':', 'h');
      const txt = (intro: string) => `${intro} : rendez-vous pour [Prénom de l'enfant] ${day} à ${hour}. [Nom de l'école]`;
      const remind = (days: number) => { const d = new Date(a.start); d.setDate(d.getDate() - days); d.setHours(18, 0, 0, 0); return d.getTime(); };
      const now = Date.now();
      if (reminders.confirm) actions.sendMessage(txt('Confirmation'), [a.studentId], null, { apptId: appt.id, label: 'Confirmation' });
      if (reminders.j7 && remind(7) > now) actions.sendMessage(txt('Rappel'), [a.studentId], remind(7), { apptId: appt.id, label: 'Rappel 7 jours avant' });
      if (reminders.j1 && remind(1) > now + 12 * 3600000) actions.sendMessage(txt('Rappel'), [a.studentId], remind(1), { apptId: appt.id, label: 'Rappel la veille' });
    }
    return appt;
  },
  cancelAppointment(id: string) {
    state.messages.filter((m) => m.apptId === id && m.status === 'scheduled').forEach((m) => actions.cancelMessage(m.id));
    set({ ...state, appts: state.appts.map((a) => (a.id === id ? { ...a, status: 'canceled' } : a)) });
  },
  addCampaign(c: Omit<Campaign, 'id' | 'createdAt'>): Campaign {
    const camp = { ...c, id: uid(), createdAt: Date.now() };
    set({ ...state, campaigns: [camp, ...state.campaigns] });
    return camp;
  },
  /** Réservation par un parent. Renvoie null si le créneau est déjà pris. */
  book(campaignId: string, start: number, family: string, title: string, duration: number): Appointment | null {
    state = load(); // relit l'état le plus récent (autre onglet)
    if (state.appts.some((a) => a.campaignId === campaignId && a.start === start && a.status === 'confirmed')) return null;
    const appt: Appointment = { id: uid(), family, start, duration, title, campaignId, status: 'confirmed', origin: 'parent' };
    set({ ...state, appts: [...state.appts, appt] });
    return appt;
  },
  addFeedback(text: string) { set({ ...state, feedback: [...state.feedback, text] }); },
};

// ——— Lien de réservation (autoporté : fonctionne sur n'importe quel appareil pendant la démo) ———
export type SharedCampaign = { i: string; t: string; s: string; e: string; d: number; l: string; sl: number[] };
export function campaignLink(c: Campaign, st: State = state): string {
  const payload: SharedCampaign = { i: c.id, t: c.title, s: st.school, e: teacherLabel(st), d: c.duration, l: c.location, sl: c.slots.map((x) => x / 60000) };
  const b64 = btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(payload)))).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
  return `${location.origin}/r#${b64}`;
}
export function readCampaignLink(hash: string): SharedCampaign | null {
  try {
    const b64 = hash.replace(/^#/, '').replaceAll('-', '+').replaceAll('_', '/');
    const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes)) as SharedCampaign;
  } catch { return null; }
}

// ——— Formats ———
export const fmtDay = (ms: number) => new Date(ms).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
export const fmtTime = (ms: number) => new Date(ms).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export function fmtWhen(ms: number): string {
  const d = new Date(ms); const t = new Date(); t.setHours(0, 0, 0, 0);
  const diff = Math.round((new Date(d).setHours(0, 0, 0, 0) - t.getTime()) / DAY);
  const day = diff === 0 ? "Aujourd'hui" : diff === 1 ? 'Demain' : diff === -1 ? 'Hier' : cap(fmtDay(ms));
  return `${day} à ${fmtTime(ms)}`;
}
export const plural = (n: number, one: string, many: string) => `${n} ${n > 1 ? many : one}`;
