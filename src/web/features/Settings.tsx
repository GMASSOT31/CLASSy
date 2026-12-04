import { useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { Button, Card, Page, Row, Sheet, toast } from '../ui';
import { actions, useStore } from '../demo/store';

export function SettingsPage() {
  const st = useStore();
  const [fb, setFb] = useState(false);
  const [text, setText] = useState('');
  const chevron = <ChevronRight size={20} strokeWidth={1.5} className="text-soft" />;
  return (
    <Page title="Réglages">
      <Card className="!py-2">
        <Row title={st.user?.name} sub={st.school} />
        <Row title="Crédits SMS" sub="Solde de démonstration" right={<span className="font-serif font-semibold text-[24px] tnum text-primary">{st.credits}</span>} />
      </Card>
      <Card className="!py-2 mt-4">
        <Row title="Donner mon avis" sub="Une remarque, une idée, un problème" right={chevron} onClick={() => setFb(true)} />
        <Row title="Recommencer la démonstration" sub="Remet les contacts et messages d’exemple" right={chevron} onClick={() => { actions.reset(); toast('Démonstration remise à zéro'); }} />
      </Card>
      <Button full variant="quiet" className="mt-6" onClick={() => actions.logout()}>Se déconnecter</Button>
      <p className="text-center text-[13px] text-soft mt-6">Version de démonstration · données fictives</p>
      <Sheet open={fb} onClose={() => setFb(false)} title="Votre avis compte">
        <textarea value={text} onChange={(e) => setText(e.target.value)} rows={5} aria-label="Votre avis" placeholder="Ce qui vous plaît, ce qui vous gêne…" className="w-full resize-none rounded-field bg-surface border border-line-strong focus:border-primary px-4 py-3 placeholder:text-soft/70" />
        <Button full className="mt-4" disabled={!text.trim()} onClick={() => { actions.addFeedback(text.trim()); setText(''); setFb(false); toast('Merci, c’est bien noté'); }}>Envoyer</Button>
      </Sheet>
    </Page>
  );
}
