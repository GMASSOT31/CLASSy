import { type FormEvent, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Search } from 'lucide-react';
import { Button, Chip, EmptyState, Field, Page, Row, Sheet, toast } from '../ui';
import { actions, useStore, type Student } from '../demo/store';
import { formatPhone, normalizePhone } from '../../shared/phone';
import { norm } from '../lib';

export function ContactsPage() {
  const st = useStore();
  const nav = useNavigate();
  const [q, setQ] = useState('');
  const [classe, setClasse] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [open, setOpen] = useState<Student | null>(null);
  const classes = useMemo(() => [...new Set(st.students.map((s) => s.classe))], [st.students]);
  const list = st.students.filter((s) => (!classe || s.classe === classe) && norm(`${s.first} ${s.last} ${s.classe}`).includes(norm(q)));

  return (
    <Page title="Contacts" action={<Button small onClick={() => setAdding(true)}><Plus size={18} strokeWidth={1.75} />Ajouter</Button>}>
      <label className="relative block mb-3">
        <span className="sr-only">Rechercher</span>
        <Search size={20} strokeWidth={1.5} className="absolute left-4 top-4 text-soft" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher" className="w-full h-[52px] pl-12 pr-4 rounded-field bg-surface border border-line-strong focus:border-primary placeholder:text-soft/70" />
      </label>
      <div className="flex gap-2 overflow-x-auto -mx-5 px-5 pb-1 mb-3 [scrollbar-width:none]">
        <Chip selected={!classe} onClick={() => setClasse(null)}>Tous</Chip>
        {classes.map((c) => <Chip key={c} selected={classe === c} onClick={() => setClasse(c)}>{c}</Chip>)}
      </div>
      {list.length === 0 ? (
        <EmptyState text={q ? `Aucun contact ne correspond à « ${q} ».` : 'Ajoutez votre première famille pour commencer.'}><Button onClick={() => setAdding(true)}>Ajouter un contact</Button></EmptyState>
      ) : (
        <div className="rounded-card bg-surface border border-line px-5">
          {list.map((s) => <Row key={s.id} title={`${s.first} ${s.last}`} sub={formatPhone(s.phone)} right={<span className="text-[14px] text-soft">{s.classe}</span>} onClick={() => setOpen(s)} />)}
        </div>
      )}
      <AddSheet open={adding} onClose={() => setAdding(false)} classes={classes} />
      <Sheet open={!!open} onClose={() => setOpen(null)} title={open ? `${open.first} ${open.last}` : ''}>
        {open && (<>
          <p className="text-soft">{open.classe} · {formatPhone(open.phone)}</p>
          <div className="grid gap-2.5 mt-6">
            <Button full onClick={() => nav('/message', { state: { to: [open.id] } })}>Envoyer un message</Button>
            <Button full variant="danger" onClick={() => { actions.removeStudent(open.id); setOpen(null); toast('Contact supprimé'); }}>Supprimer ce contact</Button>
          </div>
        </>)}
      </Sheet>
    </Page>
  );
}

function AddSheet({ open, onClose, classes }: { open: boolean; onClose: () => void; classes: string[] }) {
  const [first, setFirst] = useState('');
  const [last, setLast] = useState('');
  const [classe, setClasse] = useState(classes[0] ?? 'CP');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const valid = normalizePhone(phone);
  function submit(e: FormEvent) {
    e.preventDefault();
    if (!valid) return setError('Ce numéro semble incomplet. Exemple : 06 12 34 56 78.');
    actions.addStudent({ first: first.trim(), last: last.trim(), classe, phone: valid });
    toast(`${first.trim()} est dans vos contacts`);
    setFirst(''); setLast(''); setPhone(''); setError(''); onClose();
  }
  return (
    <Sheet open={open} onClose={onClose} title="Nouveau contact">
      <form onSubmit={submit} className="space-y-4" noValidate>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Prénom de l’élève" value={first} onChange={(e) => setFirst(e.target.value)} autoComplete="off" />
          <Field label="Nom" value={last} onChange={(e) => setLast(e.target.value)} autoComplete="off" />
        </div>
        <div>
          <span className="block text-[14px] font-medium mb-1.5">Classe</span>
          <div className="flex flex-wrap gap-2">{classes.map((c) => <Chip key={c} selected={classe === c} onClick={() => setClasse(c)}>{c}</Chip>)}</div>
        </div>
        <Field label="Téléphone du parent" type="tel" inputMode="tel" autoComplete="off" placeholder="06 12 34 56 78" value={phone} onChange={(e) => { setPhone(e.target.value); setError(''); }} error={error} hint={valid ? `Enregistré sous ${formatPhone(valid)}` : undefined} />
        <Button full type="submit" disabled={!first.trim() || !phone.trim()}>Ajouter</Button>
      </form>
    </Sheet>
  );
}
