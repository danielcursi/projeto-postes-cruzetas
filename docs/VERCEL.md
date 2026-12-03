# Deploy na Vercel com Services

Este projeto está configurado como **um único projeto Vercel com duas services**:

| Service | Diretório | Framework | Entrada | Exposição pública |
|---|---|---|---|---|
| `backend` | `backend/` | Express | `src/index.js` | `/api/(.*)` |
| `frontend` | `frontend/` | Vite | build estático | `/(.*)` |

O domínio da Vercel é único. O navegador acessa a SPA em `/` e chama a API no mesmo domínio em `/api/...`. O rewrite da Vercel encaminha `/api/...` para a service Express, preservando o caminho original — por isso as rotas do backend continuam montadas em `/api`.

## Bindings

**Não há bindings neste projeto.**

O frontend é uma SPA estática: as chamadas para a API são feitas pelo navegador, usando a URL relativa `/api`. Bindings da Vercel só existem para chamadas **server-side** entre functions; uma SPA não consegue ler uma variável injetada por binding.

O backend também não chama o frontend. Portanto, não há chamada entre services que justifique um binding.

Se no futuro o frontend ganhar um backend-for-frontend (BFF) ou uma function server-side que precise chamar a API sem exposição pública, o binding deverá ser declarado **na service chamadora**:

```json
{
  "bindings": [
    {
      "type": "service",
      "service": "backend",
      "format": "url",
      "env": "BACKEND_INTERNAL_URL"
    }
  ]
}
```

Nesse cenário, o backend poderia deixar de ter rewrite público e a function usaria `process.env.BACKEND_INTERNAL_URL`. Esse não é o desenho atual.

## Configuração final

O arquivo [`vercel.json`](../vercel.json) contém:

```json
{
  "$schema": "https://openapi.vercel.sh/vercel.json",
  "services": {
    "backend": {
      "root": "backend",
      "framework": "express",
      "entrypoint": "src/index.js",
      "installCommand": "cd .. && npm ci --include=dev",
      "buildCommand": "npm run db:generate"
    },
    "frontend": {
      "root": "frontend",
      "framework": "vite",
      "installCommand": "cd .. && npm ci --include=dev",
      "buildCommand": "npm run build",
      "rewrites": [
        {
          "source": "/(.*)",
          "destination": "/index.html"
        }
      ]
    }
  },
  "rewrites": [
    {
      "source": "/api/(.*)",
      "destination": { "service": "backend" }
    },
    {
      "source": "/(.*)",
      "destination": { "service": "frontend" }
    }
  ]
}
```

O `installCommand` sobe um nível para a raiz do monorepo e usa o `package-lock.json` compartilhado. O backend executa `prisma generate` durante o build, incluindo o engine Linux `rhel-openssl-3.0.x` configurado no schema.

O rewrite interno da service `frontend` garante o fallback da SPA: recarregar `/historico` ou `/relatorio` entrega o `index.html` e o React Router assume a rota.

## Entrypoint serverless

O backend local continua sendo iniciado por `backend/src/server.js` (`npm run dev` e `npm start`).

Para a Vercel, foi criado [`backend/src/index.js`](../backend/src/index.js), que exporta o app Express como `default export` e **não** abre porta:

```js
import createApp from './app.js';

const app = createApp();

export default app;
```

A Vercel detecta esse arquivo como entrypoint da service Express.

## Variáveis de ambiente

Configure no projeto Vercel, em **Settings → Environment Variables**, para Production e Preview conforme o caso:

| Variável | Exemplo | Observação |
|---|---|---|
| `DATABASE_URL` | `postgresql://...-pooler...neon.tech/neondb?sslmode=require` | Use a conexão **pooled** do Neon em produção. |
| `JWT_SECRET` | chave aleatória longa | Obrigatória; mínimo 32 caracteres. |
| `APP_URL` | `https://controle.suaempresa.com` | URL pública do projeto/domínio. |
| `FRONTEND_URL` | `https://controle.suaempresa.com` | Mesma origem pública. |
| `COOKIE_SECURE` | `true` | Obrigatório em HTTPS. |
| `APP_TIMEZONE` | `America/Sao_Paulo` | Fuso de “contagens hoje”. |
| `JWT_EXPIRES_IN` | `8h` | Opcional. |

Regras importantes:

- **Não configure `VITE_API_URL`** na Vercel. O frontend deve compilar com `/api`, que é resolvido pelo rewrite.
- Não configure `SEED_ADMIN_*` no runtime da Vercel; o seed deve ser executado de forma controlada, fora do build.
- Não configure `PORT`; a Vercel gerencia a porta das functions.
- Para previews, `VERCEL_URL`, `VERCEL_BRANCH_URL` e `VERCEL_PROJECT_PRODUCTION_URL` são considerados automaticamente pelo backend nas origens permitidas. Ainda assim, defina `APP_URL`/`FRONTEND_URL` para o domínio de produção.

O cookie de sessão é `HttpOnly`, `SameSite=Lax` e `Secure` em produção. Como frontend e API compartilham o mesmo domínio, o cookie funciona sem configuração de CORS entre domínios.

## Neon e migrations

Use duas connection strings do Neon:

