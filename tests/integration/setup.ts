import { createClient, type SupabaseClient } from '@supabase/supabase-js';

declare function require(name: string): unknown;
const { execSync } = require('child_process') as {
  execSync: (command: string, options: { encoding: string; stdio: string[] }) => string;
};
const { randomUUID } = require('crypto') as { randomUUID: () => string };

function lerStatusLocal(): Record<string, string> {
  const output = execSync('npx supabase status -o env', {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  const values: Record<string, string> = {};
  const esperadas = new Set(['API_URL', 'PUBLISHABLE_KEY', 'SECRET_KEY']);

  for (const line of output.split(/\r?\n/)) {
    const match = line.match(/^\s*(?:export\s+)?([A-Z_]+)=(.*)\s*$/);
    if (match && esperadas.has(match[1])) {
      values[match[1]] = match[2].replace(/^['"]|['"]$/g, '');
    }
  }

  const apiUrl = values.API_URL;
  if (!apiUrl) throw new Error('Supabase local não informou API_URL. Rode npx supabase start.');
  const hostname = new URL(apiUrl).hostname;
  if (hostname !== '127.0.0.1' && hostname !== 'localhost') {
    throw new Error(`Testes de integração recusados: API_URL não é local (${hostname}).`);
  }
  for (const name of ['PUBLISHABLE_KEY', 'SECRET_KEY']) {
    if (!values[name]) throw new Error(`Supabase local não informou ${name}.`);
  }

  return values;
}

const local = lerStatusLocal();
const apiUrl = local.API_URL;
const publishableKey = local.PUBLISHABLE_KEY;
const admin = createClient(apiUrl, local.SECRET_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

export const anonimo = createClient(apiUrl, publishableKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});
export let usuarioA: SupabaseClient;
export let usuarioB: SupabaseClient;

async function criarUsuario(): Promise<SupabaseClient> {
  const email = `integracao-${randomUUID()}@example.test`;
  const password = `T1-${randomUUID()}!aA9`;
  const created = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (created.error) throw created.error;

  const client = createClient(apiUrl, publishableKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { error } = await client.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return client;
}

beforeAll(async () => {
  usuarioA = await criarUsuario();
  usuarioB = await criarUsuario();
});
