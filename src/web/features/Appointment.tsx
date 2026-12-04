import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarClock, Copy, ExternalLink, Search, Share2, Users, X } from 'lucide-react';
import { Button, Check, Chip, Field, Flow, toast, Toggle } from '../ui';
import { actions, campaignLink, cap, fmtDay, fmtTime, fmtWhen, plural, useStore, type Campaign } from '../demo/store';
import { fromMinutes, generateSlots } from '../../shared/booking/slots';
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

function ModeB({ onBack }: { onBack: () => void }) {
  const [title, setTitle] = useState('Rencontres parents-enseignant');
  const [date, setDate] = useState(inDays(10));
  const [from, setFrom] = useState('16:30');
  const [to, setTo] = useState('18:30');
  const [dur, setDur] = useState(15);
  const [more, setMore] = useState(false);
  const [location, setLocation] = useState('');
  const [removed, setRemoved] = useState<number[]>([]);
  const [camp, setCamp] = useState<Campaign | null>(null);
  const all = useMemo(() => generateSlots(from, to, dur), [from, to, dur]);
  const slots = all.filter((m) => !removed.includes(m));

  if (camp) return <Share camp={camp} />;
  return (
    <Flow title="Ouvrir des créneaux" onBack={onBack}
      footer={<Button full disabled={!title.trim() || slots.length === 0} onClick={() => setCamp(actions.addCampaign({ title: title.trim(), location, duration: dur, slots: slots.map((m) => toMs(date, fromMinutes(m))) }))}>
        Ouvrir {plural(slots.length, 'créneau', 'créneaux')} à la réservation</Button>}>
      <div className="space-y-4">
        <Field label="Intitulé" value={title} onChange={(e) => setTitle(e.target.value)} />
        <Field label="Date" type="date" value={date} min={inDays(0)} onChange={(e) => setDate(e.target.value)} />
        <div className="grid grid-cols-2 gap-3">
          <Field label="De" type="time" value={from} onChange={(e) => { setFrom(e.target.value); setRemoved([]); }} />
          <Field label="À" type="time" value={to} onChange={(e) => { setTo(e.target.value); setRemoved([]); }} />
        </div>
        <div>
          <span className="block text-[14px] font-medium mb-1.5">Durée d’un rendez-vous</span>
          <div className="flex gap-2">{DURATIONS.map((d) => <Chip key={d} selected={dur === d} onClick={() => { setDur(d); setRemoved([]); }}>{d} min</Chip>)}</div>
        </div>
        {more ? <Field label="Lieu" placeholder="Salle de classe, bureau…" value={location} onChange={(e) => setLocation(e.target.value)} className="anim-rise" />
          : <button onClick={() => setMore(true)} className="text-primary font-medium min-h-11">Plus d’options</button>}
      </div>
      <div className="mt-6">
        <p className="font-medium mb-1">{cap(fmtDay(toMs(date, '12:00')))}</p>
        <p className="text-[14px] text-soft mb-3">{slots.length ? 'Touchez un créneau pour le retirer.' : 'Aucun créneau sur cette plage. Élargissez les horaires.'}</p>
        <div className="grid grid-cols-4 gap-2">
          {all.map((m) => {
            const off = removed.includes(m);
            return (
              <button key={m} onClick={() => setRemoved((r) => (off ? r.filter((x) => x !== m) : [...r, m]))} aria-pressed={!off}
                className={`h-12 rounded-field border tnum text-[15px] font-medium transition-colors ${off ? 'border-line text-soft/60 line-through bg-transparent' : 'border-primary/40 bg-sage text-ink'}`}>
                {fromMinutes(m).replace(':', 'h')}
              </button>
            );
          })}
        </div>
      </div>
    </Flow>
  );
}

function Share({ camp }: { camp: Campaign }) {
  const nav = useNavigate();
  const link = campaignLink(camp);
  const text = `Bonjour, réservez votre créneau pour « ${camp.title} » : ${link}`;
  async function copy() {
    try { await navigator.clipboard.writeText(link); toast('Lien copié'); } catch { toast('Copie impossible sur cet appareil'); }
  }
  return (
    <div className="min-h-full grid place-items-center px-5 py-10">
      <div className="w-full max-w-[440px] text-center anim-rise">
        <div className="grid place-items-center mb-6"><Check /></div>
        <h1 className="font-serif font-medium text-[32px] leading-[38px]">Les réservations sont ouvertes</h1>
        <p className="text-soft mt-2 mb-7">{plural(camp.slots.length, 'créneau', 'créneaux')} · {cap(fmtWhen(camp.slots[0]).split(' à ')[0])}.<br />Transmettez ce lien aux familles.</p>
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