1. **Pooled** — para `DATABASE_URL` na Vercel (runtime serverless).
2. **Direct** — para migrations e seed executados localmente/CI.

No painel do Neon, a opção de conexão com pooling normalmente contém `-pooler` no host. Copie a string completa, com `sslmode=require`.

Migrations e seed não rodam automaticamente no build da Vercel para evitar alterações de banco durante deploys. Execute localmente, apontando para o Neon:

```powershell
$env:DATABASE_URL = "postgresql://usuario:senha@host-direto.neon.tech/neondb?sslmode=require"
npm run db:deploy
```

Para criar o primeiro administrador:

```powershell
$env:SEED_ADMIN_NAME = "Administrador"
$env:SEED_ADMIN_EMAIL = "admin@suaempresa.com"
$env:SEED_ADMIN_PASSWORD = "UmaSenhaForte123"
npm run db:seed
```

Reinicie o deploy depois de configurar as variáveis.

## Passos de deploy

1. Envie o repositório para o GitHub.
2. Na Vercel, clique em **Add New → Project** e importe o repositório.
3. Mantenha o **Root Directory** na raiz do repositório; o `vercel.json` define as services.
4. Cadastre as variáveis de ambiente listadas acima.
5. Faça o primeiro deploy.
6. Aplique migrations/seed no Neon com a conexão direta.
7. Adicione o domínio final em **Settings → Domains**.
8. Atualize `APP_URL` e `FRONTEND_URL` com o domínio final e faça um novo deploy.
9. Verifique:
   - `https://SEU-DOMINIO/` abre a SPA.
   - `https://SEU-DOMINIO/api/health` retorna `database: "ok"`.
   - Login, contagem, relatório e download do Excel funcionam.
   - Recarregar uma rota interna, como `/historico`, não retorna 404.
10. Crie os cadastros reais na área administrativa.

## Desenvolvimento local com Vercel Services

Instale a CLI e execute:

```bash
npx vercel@latest dev --local
```

Ou, em versões que aceitam a forma curta:

```bash
npx vercel@latest dev -L
```

O comando sobe as services juntas, aplica os rewrites e injeta as variáveis de ambiente locais. A Vercel pode criar a pasta `.vercel/`, que está no `.gitignore`.

O fluxo normal do projeto continua disponível:

```bash
npm run dev
```

Nesse caso, o Vite usa o proxy local para `http://127.0.0.1:4000`.

## Limitações e cuidados

- **Services está em Beta** na Vercel.
- `express.static()` não serve arquivos estáticos na Vercel. Neste projeto, os arquivos do frontend são servidos pela service `frontend` (Vite), e o backend atende apenas a API.
- O sistema de arquivos das functions é efêmero. Não há upload de arquivos; o Excel é gerado em memória.
- Relatórios muito grandes podem esbarrar no tempo/limite de memória da function. Para volumes muito altos, considere processamento assíncrono ou exportação por streaming.
- O rate limit em memória é por instância de function. Para limite global distribuído, seria necessário um storage compartilhado (por exemplo, Vercel KV/Redis), o que não faz parte do escopo atual.
- Prisma usa o engine Linux `rhel-openssl-3.0.x`, incluído pelo `prisma generate` no build.
- O build não executa `prisma migrate deploy` nem seed automaticamente.

## Solução de problemas

### 404 em `/api/...`

Confirme que `vercel.json` tem o rewrite `/api/(.*)` antes do catch-all e que a service `backend` foi construída. Teste `/api/health`.

### 404 ao recarregar `/historico`

A service `frontend` precisa do fallback de SPA do framework Vite. Confirme que o build do frontend existe e que o catch-all aponta para `frontend`.

### Erro de origem não autorizada

Defina `APP_URL` e `FRONTEND_URL` com o domínio público. Em previews, as URLs `VERCEL_*` são adicionadas automaticamente, mas o domínio de produção deve estar explícito.

### Login não persiste o cookie

- Use HTTPS em produção.
- Defina `COOKIE_SECURE=true`.
- Mantenha frontend e API no mesmo domínio, via rewrites.
- Não configure `VITE_API_URL` para outro domínio sem ajustar cookies, CORS e `SameSite`.

### Prisma não encontra o engine

O build precisa executar `prisma generate`. O `vercel.json` já define `buildCommand: "npm run db:generate"` e o schema inclui `rhel-openssl-3.0.x`. Confirme também que `DATABASE_URL` está disponível no build/runtime.

### Build do monorepo falha por dependências

O `installCommand` usa `cd .. && npm ci --include=dev` para instalar a partir do lockfile da raiz. Confirme que o Root Directory do projeto está na raiz e que `package-lock.json` foi commitado.

### Função demora ou estoura o tempo no Excel

Reduza o período consultado, aplique filtros de centro/cidade ou avalie aumentar os limites de função no plano da Vercel.

## Referências oficiais

- [Vercel Services](https://vercel.com/docs/services)
- [Roteamento de Services](https://vercel.com/docs/services/routing)
- [Service bindings](https://vercel.com/docs/services/bindings)
- [Referência de configuração de service](https://vercel.com/docs/services/config-reference)
- [Express na Vercel](https://vercel.com/docs/frameworks/backend/express)
