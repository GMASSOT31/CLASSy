import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarClock, CalendarRange, Copy, ExternalLink, Plus, Search, Share2, Users, X } from 'lucide-react';
import { Button, Check, Chip, Field, Flow, toast, Toggle } from '../ui';
import { actions, campaignLink, cap, fmtDay, fmtTime, fmtWhen, plural, useStore, type Campaign } from '../demo/store';
import { fromMinutes, isoWeekday, nextSchoolDay, rangesForDay, schoolDayFrom, schoolWeek, slotsForRanges, toMinutes, type TimeRange } from '../../shared/booking/slots';
import { inDays, norm, toMs } from '../lib';

export function AppointmentFlow() {
  const [mode, setMode] = useState<null | 'A' | 'B'>(null);
  const nav = useNavigate();
  if (mode === 'A') return <ModeA onBack={() => setMode(null)} />;
  if (mode === 'B') return <ModeB onBack={() => setMode(null)} />;
  return (
    <Flow title="Organiser un rendez-vous" onBack={() => nav('/')}>
      <div className="grid gap-3">
        <button onClick={() => setMode('B')} className="text-left rounded-card bg-blush p-6 transition-transform active:scale-[0.99]">
          <Users size={24} strokeWidth={1.5} className="text-primary mb-3" />
          <div className="font-serif font-semibold text-[24px] leading-[30px]">Les familles choisissent</div>
          <p className="mt-1 text-ink/80">Vous ouvrez des créneaux, chaque famille réserve le sien.</p>
        </button>
        <button onClick={() => setMode('A')} className="text-left rounded-card bg-surface border border-line p-6 transition-colors hover:border-line-strong">
          <CalendarClock size={24} strokeWidth={1.5} className="text-primary mb-3" />
          <div className="font-serif font-semibold text-[24px] leading-[30px]">Je fixe le rendez-vous</div>
          <p className="mt-1 text-soft">Pour une famille, à la date de votre choix.</p>
        </button>
      </div>
    </Flow>
  );
}

function ModeA({ onBack }: { onBack: () => void }) {
  const st = useStore();
  const nav = useNavigate();
  const [q, setQ] = useState('');
  const [sid, setSid] = useState<string | null>(null);
  const [date, setDate] = useState(inDays(8));
  const [time, setTime] = useState('16:45');
  const [rem, setRem] = useState({ confirm: true, j7: true, j1: true });
  const [done, setDone] = useState<number | null>(null);
  const student = st.students.find((s) => s.id === sid);
  const start = toMs(date, time);
  const days = (start - Date.now()) / 86400000;
  const list = st.students.filter((s) => norm(`${s.first} ${s.last} ${s.classe}`).includes(norm(q))).slice(0, q ? 20 : 6);

  if (done && student) {
    return (
      <div className="min-h-full grid place-items-center px-5 py-10">
        <div className="w-full max-w-[440px] text-center anim-rise">
          <div className="grid place-items-center mb-6"><Check /></div>
          <h1 className="font-serif font-medium text-[32px] leading-[38px]">Rendez-vous fixé</h1>
          <p className="mt-2 text-soft">Famille de {student.first} {student.last}</p>
          <p className="font-serif text-[26px] leading-8 mt-4">{cap(fmtDay(done))}<br />à {fmtTime(done)}</p>
          <p className="mt-4 text-soft">Les rappels partiront tout seuls.</p>
          <Button full className="mt-8" onClick={() => nav('/agenda')}>Voir l’agenda</Button>
          <Button full variant="quiet" className="mt-2" onClick={() => nav('/')}>Retour à l’accueil</Button>
        </div>
      </div>
    );
  }

  return (
    <Flow title="Fixer un rendez-vous" onBack={onBack}
      footer={<Button full disabled={!student || start <= Date.now()} onClick={() => { actions.addAppointment({ studentId: student!.id, family: `${student!.first} ${student!.last}`, start, duration: 15, title: 'Rendez-vous individuel', origin: 'teacher' }, rem); setDone(start); }}>
        {student ? 'Confirmer le rendez-vous' : 'Choisissez une famille'}</Button>}>
      {!student ? (<>
        <label className="relative block mb-2">
          <span className="sr-only">Rechercher une famille</span>
          <Search size={20} strokeWidth={1.5} className="absolute left-4 top-4 text-soft" />
          <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher une famille" className="w-full h-[52px] pl-12 pr-4 rounded-field bg-surface border border-line-strong focus:border-primary placeholder:text-soft/70" />
        </label>
        {list.map((s) => (
          <button key={s.id} onClick={() => setSid(s.id)} className="w-full text-left min-h-14 py-2 border-b border-line hover:bg-surface">
            <span className="font-medium">{s.first} {s.last}</span> <span className="text-soft text-[14px]">· {s.classe}</span>
          </button>
        ))}
      </>) : (<div className="anim-rise">
        <div className="flex items-center justify-between rounded-card bg-sage px-5 py-4 mb-5">
          <div><div className="font-medium">{student.first} {student.last}</div><div className="text-[14px] text-ink/75">{student.classe}</div></div>
          <button onClick={() => setSid(null)} aria-label="Changer de famille" className="size-11 grid place-items-center rounded-full hover:bg-surface/60"><X size={20} strokeWidth={1.5} /></button>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Date" type="date" value={date} min={inDays(0)} onChange={(e) => setDate(e.target.value)} />
          <Field label="Heure" type="time" value={time} onChange={(e) => setTime(e.target.value)} />
        </div>
        <h2 className="font-medium mt-7 mb-1">Rappels par SMS</h2>
        <div className="rounded-card bg-surface border border-line px-5">
          <Toggle label="Confirmation" sub="Tout de suite" checked={rem.confirm} onChange={(v) => setRem({ ...rem, confirm: v })} />
          {days > 7 && <Toggle label="Rappel" sub="7 jours avant" checked={rem.j7} onChange={(v) => setRem({ ...rem, j7: v })} />}
          {days > 1.5 && <Toggle label="Rappel" sub="La veille à 18h" checked={rem.j1} onChange={(v) => setRem({ ...rem, j1: v })} />}
        </div>
      </div>)}
    </Flow>
  );
}

