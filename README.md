# NOIRX

Plataforma em desenvolvimento (Next.js + Supabase). Produção: https://noirx-two.vercel.app

## Rodar localmente

```bash
npm install
cp .env.example .env.local   # preencha URL e chave publicável do Supabase
npm run dev
```

## Banco de dados

A migração inicial fica em `supabase/migrations/` e deve ser aplicada no
SQL Editor do Supabase. Ela cria as tabelas `profiles`,
`age_verifications`, `content_series` e `episodes`, as políticas RLS, o
bucket privado `noirx-videos` e a função `noirx_connection_check`
(health check em `/api/health/supabase`).

## Autenticação

- Cadastro/login por e-mail e senha em `/entrar`, com confirmação de
  e-mail, reenvio de link e recuperação de senha (`/redefinir-senha`).
- Links de e-mail devem apontar para `/auth/confirm` com `token_hash`
  (funciona em qualquer navegador); `/auth/callback` trata o fluxo PKCE.
- No painel do Supabase (Authentication → URL Configuration), a Site URL
  é o domínio de produção e os Redirect URLs incluem `/auth/callback`.
- O catálogo só é liberado após verificação de idade independente
  aprovada; a declaração 18+ do cadastro não substitui essa etapa.
