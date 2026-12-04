// Composants du design system. Aucune logique métier ici.
import { type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, useEffect, useRef, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { ArrowLeft, CalendarDays, Clock, Home, Settings, Users, X } from 'lucide-react';

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

export function Logo({ size = 'md' }: { size?: 'md' | 'lg' }) {
  return (
    <span className={cx('font-serif font-medium tracking-[0.18em] text-ink', size === 'lg' ? 'text-[40px] leading-none' : 'text-[24px] leading-none')}>
      CLASSY
    </span>
  );
}

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'quiet' | 'danger'; full?: boolean; small?: boolean };
export function Button({ variant = 'primary', full, small, className, ...p }: BtnProps) {
  return (
    <button
      {...p}
      className={cx(
        'inline-flex items-center justify-center gap-2 rounded-field font-medium transition-colors duration-150 disabled:cursor-not-allowed select-none',
        small ? 'min-h-11 px-4' : 'min-h-[52px] px-6',
        full && 'w-full',
        variant === 'primary' && 'bg-primary text-white hover:bg-primary-hover active:bg-primary-press disabled:bg-line disabled:text-soft',
        variant === 'secondary' && 'bg-surface border border-line-strong text-ink hover:bg-bg active:bg-sand',
        variant === 'quiet' && 'text-primary hover:bg-sage/50 active:bg-sage',
        variant === 'danger' && 'text-danger hover:bg-danger-bg active:bg-danger-bg',
        className,
      )}
    />
  );
}

export function Card({ children, className, onClick }: { children: ReactNode; className?: string; onClick?: () => void }) {
  const C = onClick ? 'button' : 'div';
  return (
    <C onClick={onClick} className={cx('block w-full text-left bg-surface border border-line rounded-card p-5', onClick && 'transition-colors hover:border-line-strong', className)}>
      {children}
    </C>
  );
}

export function Field({ label, hint, error, className, ...p }: InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string; error?: string }) {
  return (
    <label className={cx('block', className)}>
      <span className="block text-[14px] leading-5 font-medium text-ink mb-1.5">{label}</span>
      <input
        {...p}
        className={cx('w-full h-[52px] px-4 rounded-field bg-surface border text-ink placeholder:text-soft/70 transition-colors', error ? 'border-danger' : 'border-line-strong focus:border-primary')}
      />
      {(error || hint) && <span className={cx('block mt-1.5 text-[14px] leading-5', error ? 'text-danger' : 'text-soft')}>{error || hint}</span>}
    </label>
  );
}

export function Chip({ children, selected, onClick }: { children: ReactNode; selected?: boolean; onClick?: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={cx('min-h-11 px-4 rounded-full border text-[15px] font-medium whitespace-nowrap transition-colors', selected ? 'bg-sage border-primary text-ink' : 'bg-surface border-line-strong text-ink hover:bg-bg')}
    >
      {children}
    </button>
  );
}

const BADGES: Record<string, [string, string]> = {
  scheduled: ['Programmé', 'bg-sand text-ink'],
  simulated: ['Simulé', 'bg-blush text-ink'],
  canceled: ['Annulé', 'border border-line-strong text-soft'],
  confirmed: ['Confirmé', 'bg-sage text-ink'],
};
export function StatusBadge({ status }: { status: string }) {
  const [label, cls] = BADGES[status] ?? [status, 'bg-sand text-ink'];
  return <span className={cx('inline-flex items-center h-7 px-3 rounded-full text-[13px] font-medium', cls)}>{label}</span>;
}

export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => { if (e.target === ref.current) onClose(); }}
      className="m-0 mt-auto md:m-auto w-full max-w-none md:max-w-[480px] max-h-[88dvh] p-0 bg-surface text-ink rounded-t-sheet md:rounded-sheet shadow-float backdrop:bg-ink/30 open:anim-sheet md:open:anim-fade overflow-hidden"
    >
      <div className="max-h-[88dvh] overflow-y-auto p-6 pb-[max(24px,env(safe-area-inset-bottom))]">
        <div className="flex items-start justify-between gap-4 mb-5">
          <h2 className="font-serif font-semibold text-[24px] leading-[30px]">{title}</h2>
          <button onClick={onClose} aria-label="Fermer" className="size-11 -mt-1.5 -mr-2.5 grid place-items-center rounded-full text-soft hover:bg-bg"><X size={20} strokeWidth={1.5} /></button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

