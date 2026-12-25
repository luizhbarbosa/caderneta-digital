import { useState, type FormEvent } from 'react';
import { supabase } from '../services/supabase';

export default function Acesso() {
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState('');

  async function entrar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErro('');
    setEnviando(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password: senha,
      });
      if (error) setErro('Não foi possível entrar. Confira seu e-mail e sua senha.');
    } catch {
      setErro('Não foi possível entrar agora. Verifique sua conexão e tente novamente.');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md items-center px-4 py-8">
      <section className="w-full rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h1 className="text-2xl font-bold">Caderneta Digital</h1>
        <p className="mb-6 mt-2 text-slate-600">Entre com o e-mail e a senha da sua conta.</p>
        <form className="space-y-4" onSubmit={entrar}>
          <div>
            <label className="mb-1 block font-medium" htmlFor="email">E-mail</label>
            <input
              autoComplete="email"
              className="min-h-12 w-full rounded-lg border border-slate-300 px-3"
              disabled={enviando}
              id="email"
              name="email"
              onChange={(event) => setEmail(event.target.value)}
              required
              type="email"
              value={email}
            />
          </div>
          <div>
            <label className="mb-1 block font-medium" htmlFor="senha">Senha</label>
            <input
              autoComplete="current-password"
              className="min-h-12 w-full rounded-lg border border-slate-300 px-3"
              disabled={enviando}
              id="senha"
              name="senha"
              onChange={(event) => setSenha(event.target.value)}
              required
              type="password"
              value={senha}
            />
          </div>
          {erro && <p className="text-sm text-red-700" role="alert">{erro}</p>}
          <button
            className="min-h-12 w-full rounded-lg bg-blue-700 px-4 font-semibold text-white disabled:opacity-60"
            disabled={enviando}
            type="submit"
          >
            {enviando ? 'Entrando...' : 'Entrar'}
          </button>
        </form>
      </section>
    </main>
  );
}
