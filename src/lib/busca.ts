import type { ClienteResumo } from './tipos';

function normalizarTexto(texto: string): string {
  return texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR').trim();
}

export function buscarClientes(clientes: ClienteResumo[], busca: string): ClienteResumo[] {
  const termo = normalizarTexto(busca);
  if (!termo) return clientes;
  return clientes.filter((cliente) => normalizarTexto(cliente.nome).includes(termo));
}
