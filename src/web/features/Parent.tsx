import { useMemo, useState } from 'react';
import { CalendarPlus, MapPin } from 'lucide-react';
import { Button, Check, Field } from '../ui';
import { actions, cap, fmtDay, fmtTime, readCampaignLink, useStore, type Appointment } from '../demo/store';

function ics(a: { start: number; duration: number; title: string; location: string }) {
  const f = (ms: number) => new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const body = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//CLASSY//FR', 'BEGIN:VEVENT', `UID:${a.start}@classy`, `DTSTAMP:${f(Date.now())}`, `DTSTART:${f(a.start)}`, `DTEND:${f(a.start + a.duration * 60000)}`, `SUMMARY:${a.title}`, a.location ? `LOCATION:${a.location}` : '', 'END:VEVENT', 'END:VCALENDAR'].filter(Boolean).join('\r\n');
  const url = URL.createObjectURL(new Blob([body], { type: 'text/calendar' }));
  const el = document.createElement('a'); el.href = url; el.download = 'rendez-vous.ics'; el.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function ParentPage() {
  const st = useStore();
  const camp = useMemo(() => readCampaignLink(location.hash), []);
  const [pick, setPick] = useState<number | null>(null);
  const [child, setChild] = useState('');
  const [mine, setMine] = useState<Appointment | null>(null);
  const [notice, setNotice] = useState('');

  if (!camp) {
    return <Wrap><p className="text-center text-soft">Ce lien n’est plus valable. Demandez-en un nouveau à l’école.</p></Wrap>;
  }
  const taken = new Set(st.appts.filter((a) => a.campaignId === camp.i && a.status === 'confirmed').map((a) => a.start));
  const slots = camp.sl.map((m) => m * 60000).filter((s) => s > Date.now() && !taken.has(s));
  const days = [...new Set(slots.map((s) => new Date(s).toDateString()))];

  function confirm() {
    if (pick == null) return;
    const a = actions.book(camp!.i, pick, child.trim() ? `Famille de ${cap(child.trim())}` : 'Une famille', camp!.t, camp!.d);
    if (!a) { setPick(null); setNotice('Ce créneau vient d’être réservé. Voici ceux qui restent.'); return; }
    setMine(a); setNotice('');
  }

  if (mine) {
    return (
      <Wrap school={camp.s}>
        <div className="text-center anim-rise">
          <div className="grid place-items-center mb-6"><Check /></div>
          <h1 className="font-serif font-medium text-[32px] leading-[38px]">C’est noté</h1>
          <p className="text-soft mt-2">{camp.t}{camp.e && ` · ${camp.e}`}</p>
          <p className="font-serif text-[28px] leading-9 mt-5">{cap(fmtDay(mine.start))}<br />à {fmtTime(mine.start)}</p>
          {camp.l && <p className="mt-3 inline-flex items-center gap-1.5 text-soft"><MapPin size={18} strokeWidth={1.5} />{camp.l}</p>}
          <div className="grid gap-2.5 mt-8">
            <Button full onClick={() => ics({ start: mine.start, duration: camp.d, title: camp.t, location: camp.l })}><CalendarPlus size={20} strokeWidth={1.5} />Ajouter à mon agenda</Button>
            <Button full variant="secondary" onClick={() => { actions.cancelAppointment(mine.id); setMine(null); setPick(null); }}>Choisir un autre créneau</Button>
            <Button full variant="danger" onClick={() => { actions.cancelAppointment(mine.id); setMine(null); setPick(null); setNotice('Votre rendez-vous est annulé. Vous pouvez en choisir un autre quand vous voulez.'); }}>Annuler le rendez-vous</Button>
          </div>
        </div>
      </Wrap>
    );
  }

  return (
    <Wrap school={camp.s}>
      <div className="anim-rise pb-28">
        <h1 className="font-serif font-medium text-[32px] leading-[38px]">{camp.t}</h1>
        <p className="text-soft mt-2">{camp.e ? `Avec ${camp.e} · ` : ''}{camp.d} minutes{camp.l && ` · ${camp.l}`}</p>
        {notice && <p role="status" className="mt-5 rounded-field bg-warning-bg px-4 py-3 text-[15px]">{notice}</p>}
        {slots.length === 0 && <p className="mt-8 text-soft">Tous les créneaux sont réservés. Contactez l’école pour convenir d’un autre moment.</p>}
        {days.map((d) => (
          <section key={d} className="mt-7">
            <h2 className="font-medium mb-3">{cap(fmtDay(new Date(d).getTime()))}</h2>
            <div className="grid grid-cols-3 gap-2.5">
              {slots.filter((s) => new Date(s).toDateString() === d).map((s) => (
                <button key={s} onClick={() => setPick(s)} aria-pressed={pick === s}
                  className={`h-[52px] rounded-field border tnum font-medium transition-colors ${pick === s ? 'bg-primary border-primary text-white' : 'bg-surface border-line-strong hover:bg-sage/60'}`}>
                  {fmtTime(s).replace(':', 'h')}
                </button>
              ))}
            </div>
          </section>
        ))}
        {pick != null && <Field className="mt-7 anim-rise" label="Prénom de votre enfant" autoComplete="off" value={child} onChange={(e) => setChild(e.target.value)} />}
      </div>
      {pick != null && (
        <div className="fixed bottom-0 inset-x-0 bg-gradient-to-t from-bg from-70% to-bg/0 pt-6 anim-rise">
          <div className="mx-auto max-w-[480px] px-5 pb-[max(20px,env(safe-area-inset-bottom))]">
            <Button full disabled={!child.trim()} onClick={confirm}>Confirmer {fmtTime(pick).replace(':', 'h')}</Button>
          </div>
        </div>
      )}
    </Wrap>
  );
}

function Wrap({ school, children }: { school?: string; children: React.ReactNode }) {
  return (
    <div className="min-h-full mx-auto max-w-[480px] px-5 pt-8 pb-10">
      <p className="font-serif text-[20px] text-soft mb-8">{school ?? 'CLASSY'}</p>
      {children}
      <p className="mt-12 text-center text-[13px] text-soft">Réservation proposée par <span className="font-serif tracking-[0.18em]">CLASSY</span></p>
    </div>
  );
}
