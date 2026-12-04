import { Link, useNavigate } from 'react-router-dom';
import { CalendarHeart, ChevronRight, Send } from 'lucide-react';
import { Card, Logo, Row } from '../ui';
import { cap, fmtDay, fmtWhen, plural, uniqueRecipients, useStore } from '../demo/store';

function ActionCard({ to, title, sub, tone, icon }: { to: string; title: string; sub: string; tone: string; icon: React.ReactNode }) {
  return (
    <Link to={to} className={`group block rounded-card ${tone} p-6 md:p-7 transition-transform duration-150 active:scale-[0.99]`}>
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="font-serif font-semibold text-[24px] leading-[30px] text-ink text-balance">{title}</h2>
          <p className="mt-1.5 text-ink/80">{sub}</p>
        </div>
        <span className="size-12 shrink-0 rounded-full bg-surface/70 grid place-items-center text-primary transition-transform duration-200 group-hover:translate-x-0.5">{icon}</span>
      </div>
    </Link>
  );
}

export function HomePage() {
  const st = useStore();
  const nav = useNavigate();
  const now = Date.now();
  const nextAppt = st.appts.filter((a) => a.status === 'confirmed' && a.start > now).sort((a, b) => a.start - b.start)[0];
  const scheduled = st.messages.filter((m) => m.status === 'scheduled').sort((a, b) => a.runAt - b.runAt);
  return (
    <div className="mx-auto w-full max-w-[640px] md:max-w-[820px] px-5 md:px-8 pt-6 md:pt-12 anim-fade">
      <div className="md:hidden mb-8"><Logo /></div>
      <p className="text-soft">{cap(fmtDay(now))}</p>
      <h1 className="font-serif font-medium text-[34px] leading-10 md:text-[44px] md:leading-[52px] mt-1 mb-7">Bonjour {st.user?.name}</h1>

      <div className="grid gap-4 md:grid-cols-2">
        <ActionCard to="/message" title="Envoyer un message" sub="Maintenant ou plus tard." tone="bg-sage" icon={<Send size={22} strokeWidth={1.5} />} />
        <ActionCard to="/rendez-vous" title="Organiser un rendez-vous" sub="Créez vos rendez-vous et leurs rappels." tone="bg-blush" icon={<CalendarHeart size={22} strokeWidth={1.5} />} />
      </div>

      <Card className="mt-6 !py-2">
        <Row
          title="Prochain rendez-vous"
          sub={nextAppt ? `${nextAppt.family} · ${fmtWhen(nextAppt.start)}` : 'Aucun rendez-vous à venir'}
          right={<ChevronRight size={20} strokeWidth={1.5} className="text-soft" />}
          onClick={() => nav('/agenda')}
        />
        <Row
          title="Messages programmés"
          sub={scheduled[0] ? `${plural(scheduled.length, 'message', 'messages')} · prochain ${fmtWhen(scheduled[0].runAt).toLowerCase()} pour ${plural(uniqueRecipients(scheduled[0].to), 'famille', 'familles')}` : 'Aucun message en attente'}
          right={<ChevronRight size={20} strokeWidth={1.5} className="text-soft" />}
          onClick={() => nav('/agenda')}
        />
        <Row title="Crédits SMS" sub="Solde de démonstration" right={<span className="font-serif font-semibold text-[26px] tnum text-primary">{st.credits}</span>} />
      </Card>
    </div>
  );
}
