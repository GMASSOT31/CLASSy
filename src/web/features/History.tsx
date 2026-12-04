import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, EmptyState, Page, PhonePreview, Sheet, StatusBadge } from '../ui';
import { fmtWhen, plural, render, uniqueRecipients, useStore, type Message } from '../demo/store';

export function HistoryPage() {
  const st = useStore();
  const nav = useNavigate();
  const [open, setOpen] = useState<Message | null>(null);
  const list = [...st.messages].sort((a, b) => b.runAt - a.runAt);
  return (
    <Page title="Historique">
      {list.length === 0 ? <EmptyState text="Vos messages apparaîtront ici."><Button onClick={() => nav('/message')}>Envoyer un message</Button></EmptyState> : (
        <div className="rounded-card bg-surface border border-line px-5">
          {list.map((m) => (
            <button key={m.id} onClick={() => setOpen(m)} className="w-full text-left py-4 border-b border-line last:border-0">
              <div className="flex items-center justify-between gap-3 mb-1.5">
                <span className="text-[14px] text-soft">{fmtWhen(m.runAt)} · {plural(uniqueRecipients(m.to) || m.to.length, 'famille', 'familles')}</span>
                <StatusBadge status={m.status} />
              </div>
              <p className="line-clamp-2">{render(m.body, st.students.find((s) => s.id === m.to[0]))}</p>
            </button>
          ))}
        </div>
      )}
      <Sheet open={!!open} onClose={() => setOpen(null)} title="Message">
        {open && (<>
          <div className="flex items-center gap-3 mb-4"><StatusBadge status={open.status} /><span className="text-soft text-[15px]">{fmtWhen(open.runAt)}</span></div>
          <PhonePreview text={render(open.body, st.students.find((s) => s.id === open.to[0]))} />
          <dl className="mt-5 text-[15px]">
            <div className="flex justify-between py-1"><dt className="text-soft">Destinataires</dt><dd className="font-medium">{plural(uniqueRecipients(open.to) || open.to.length, 'famille', 'familles')}</dd></div>
            <div className="flex justify-between py-1"><dt className="text-soft">Crédits</dt><dd className="font-medium tnum">{open.status === 'canceled' ? '0 (rendus)' : open.credits}</dd></div>
          </dl>
          <Button full variant="secondary" className="mt-6" onClick={() => nav('/message', { state: { body: open.body, to: open.to.filter((id) => st.students.some((s) => s.id === id)) } })}>Réutiliser ce message</Button>
        </>)}
      </Sheet>
    </Page>
  );
}
