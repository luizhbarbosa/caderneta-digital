# Caderneta Digital

Escopo em `docs/ESCOPO.md`; proposta de extensão em `docs/PROPOSTA_EXTENSAO_UFRB.md`.

## Pré-requisitos
Node.js 22+, Git e Docker (para o Supabase local).

## Primeira execução
```bash
git init
npm install
npx supabase init          # cria supabase/config.toml (mantém as migrations)
npx supabase start
npx supabase db reset
cp .env.example .env.local # preencha com: npx supabase status
npm run check
npm run dev
```
Depois: `git add . && git commit -m "setup inicial"`. O `package-lock.json` deve ser versionado.

## Agentes
- **Codex:** `npm i -g @openai/codex`, depois rode `codex` na raiz. Ele lê `AGENTS.md`.
- **Gemini:** em contas individuais, o Gemini CLI foi substituído pelo Antigravity CLI
  (https://antigravity.google). Rode `agy` na raiz; ele lê `AGENTS.md` e `GEMINI.md`.

Não rode os dois ao mesmo tempo na mesma pasta. Faça commit antes de trocar de agente.
Os prompts prontos estão em `docs/PROMPTS.md`.

## Scripts
| Comando | Função |
|---|---|
| `npm run dev` | servidor local |
| `npm test` | testes |
| `npm run check` | tipos, testes e build |