const DURATIONS = [10, 15, 20, 30];
const DEFAULT_RANGES: TimeRange[] = [{ from: '12:00', to: '12:30' }, { from: '16:30', to: '18:30' }];
type Day = { id: string; date: string; ranges: TimeRange[]; trimmed?: boolean };
const newId = () => Math.random().toString(36).slice(2, 9);
function makeDay(date: string, ranges: TimeRange[]): Day {
  const kept = rangesForDay(date, ranges);
  return { id: newId(), date, ranges: kept.length ? kept : [{ from: '09:00', to: '11:00' }], trimmed: kept.length < ranges.length };
}
const dayLabel = (date: string) => cap(fmtDay(toMs(date, '12:00')));

function ModeB({ onBack }: { onBack: () => void }) {
  const [title, setTitle] = useState('Rencontres parents-enseignant');
  const [dur, setDur] = useState(15);
  const [more, setMore] = useState(false);
  const [location, setLocation] = useState('');
  const [days, setDays] = useState<Day[]>(() => [makeDay(schoolDayFrom(inDays(10)), DEFAULT_RANGES)]);
  const [removed, setRemoved] = useState<number[]>([]);
  const [camp, setCamp] = useState<Campaign | null>(null);

  const perDay = useMemo(() => days.map((d) => slotsForRanges(d.ranges, dur).map((m) => toMs(d.date, fromMinutes(m)))), [days, dur]);
  const slots = [...new Set(perDay.flat())].filter((t) => !removed.includes(t)).sort((a, b) => a - b);
  const week = schoolWeek(days[0].date).filter((d) => !days.some((x) => x.date === d));

  const updateDay = (id: string, patch: Partial<Day>) => setDays((ds) => ds.map((d) => (d.id === id ? { ...d, ...patch } : d)));
  const updateRange = (day: Day, i: number, patch: Partial<TimeRange>) => updateDay(day.id, { ranges: day.ranges.map((r, j) => (j === i ? { ...r, ...patch } : r)), trimmed: false });
  function addDay() {
    const last = [...days].sort((a, b) => a.date.localeCompare(b.date)).at(-1)!;
    let date = nextSchoolDay(last.date);
    while (days.some((d) => d.date === date)) date = nextSchoolDay(date);
    const source = isoWeekday(last.date) === 3 ? (days.find((d) => isoWeekday(d.date) !== 3)?.ranges ?? DEFAULT_RANGES) : last.ranges;
    setDays([...days, makeDay(date, source)]);
  }
  function fillWeek() {
    const source = days.find((d) => isoWeekday(d.date) !== 3)?.ranges ?? DEFAULT_RANGES;
    setDays([...days, ...week.map((d) => makeDay(d, source))].sort((a, b) => a.date.localeCompare(b.date)));
  }

  if (camp) return <Share camp={camp} />;
  return (
    <Flow title="Ouvrir des créneaux" onBack={onBack}
      footer={<Button full disabled={!title.trim() || slots.length === 0} onClick={() => setCamp(actions.addCampaign({ title: title.trim(), location, duration: dur, slots }))}>
        Ouvrir {plural(slots.length, 'créneau', 'créneaux')} à la réservation</Button>}>
      <div className="space-y-4">
        <Field label="Intitulé" value={title} onChange={(e) => setTitle(e.target.value)} />
        <div>
          <span className="block text-[14px] font-medium mb-1.5">Durée d’un rendez-vous</span>
          <div className="flex gap-2">{DURATIONS.map((d) => <Chip key={d} selected={dur === d} onClick={() => { setDur(d); setRemoved([]); }}>{d} min</Chip>)}</div>
        </div>
        {more ? <Field label="Lieu" placeholder="Salle de classe, bureau…" value={location} onChange={(e) => setLocation(e.target.value)} className="anim-rise" />
          : <button onClick={() => setMore(true)} className="text-primary font-medium min-h-11">Plus d’options</button>}
      </div>

      <div className="mt-6 space-y-3">
        {days.map((day, di) => {
          const daySlots = perDay[di];
          const open = daySlots.filter((t) => !removed.includes(t)).length;
          return (
            <section key={day.id} className="rounded-card bg-surface border border-line p-4 anim-rise">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="font-medium">{dayLabel(day.date)}</h3>
                  <p className="text-[14px] text-soft">{open ? plural(open, 'créneau', 'créneaux') : 'Aucun créneau : vérifiez les horaires'}</p>
                </div>
                {days.length > 1 && <button onClick={() => setDays(days.filter((d) => d.id !== day.id))} aria-label={`Retirer ${dayLabel(day.date)}`} className="size-11 shrink-0 -mr-2 grid place-items-center rounded-full text-soft hover:bg-bg"><X size={20} strokeWidth={1.5} /></button>}
              </div>
              <label className="block mt-3">
                <span className="sr-only">Date</span>
                <input type="date" value={day.date} min={inDays(0)} onChange={(e) => e.target.value && updateDay(day.id, { date: e.target.value, trimmed: false })}
                  className="w-full h-11 px-3 rounded-field bg-surface border border-line-strong focus:border-primary" />
              </label>
              {day.trimmed && <p className="mt-2 text-[14px] text-soft">Mercredi : pas d’après-midi, seules les plages du matin sont gardées.</p>}
              <div className="mt-3 space-y-2">
                {day.ranges.map((r, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <label className="flex-1"><span className="sr-only">De</span>
                      <input type="time" value={r.from} onChange={(e) => updateRange(day, i, { from: e.target.value })} className="w-full h-11 px-3 rounded-field bg-surface border border-line-strong focus:border-primary tnum" /></label>
                    <span className="text-soft" aria-hidden="true">à</span>
                    <label className="flex-1"><span className="sr-only">À</span>
                      <input type="time" value={r.to} onChange={(e) => updateRange(day, i, { to: e.target.value })} className="w-full h-11 px-3 rounded-field bg-surface border border-line-strong focus:border-primary tnum" /></label>
                    {day.ranges.length > 1
                      ? <button onClick={() => updateDay(day.id, { ranges: day.ranges.filter((_, j) => j !== i) })} aria-label="Retirer cette plage" className="size-11 shrink-0 grid place-items-center rounded-full text-soft hover:bg-bg"><X size={18} strokeWidth={1.5} /></button>
                      : <span className="size-11 shrink-0" />}
                  </div>
                ))}
              </div>
              <button onClick={() => { const l = day.ranges.at(-1)!; updateDay(day.id, { ranges: [...day.ranges, { from: l.to, to: fromMinutes(Math.min(toMinutes(l.to) + 60, 23 * 60)) }] }); }}
                className="mt-1 inline-flex items-center gap-1.5 min-h-11 text-primary font-medium"><Plus size={18} strokeWidth={1.75} />Ajouter une plage</button>
              {daySlots.length > 0 && (
                <div className="grid grid-cols-4 gap-2 mt-2">
                  {daySlots.map((t) => {
                    const off = removed.includes(t);
                    return (
                      <button key={t} onClick={() => setRemoved((x) => (off ? x.filter((y) => y !== t) : [...x, t]))} aria-pressed={!off}
                        className={`h-11 rounded-field border tnum text-[15px] font-medium transition-colors ${off ? 'border-line text-soft/60 line-through bg-transparent' : 'border-primary/40 bg-sage text-ink'}`}>
                        {fmtTime(t).replace(':', 'h')}
                      </button>
                    );
                  })}
                </div>
              )}
            </section>
          );
        })}
      </div>
      {slots.length > 0 && <p className="text-[14px] text-soft mt-3">Touchez un créneau pour le retirer.</p>}
      <div className="grid gap-2 mt-4">
        {days.length === 1 && week.length > 0 && (
          <Button full variant="secondary" onClick={fillWeek}><CalendarRange size={20} strokeWidth={1.5} />Mêmes horaires toute la semaine</Button>
        )}
        <Button full variant={days.length === 1 && week.length > 0 ? 'quiet' : 'secondary'} onClick={addDay}><Plus size={20} strokeWidth={1.5} />Ajouter un jour</Button>
      </div>
    </Flow>
  );
}

