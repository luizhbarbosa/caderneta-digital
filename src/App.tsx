import { useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import Clientes from './screens/Clientes';
import Acesso from './screens/Acesso';
import FichaCliente from './screens/FichaCliente';
import Ajustes from './screens/Ajustes';
import { lerRotaHash } from './lib/rotas';
import { supabase } from './services/supabase';

export default function App() {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [hash, setHash] = useState(() => window.location.hash);

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
    });

    void supabase.auth.getSession().then(({ data, error }) => {
      setSession(error ? null : data.session);
    }).catch(() => setSession(null));

    const atualizarRota = () => setHash(window.location.hash);
    window.addEventListener('hashchange', atualizarRota);
    return () => {
      subscription.unsubscribe();
      window.removeEventListener('hashchange', atualizarRota);
    };
  }, []);

  if (session === undefined) {
    return <main className="mx-auto max-w-md p-4" aria-live="polite">Carregando...</main>;
  }
  if (!session) return <Acesso />;

  const rota = lerRotaHash(hash);
  const conteudo = rota.tela === 'clientes'
    ? <Clientes />
    : rota.tela === 'cliente'
      ? <FichaCliente clienteId={rota.id} />
      : rota.tela === 'ajustes'
        ? <Ajustes />
        : <p role="status">Página não encontrada.</p>;

  return (
    <main className="mx-auto min-h-screen max-w-md p-4">
      <header className="mb-6">
        <h1 className="text-2xl font-bold">Caderneta Digital</h1>
        <p className="mt-1 text-sm text-slate-600">{session.user.email}</p>
      </header>
      <nav aria-label="Navegação principal" className="mb-6 flex gap-3">
        <a className="rounded-lg px-4 py-3 font-medium underline" href="#/clientes">Clientes</a>
        <a className="rounded-lg px-4 py-3 font-medium underline" href="#/ajustes">Ajustes</a>
      </nav>
      <section>{conteudo}</section>
    </main>
  );
}