let pushToast: (t: string) => void = () => {};
export const toast = (t: string) => pushToast(t);
export function ToastHost() {
  const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    pushToast = (t) => { setMsg(t); clearTimeout(timer); timer = setTimeout(() => setMsg(null), 3500); };
    return () => clearTimeout(timer);
  }, []);
  return (
    <div aria-live="polite" className="fixed inset-x-0 bottom-[calc(88px+env(safe-area-inset-bottom))] md:bottom-8 z-50 flex justify-center px-5 pointer-events-none">
      {msg && <div key={msg} className="anim-rise bg-ink text-white rounded-field px-5 py-3 shadow-float text-[15px]">{msg}</div>}
    </div>
  );
}

export function SimulationBanner() {
  return <div className="bg-sand text-ink text-[13px] leading-[18px] text-center px-4 py-1.5">Démonstration — aucun SMS n’est réellement envoyé</div>;
}

const NAV = [
  { to: '/', label: 'Accueil', icon: Home },
  { to: '/contacts', label: 'Contacts', icon: Users },
  { to: '/agenda', label: 'Agenda', icon: CalendarDays },
  { to: '/historique', label: 'Historique', icon: Clock },
  { to: '/reglages', label: 'Réglages', icon: Settings },
];
export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-full flex flex-col">
      <SimulationBanner />
      <div className="flex-1 md:flex">
        <nav aria-label="Navigation principale" className="hidden md:flex flex-col w-[220px] shrink-0 border-r border-line px-5 py-8 gap-1">
          <div className="px-3 mb-8"><Logo /></div>
          {NAV.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => cx('flex items-center gap-3 h-12 px-3 rounded-field font-medium transition-colors', isActive ? 'bg-sage text-ink' : 'text-soft hover:bg-surface')}>
              <Icon size={20} strokeWidth={1.5} />{label}
            </NavLink>
          ))}
        </nav>
        <main className="flex-1 min-w-0 pb-[calc(96px+env(safe-area-inset-bottom))] md:pb-12">{children}</main>
      </div>
      <nav aria-label="Navigation principale" className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-surface/95 backdrop-blur border-t border-line pb-[env(safe-area-inset-bottom)] grid grid-cols-5">
        {NAV.map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => cx('relative flex flex-col items-center justify-center gap-1 h-16 text-[12px] font-medium', isActive ? 'text-primary' : 'text-soft')}>
            {({ isActive }) => (<>
              {isActive && <span className="absolute top-0 h-0.5 w-8 bg-primary rounded-full" />}
              <Icon size={24} strokeWidth={1.5} />{label}
            </>)}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}

/** Écran de liste : logo sur mobile, titre à empattements. */
export function Page({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-[640px] px-5 md:px-8 pt-6 md:pt-12 anim-fade">
      <div className="md:hidden mb-6"><Logo /></div>
      <div className="flex items-end justify-between gap-4 mb-6">
        <h1 className="font-serif font-medium text-[30px] leading-9 md:text-[38px] md:leading-[44px]">{title}</h1>
        {action}
      </div>
      {children}
    </div>
  );
}

