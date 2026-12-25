import { supabase } from './supabase';

export async function obterNomeComercio(): Promise<string | null> {
  const { data, error } = await supabase.auth.getUser();
  if (error) throw error;
  const comercio = data.user.user_metadata?.comercio;
  return typeof comercio === 'string' && comercio.trim() ? comercio.trim() : null;
}

export async function salvarNomeComercio(comercio: string): Promise<void> {
  const { error } = await supabase.auth.updateUser({ data: { comercio } });
  if (error) throw error;
}

export async function sair(): Promise<void> {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}
