import { type FormEvent, useState } from 'react';
import { Button, Field, Logo } from '../ui';
import { actions, cap } from '../demo/store';

// Démo : contrôle d'accès de façade (aucune donnée réelle). L'authentification définitive est décrite dans ARCHITECTURE.md §6.
const DEMO_PASSWORD = 'classy';

export function Login() {
  const [id, setId] = useState('');
  const [pw, setPw] = useState('');
  const [error, setError] = useState('');
  function submit(e: FormEvent) {
    e.preventDefault();
    if (!id.trim()) return setError('Indiquez votre identifiant.');
    if (pw.trim().toLowerCase() !== DEMO_PASSWORD) return setError('Ce mot de passe ne correspond pas. Vérifiez-le puis réessayez.');
    const first = id.trim().split(/[@.\s_-]/)[0];
    actions.login(cap(first));
  }
  return (
    <div className="min-h-full grid place-items-center px-6 py-12">
      <form onSubmit={submit} className="w-full max-w-[380px] anim-rise" noValidate>
        <div className="text-center mb-12">
          <Logo size="lg" />
          <p className="mt-5 font-serif text-[22px] leading-7 text-soft">Simplifier les échanges,<br />rapprocher l’école et les familles.</p>
        </div>
        <div className="space-y-4">
          <Field label="Identifiant" autoComplete="username" autoCapitalize="none" value={id} onChange={(e) => { setId(e.target.value); setError(''); }} />
          <Field label="Mot de passe" type="password" autoComplete="current-password" value={pw} onChange={(e) => { setPw(e.target.value); setError(''); }} error={error} />
        </div>
        <Button full className="mt-8" type="submit">Se connecter</Button>
      </form>
    </div>
  );
}
