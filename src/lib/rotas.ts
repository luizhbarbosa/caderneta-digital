export type Rota =
  | { tela: 'clientes' }
  | { tela: 'cliente'; id: string }
  | { tela: 'ajustes' }
  | { tela: 'nao-encontrada' };

export function lerRotaHash(hash: string): Rota {
  const caminho = hash.replace(/^#/, '').replace(/\/$/, '') || '/clientes';
  if (caminho === '/clientes') return { tela: 'clientes' };
  if (caminho === '/ajustes') return { tela: 'ajustes' };

  const ficha = caminho.match(/^\/cliente\/([^/]+)$/);
  if (ficha) {
    try {
      const id = decodeURIComponent(ficha[1]);
      return id ? { tela: 'cliente', id } : { tela: 'nao-encontrada' };
    } catch {
      return { tela: 'nao-encontrada' };
    }
  }
  return { tela: 'nao-encontrada' };
}
