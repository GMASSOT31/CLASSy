import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarHeart, Send } from 'lucide-react';
import { Button, Chip, EmptyState, Page, PhonePreview, Sheet, StatusBadge, toast } from '../ui';
import { actions, cap, fmtDay, fmtTime, fmtWhen, plural, render, uniqueRecipients, useStore, type Appointment, type Message } from '../demo/store';

type Item = { at: number; appt?: Appointment; msg?: Message };

export function AgendaPage() {
  const st = useStore();
  const nav = useNavigate();
  const [view, setView] = useState<'today' | 'week' | 'all'>('week');
  const [open, setOpen] = useState<Item | null>(null);
  const start = new Date(); start.setHours(0, 0, 0, 0);
  const end = view === 'today' ? start.getTime() + 86400000 : view === 'week' ? start.getTime() + 7 * 86400000 : Infinity;
  const items: Item[] = [
    ...st.appts.filter((a) => a.status === 'confirmed').map((a) => ({ at: a.start, appt: a })),
    ...st.messages.filter((m) => m.status === 'scheduled').map((m) => ({ at: m.runAt, msg: m })),
  ].filter((i) => i.at >= start.getTime() && i.at < end).sort((a, b) => a.at - b.at);
  const days = [...new Set(items.map((i) => new Date(i.at).toDateString()))];

  return (
    <Page title="Agenda">
      <div className="flex gap-2 mb-5">
        <Chip selected={view === 'today'} onClick={() => setView('today')}>Aujourd’hui</Chip>
        <Chip selected={view === 'week'} onClick={() => setView('week')}>Semaine</Chip>
        <Chip selected={view === 'all'} onClick={() => setView('all')}>Tout</Chip>
      </div>
      {items.length === 0 && <EmptyState text={view === 'today' ? 'Rien de prévu aujourd’hui.' : 'Rien de prévu pour le moment.'}><Button onClick={() => nav('/rendez-vous')}>Organiser un rendez-vous</Button></EmptyState>}
      {days.map((d) => (
        <section key={d} className="mb-6">
          <h2 className="text-[14px] font-medium text-soft mb-2">{cap(fmtDay(new Date(d).getTime()))}</h2>
          <div className="rounded-card bg-surface border border-line px-5">
            {items.filter((i) => new Date(i.at).toDateString() === d).map((i) => (
              <button key={(i.appt ?? i.msg)!.id} onClick={() => setOpen(i)} className="w-full flex items-center gap-4 min-h-16 py-3 text-left border-b border-line last:border-0">
                <span className="w-12 tnum font-medium">{fmtTime(i.at).replace(':', 'h')}</span>
                <span className={`size-9 shrink-0 rounded-full grid place-items-center text-primary ${i.appt ? 'bg-blush' : 'bg-sage'}`}>{i.appt ? <CalendarHeart size={18} strokeWidth={1.5} /> : <Send size={16} strokeWidth={1.5} />}</span>
                <span className="flex-1 min-w-0">
                  <span className="block font-medium truncate">{i.appt ? i.appt.family : (i.msg!.label ?? 'Message programmé')}</span>
                  <span className="block text-[14px] text-soft truncate">{i.appt ? i.appt.title : `${plural(uniqueRecipients(i.msg!.to), 'famille', 'familles')} · ${i.msg!.body}`}</span>
                </span>
              </button>
            ))}
          </div>
        </section>
      ))}
      <Sheet open={!!open} onClose={() => setOpen(null)} title={open?.appt ? open.appt.family : 'Message programmé'}>
        {open?.appt && (<>
          <p className="text-soft">{open.appt.title}</p>
          <p className="font-serif text-[24px] leading-8 mt-2">{fmtWhen(open.appt.start)}</p>
          <Button full variant="danger" className="mt-6" onClick={() => { actions.cancelAppointment(open.appt!.id); setOpen(null); toast('Rendez-vous annulé, rappels supprimés'); }}>Annuler ce rendez-vous</Button>
        </>)}
        {open?.msg && (<>
          <div className="flex items-center gap-3 mb-4"><StatusBadge status="scheduled" /><span className="text-soft text-[15px]">{fmtWhen(open.msg.runAt)} · {plural(uniqueRecipients(open.msg.to), 'famille', 'familles')}</span></div>
          <PhonePreview text={render(open.msg.body, st.students.find((s) => s.id === open.msg!.to[0]))} />
          <Button full variant="danger" className="mt-6" onClick={() => { actions.cancelMessage(open.msg!.id); setOpen(null); toast(`Message annulé, ${plural(open.msg!.credits, 'crédit rendu', 'crédits rendus')}`); }}>Annuler cet envoi</Button>
        </>)}
      </Sheet>
    </Page>
  );
}
