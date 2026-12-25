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

  for (const line of output.split(/\r?\n/)) {
    const match = line.match(/^\s*(?:export\s+)?([A-Z_]+)=(.*)\s*$/);
    if (match) values[match[1]] = match[2].replace(/^['"]|['"]$/g, '');
  }

  const apiUrl = values.API_URL;
  if (!apiUrl) throw new Error('Supabase local não informou API_URL. Rode npx supabase start.');
  const hostname = new URL(apiUrl).hostname;
  if (hostname !== '127.0.0.1' && hostname !== 'localhost') {
    throw new Error(`Testes de integração recusados: API_URL não é local (${hostname}).`);
  }
  for (const name of ['ANON_KEY', 'SERVICE_ROLE_KEY']) {
    if (!values[name]) throw new Error(`Supabase local não informou ${name}.`);
  }

  return values;
}

const local = lerStatusLocal();
const apiUrl = local.API_URL;
const anonKey = local.ANON_KEY;
const admin = createClient(apiUrl, local.SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

export const anonimo = createClient(apiUrl, anonKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});
export let usuarioA: SupabaseClient;
export let usuarioB: SupabaseClient;

let idUsuarioA: string | undefined;
let idUsuarioB: string | undefined;

async function criarUsuario(): Promise<{ id: string; client: SupabaseClient }> {
  const email = `integracao-${randomUUID()}@example.test`;
  const password = `T1-${randomUUID()}!aA9`;
  const created = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (created.error) throw created.error;

  const client = createClient(apiUrl, anonKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const signedIn = await client.auth.signInWithPassword({ email, password });
  if (signedIn.error) {
    await admin.auth.admin.deleteUser(created.data.user.id);
    throw signedIn.error;
  }
  return { id: created.data.user.id, client };
}

beforeAll(async () => {
  const a = await criarUsuario();
  idUsuarioA = a.id;
  usuarioA = a.client;

  const b = await criarUsuario();
  idUsuarioB = b.id;
  usuarioB = b.client;
});

afterAll(async () => {
  if (idUsuarioA) await admin.auth.admin.deleteUser(idUsuarioA);
  if (idUsuarioB) await admin.auth.admin.deleteUser(idUsuarioB);
});