function Share({ camp }: { camp: Campaign }) {
  const nav = useNavigate();
  const link = campaignLink(camp);
  const text = `Bonjour, réservez votre créneau pour « ${camp.title} » : ${link}`;
  const dayCount = new Set(camp.slots.map((t) => new Date(t).toDateString())).size;
  const first = camp.slots[0], last = camp.slots[camp.slots.length - 1];
  const summary = dayCount > 1
    ? `${plural(camp.slots.length, 'créneau', 'créneaux')} sur ${dayCount} jours, du ${fmtDay(first)} au ${fmtDay(last)}`
    : `${plural(camp.slots.length, 'créneau', 'créneaux')} · ${cap(fmtWhen(first).split(' à ')[0])}`;
  async function copy() {
    try { await navigator.clipboard.writeText(link); toast('Lien copié'); } catch { toast('Copie impossible sur cet appareil'); }
  }
  return (
    <div className="min-h-full grid place-items-center px-5 py-10">
      <div className="w-full max-w-[440px] text-center anim-rise">
        <div className="grid place-items-center mb-6"><Check /></div>
        <h1 className="font-serif font-medium text-[32px] leading-[38px]">Les réservations sont ouvertes</h1>
        <p className="text-soft mt-2 mb-7">{summary}.<br />Transmettez ce lien aux familles.</p>
        <div className="grid gap-2.5">
          {typeof navigator.share === 'function' && <Button full onClick={() => navigator.share({ text }).catch(() => {})}><Share2 size={20} strokeWidth={1.5} />Partager le lien</Button>}
          <Button full variant={typeof navigator.share === 'function' ? 'secondary' : 'primary'} onClick={copy}><Copy size={20} strokeWidth={1.5} />Copier le lien</Button>
          <a href={link} target="_blank" rel="noreferrer" className="inline-flex items-center justify-center gap-2 min-h-[52px] rounded-field border border-line-strong bg-surface font-medium hover:bg-bg">
            <ExternalLink size={20} strokeWidth={1.5} />Voir ce que voient les familles
          </a>
          <Button full variant="quiet" onClick={() => nav('/agenda')}>Terminer</Button>
        </div>
      </div>
    </div>
  );
}
