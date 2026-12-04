import { useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';
import { Button, Check, Chip, Field, Flow, PhonePreview } from '../ui';
import { actions, costFor, fmtWhen, plural, render, uniqueRecipients, useStore, VARIABLES } from '../demo/store';
import { normalizeTypography, simplifyAccents, smsInfo } from '../../shared/sms/segments';
import { inDays, norm, toMs } from '../lib';

const TEMPLATES: [string, string][] = [
  ['Information', "Bonjour, une information de [Nom de l'école] : "],
  ['Sortie scolaire', "Bonjour, la classe de [Prénom de l'enfant] part en sortie jeudi. Merci de prévoir un pique-nique et une gourde."],
  ['Document à rapporter', "Bonjour, merci de rapporter le document signé de [Prénom de l'enfant] avant vendredi."],
  ['Réunion', 'Bonjour, la réunion de classe a lieu mardi à 18h. Nous comptons sur votre présence.'],
];
const OFFSETS: [string, number][] = [['Une semaine avant', 7], ['Trois jours avant', 3], ['La veille', 1], ['Le jour même', 0]];

export function SendMessage() {
  const st = useStore();
  const nav = useNavigate();
  const preset = (useLocation().state ?? {}) as { body?: string; to?: string[] };
  const [step, setStep] = useState(1);
  const [sel, setSel] = useState<string[]>(preset.to ?? []);
  const [q, setQ] = useState('');
  const [body, setBodyRaw] = useState(preset.body ?? st.draft);
  const [when, setWhen] = useState<'now' | 'later' | 'event'>('now');
  const [date, setDate] = useState(inDays(1));
  const [time, setTime] = useState('17:00');
  const [eventDate, setEventDate] = useState(inDays(10));
  const [offsets, setOffsets] = useState<number[]>([1]);
  const [done, setDone] = useState<null | { count: number; scheduled: number | null; sample: string; phone?: string }>(null);
  const [error, setError] = useState('');
  const area = useRef<HTMLTextAreaElement>(null);

  const setBody = (v: string) => { const n = normalizeTypography(v); setBodyRaw(n); actions.setDraft(n); };
  const classes = useMemo(() => [...new Set(st.students.map((s) => s.classe))], [st.students]);
  const list = st.students.filter((s) => norm(`${s.first} ${s.last} ${s.classe}`).includes(norm(q)));
  const count = uniqueRecipients(sel);
  const first = st.students.find((s) => s.id === sel[0]);
  const sample = render(body, first);
  const info = smsInfo(sample);
  const cost = costFor(body, sel);

  const runs: number[] = when === 'now' ? [0] : when === 'later' ? [toMs(date, time)]
    : offsets.map((o) => { const d = new Date(toMs(eventDate, o === 0 ? '08:00' : '18:00')); d.setDate(d.getDate() - o); return d.getTime(); }).filter((t) => t > Date.now());
  const total = cost * Math.max(1, runs.length);

  const toggle = (id: string) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  const toggleGroup = (ids: string[]) => setSel((s) => (ids.every((i) => s.includes(i)) ? s.filter((x) => !ids.includes(x)) : [...new Set([...s, ...ids])]));
  function insert(v: string) {
    const el = area.current; const token = `[${v}]`;
    const pos = el?.selectionStart ?? body.length;
    setBody(body.slice(0, pos) + token + body.slice(el?.selectionEnd ?? pos));
    requestAnimationFrame(() => { el?.focus(); el?.setSelectionRange(pos + token.length, pos + token.length); });
  }
  function send() {
    if (when !== 'now' && runs.length === 0) return setError('Cette date est déjà passée. Choisissez un moment à venir.');
    if (when === 'later' && runs[0] <= Date.now()) return setError('Cette heure est déjà passée. Choisissez un moment à venir.');
    if (total > st.credits) return setError(`Il vous manque ${plural(total - st.credits, 'crédit', 'crédits')} pour cet envoi.`);
    runs.forEach((r) => actions.sendMessage(body, sel, r || null));
    setDone({ count, scheduled: when === 'now' ? null : Math.min(...runs), sample, phone: count === 1 ? first?.phone : undefined });
  }

  if (done) {
    return (
      <div className="min-h-full grid place-items-center px-5 py-10">
        <div className="w-full max-w-[440px] text-center anim-rise">
          <div className="grid place-items-center mb-6"><Check /></div>
          <h1 className="font-serif font-medium text-[32px] leading-[38px]">{done.scheduled ? 'Message programmé' : 'Message envoyé'}</h1>
          <p className="text-soft mt-2 mb-7">
            {done.scheduled ? `${plural(done.count, 'famille le recevra', 'familles le recevront')} ${fmtWhen(done.scheduled).toLowerCase()}.` : `${plural(done.count, 'famille', 'familles')} · voici ce qu’elles reçoivent.`}
          </p>
          <div className="text-left"><PhonePreview text={done.sample} caption={done.scheduled ? fmtWhen(done.scheduled) : 'À l’instant'} /></div>
          <Button full className="mt-8" onClick={() => nav('/')}>Retour à l’accueil</Button>
          {done.phone && (
            <a href={`sms:${done.phone}?&body=${encodeURIComponent(done.sample)}`} className="mt-3 flex items-center justify-center min-h-[52px] rounded-field font-medium text-primary hover:bg-sage/50">
              Essayer en vrai depuis mon téléphone
            </a>
          )}
        </div>
      </div>
    );
  }

  if (step === 1) {
    return (
      <Flow title="À qui écrivez-vous ?" step={1} steps={3} onBack={() => nav('/')}
        footer={<Button full disabled={!count} onClick={() => setStep(2)}>{count ? `Continuer · ${plural(count, 'famille', 'familles')}` : 'Choisissez des familles'}</Button>}>
        <div className="flex gap-2 overflow-x-auto -mx-5 px-5 pb-1 mb-4 [scrollbar-width:none]">
          <Chip selected={st.students.length > 0 && st.students.every((s) => sel.includes(s.id))} onClick={() => toggleGroup(st.students.map((s) => s.id))}>Toute l’école</Chip>
          {classes.map((c) => {
            const ids = st.students.filter((s) => s.classe === c).map((s) => s.id);
            return <Chip key={c} selected={ids.every((i) => sel.includes(i))} onClick={() => toggleGroup(ids)}>{c}</Chip>;
          })}
        </div>
        <label className="relative block mb-2">
          <span className="sr-only">Rechercher</span>
          <Search size={20} strokeWidth={1.5} className="absolute left-4 top-4 text-soft" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher un élève ou une classe" className="w-full h-[52px] pl-12 pr-4 rounded-field bg-surface border border-line-strong focus:border-primary placeholder:text-soft/70" />
        </label>
        <div>
          {list.map((s) => (
            <label key={s.id} className="flex items-center gap-4 min-h-14 py-2 border-b border-line cursor-pointer">
              <div className="flex-1 min-w-0"><span className="font-medium">{s.first} {s.last}</span> <span className="text-soft text-[14px]">· {s.classe}</span></div>
              <input type="checkbox" checked={sel.includes(s.id)} onChange={() => toggle(s.id)} className="size-6 accent-primary" />
            </label>
          ))}
          {list.length === 0 && <p className="text-soft py-8 text-center">Aucun élève ne correspond à « {q} ».</p>}
        </div>
      </Flow>
    );
  }

  if (step === 2) {
    const over = info.segments > 1;
    return (
      <Flow title="Votre message" step={2} steps={3} onBack={() => setStep(1)}
        footer={<Button full disabled={!body.trim()} onClick={() => setStep(3)}>Continuer</Button>}>
        {!body && (
          <div className="flex gap-2 overflow-x-auto -mx-5 px-5 pb-1 mb-4 [scrollbar-width:none]">
            {TEMPLATES.map(([name, text]) => <Chip key={name} onClick={() => { setBody(text); area.current?.focus(); }}>{name}</Chip>)}
          </div>
        )}
        <div className="rounded-field bg-surface border border-line-strong focus-within:border-primary">
          <textarea ref={area} value={body} onChange={(e) => setBody(e.target.value)} rows={5} autoFocus aria-label="Message" placeholder="Écrivez votre message…" className="w-full resize-none bg-transparent px-4 pt-3.5 outline-none placeholder:text-soft/70" />
          <div className="flex items-center justify-between gap-3 px-4 pb-3 text-[14px]">
            <div className="flex gap-1.5 overflow-x-auto [scrollbar-width:none]">
              {VARIABLES.map((v) => <button key={v} type="button" onClick={() => insert(v)} className="shrink-0 h-8 px-3 rounded-full bg-bg border border-line text-ink">+ {v}</button>)}
            </div>
            <span className={`shrink-0 tnum ${over ? 'text-warning font-medium' : 'text-soft'}`} aria-live="polite">{info.length} / {info.segments > 1 ? info.segments * info.perSegment : info.perSegment}</span>
          </div>
        </div>
        {over && (
          <div className="mt-3 rounded-field bg-warning-bg text-ink px-4 py-3 text-[15px]">
            Ce message compte pour {info.segments} SMS par famille.
            {info.costly.length > 0 && smsInfo(simplifyAccents(sample)).segments < info.segments ? (
              <> Le caractère « {info.costly[0]} » réduit la place disponible. <button className="font-medium underline text-primary" onClick={() => setBodyRaw(simplifyAccents(body))}>Simplifier les accents</button></>
            ) : <> Raccourcissez-le de {info.length - (info.encoding === 'GSM-7' ? 160 : 70)} caractères pour n’en utiliser qu’un.</>}
          </div>
        )}
        {body.trim() && (
          <div className="mt-6">
            <p className="text-[14px] text-soft mb-2">Ce que reçoit la famille de {first?.first}</p>
            <PhonePreview text={sample} />
          </div>
        )}
      </Flow>
    );
  }

  return (
    <Flow title="Quand l’envoyer ?" step={3} steps={3} onBack={() => setStep(2)}
      footer={<>
        {error && <p role="alert" className="text-danger text-[15px] mb-3 text-center">{error}</p>}
        <Button full onClick={send}>{when === 'now' ? 'Envoyer' : 'Programmer'} pour {plural(count, 'famille', 'familles')}</Button>
      </>}>
      <div className="grid gap-2.5" role="radiogroup" aria-label="Moment de l’envoi">
        {([['now', 'Maintenant', 'Le message part tout de suite.'], ['later', 'Plus tard', 'À la date et à l’heure de votre choix.'], ['event', 'Selon un événement', 'Des rappels avant une sortie, une réunion…']] as const).map(([k, t, s]) => (
          <button key={k} role="radio" aria-checked={when === k} onClick={() => { setWhen(k); setError(''); }}
            className={`text-left rounded-card border p-4 transition-colors ${when === k ? 'bg-sage border-primary' : 'bg-surface border-line hover:border-line-strong'}`}>
            <div className="font-medium">{t}</div><div className="text-[14px] text-ink/75">{s}</div>
          </button>
        ))}
      </div>
      {when === 'later' && (
        <div className="grid grid-cols-2 gap-3 mt-4 anim-rise">
          <Field label="Date" type="date" value={date} min={inDays(0)} onChange={(e) => setDate(e.target.value)} />
          <Field label="Heure" type="time" value={time} onChange={(e) => setTime(e.target.value)} />
        </div>
      )}
      {when === 'event' && (
        <div className="mt-4 anim-rise">
          <Field label="Date de l’événement" type="date" value={eventDate} min={inDays(0)} onChange={(e) => setEventDate(e.target.value)} />
          <div className="flex flex-wrap gap-2 mt-3">
            {OFFSETS.map(([l, o]) => <Chip key={o} selected={offsets.includes(o)} onClick={() => setOffsets((x) => (x.includes(o) ? x.filter((y) => y !== o) : [...x, o]))}>{l}</Chip>)}
          </div>
        </div>
      )}
      <div className="mt-6 rounded-card bg-surface border border-line p-5 text-[15px]">
        <div className="flex justify-between py-1"><span className="text-soft">Destinataires</span><span className="font-medium">{plural(count, 'famille', 'familles')}</span></div>
        {when === 'event' && <div className="flex justify-between py-1"><span className="text-soft">Envois</span><span className="font-medium">{plural(runs.length, 'rappel', 'rappels')}</span></div>}
        <div className="flex justify-between py-1"><span className="text-soft">Crédits utilisés</span><span className="font-medium tnum">{total}</span></div>
        <div className="flex justify-between py-1"><span className="text-soft">Solde après l’envoi</span><span className={`font-medium tnum ${st.credits - total < 0 ? 'text-danger' : ''}`}>{st.credits - total}</span></div>
        <p className="mt-3 pt-3 border-t border-line text-ink/85 line-clamp-3">{sample}</p>
      </div>
    </Flow>
  );
}