/** Écran de parcours : retour, étapes, barre d'action collante dans la zone du pouce. */
export function Flow({ title, step, steps, onBack, footer, children }: { title: string; step?: number; steps?: number; onBack?: () => void; footer?: ReactNode; children: ReactNode }) {
  const nav = useNavigate();
  return (
    <div className="min-h-full flex flex-col bg-bg">
      <SimulationBanner />
      <header className="mx-auto w-full max-w-[560px] px-5 pt-3 flex items-center justify-between">
        <button onClick={onBack ?? (() => nav(-1))} aria-label="Retour" className="size-12 -ml-3 grid place-items-center rounded-full hover:bg-surface"><ArrowLeft size={22} strokeWidth={1.5} /></button>
        {steps && (
          <div className="flex gap-2" role="img" aria-label={`Étape ${step} sur ${steps}`}>
            {Array.from({ length: steps }, (_, i) => <span key={i} className={cx('h-1.5 rounded-full transition-all duration-200', i + 1 === step ? 'w-6 bg-primary' : i + 1 < step! ? 'w-1.5 bg-primary' : 'w-1.5 bg-line-strong/50')} />)}
          </div>
        )}
        <button onClick={() => nav('/')} aria-label="Fermer" className="size-12 -mr-3 grid place-items-center rounded-full hover:bg-surface"><X size={22} strokeWidth={1.5} /></button>
      </header>
      <div key={title} className="flex-1 mx-auto w-full max-w-[560px] px-5 pt-3 pb-32 anim-rise">
        <h1 className="font-serif font-medium text-[30px] leading-9 mb-6">{title}</h1>
        {children}
      </div>
      {footer && (
        <div className="fixed bottom-0 inset-x-0 z-30 bg-gradient-to-t from-bg from-70% to-bg/0 pt-6">
          <div className="mx-auto w-full max-w-[560px] px-5 pb-[max(20px,env(safe-area-inset-bottom))]">{footer}</div>
        </div>
      )}
    </div>
  );
}

export function EmptyState({ text, children }: { text: string; children?: ReactNode }) {
  return <div className="text-center py-12"><p className="text-soft mb-5">{text}</p>{children}</div>;
}

export function Check() {
  return (
    <svg width="72" height="72" viewBox="0 0 72 72" fill="none" aria-hidden="true">
      <circle cx="36" cy="36" r="35" className="fill-sage" />
      <path d="M23 37.5l9 9 17-19" className="stroke-primary anim-draw" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Aperçu d'un SMS tel qu'il s'affiche sur le téléphone d'une famille. */
export function PhonePreview({ text, caption }: { text: string; caption?: string }) {
  return (
    <div className="rounded-card border border-line bg-surface p-4">
      <div className="flex items-center gap-3 pb-3 mb-3 border-b border-line">
        <span className="size-9 rounded-full bg-sage grid place-items-center font-serif font-semibold text-primary">C</span>
        <div className="leading-5"><div className="font-medium text-[15px]">CLASSY</div><div className="text-[13px] text-soft">{caption ?? 'SMS'}</div></div>
      </div>
      <div className="max-w-[88%] rounded-[18px] rounded-bl-[6px] bg-bg border border-line px-4 py-2.5 text-[15px] leading-[22px] whitespace-pre-wrap break-words">{text || '…'}</div>
    </div>
  );
}

export function Row({ title, sub, right, onClick }: { title: ReactNode; sub?: ReactNode; right?: ReactNode; onClick?: () => void }) {
  const C = onClick ? 'button' : 'div';
  return (
    <C onClick={onClick} className={cx('w-full min-h-16 py-3 flex items-center gap-4 text-left border-b border-line last:border-0', onClick && 'hover:bg-bg/60 transition-colors')}>
      <div className="flex-1 min-w-0"><div className="font-medium truncate">{title}</div>{sub && <div className="text-[14px] leading-5 text-soft truncate">{sub}</div>}</div>
      {right}
    </C>
  );
}

export function Toggle({ label, sub, checked, onChange }: { label: string; sub?: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-center gap-4 min-h-16 py-3 border-b border-line last:border-0 cursor-pointer">
      <div className="flex-1"><div className="font-medium">{label}</div>{sub && <div className="text-[14px] leading-5 text-soft">{sub}</div>}</div>
      <input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
      <span className={cx('relative w-12 h-7 rounded-full transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-primary peer-focus-visible:outline-offset-2', checked ? 'bg-primary' : 'bg-line-strong/60')}>
        <span className={cx('absolute top-0.5 left-0.5 size-6 rounded-full bg-white transition-transform duration-150', checked && 'translate-x-5')} />
      </span>
    </label>
  );
}
