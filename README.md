# Controle de Postes e Cruzetas

Sistema web corporativo para registrar, consultar e consolidar a contagem diária de postes e cruzetas em almoxarifados centrais e sub-bases de contratos logísticos.

Substitui o controle em papel e o envio de informações por WhatsApp por uma aplicação centralizada, com histórico imutável, permissões por perfil e relatórios exportáveis em Excel.

## Principais recursos

- Autenticação com cookie `HttpOnly`, senha protegida por bcrypt e bloqueio de usuários desativados.
- Perfis **Administrador** e **Usuário comum**, com permissões separadas para consultar e exportar relatórios.
- Dashboard com indicadores reais do banco, últimas contagens e atalhos.
- Contagem diária com seleção em cascata Região → Centro logístico → Cidade.
- Carregamento dinâmico de materiais ativos, organizados em Concreto/Fibra e Poste/Cruzeta.
- Validação de todos os campos e quantidades inteiras não negativas, aceitando zero.
- Proteção contra envio duplicado por `clientRequestId` idempotente.
- Histórico paginado com filtros por data, período, região, centro, cidade e responsável.
- Detalhes históricos com snapshots de localidades e materiais.
- Relatório consolidado por Centro logístico → Cidade → Contagem → Materiais.
- Exportação `.xlsx` com abas **Resumo** e **Dados Detalhados**, respeitando todos os filtros.
- Administração de materiais, regiões, centros, cidades e usuários.
- Modo claro e escuro com preferência persistida.
- Layout responsivo, incluindo a tela de contagem otimizada para celular.
- Documentação de instalação, API, backup, restauração e manutenção.

## Tecnologias

| Camada | Tecnologia |
|---|---|
| Frontend | React 19, Vite 8, React Router 7, CSS3, Axios, Lucide |
| Backend | Node.js, Express 4, JavaScript ESM, Zod |
| Banco | PostgreSQL, Neon Database, Prisma ORM 6 |
| Segurança | JWT em cookie HttpOnly, bcrypt, Helmet, CORS, rate limit, validação server-side |
| Excel | ExcelJS |
| Testes | Node Test Runner (integração da API) |
| Versionamento | Git e GitHub |

## Estrutura

```text
controle-postes-cruzetas/
├── frontend/               # React + Vite
│   ├── public/
│   ├── src/
│   │   ├── components/     # componentes reutilizáveis
│   │   ├── contexts/       # autenticação, tema e notificações
│   │   ├── layouts/        # sidebar e topbar responsivas
│   │   ├── pages/          # login, dashboard, contagem, histórico, relatório, administração
│   │   ├── routes/         # rotas e guards
│   │   ├── services/       # cliente HTTP e serviços por domínio
│   │   ├── styles/         # design system, temas e responsividade
│   │   └── utils/
│   └── package.json
├── backend/
│   ├── prisma/
│   │   ├── migrations/
│   │   ├── schema.prisma
│   │   └── seed.js
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middlewares/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── validators/
│   │   ├── utils/
│   │   ├── app.js
│   │   └── server.js
│   ├── tests/
│   └── package.json
├── docs/
│   ├── API.md
│   ├── ARQUITETURA.md
│   └── INSTALACAO.md
├── scripts/
├── vercel.json             # Vercel Services: frontend + backend
├── .env.example
├── .vercelignore
├── .gitignore
└── package.json
```

## Requisitos

- Node.js **20.19 ou superior** (recomendado Node 22/24 LTS).
- npm 10 ou superior.
- PostgreSQL 15 ou superior, local ou no Neon.
- Git.
- VS Code (recomendado).

## Início rápido

### 1. Instalar dependências

```bash
npm install
```

### 2. Configurar variáveis

Windows PowerShell:

```powershell
Copy-Item backend\.env.example backend\.env
Copy-Item frontend\.env.example frontend\.env
```

Linux/macOS:

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Edite `backend/.env` com a `DATABASE_URL` do Neon ou de um PostgreSQL local, um `JWT_SECRET` forte e os dados do primeiro administrador.

Gere uma chave JWT:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

### 3. Preparar o banco

```bash
npm run db:generate
npm run db:deploy
npm run db:seed
```

O seed é idempotente: cria os 15 materiais iniciais e o primeiro administrador apenas se ainda não existirem, sem sobrescrever cadastros já ajustados.

### 4. Executar

```bash
npm run dev
```

- Frontend: `http://localhost:5173`
- API: `http://localhost:4000`
- Health check: `http://localhost:4000/api/health`

Entre com o e-mail e senha definidos em `SEED_ADMIN_EMAIL` e `SEED_ADMIN_PASSWORD`. Troque a senha inicial em **Configurações** após o primeiro acesso.

### 5. Produção

```bash
npm run build
npm start
```

O Express serve o build do frontend e a API na mesma origem, na porta definida em `PORT`. Configure HTTPS, `COOKIE_SECURE=true`, `APP_URL` e `FRONTEND_URL` com o domínio real.

Em instalações de produção com `NODE_ENV=production`, use `npm ci --include=dev` para que Vite e Prisma CLI estejam disponíveis durante build e migrations.

### Vercel Services

O repositório inclui [`vercel.json`](vercel.json) com duas services no mesmo projeto:

- `frontend` (Vite) exposta em `/` e nas rotas da SPA.
- `backend` (Express) exposta em `/api/(.*)`.

O navegador continua chamando a API por `/api`, no mesmo domínio; por isso **não há binding** entre as services. Bindings seriam necessários apenas para chamadas server-to-server.

O entrypoint serverless do backend é [`backend/src/index.js`](backend/src/index.js). O servidor local continua usando `backend/src/server.js`.

Consulte [docs/VERCEL.md](docs/VERCEL.md) para variáveis de ambiente, Neon pooled/direct, migrations, domínio e checklist de deploy.

## Variáveis de ambiente

### Backend (`backend/.env`)

| Variável | Obrigatória | Descrição |
|---|---|---|
| `DATABASE_URL` | Sim | Connection string PostgreSQL/Neon. Use `sslmode=require` no Neon. |
| `JWT_SECRET` | Sim | Chave aleatória com pelo menos 32 caracteres. |
| `JWT_EXPIRES_IN` | Não | Validade da sessão, padrão `8h`. |
| `NODE_ENV` | Não | `development`, `test` ou `production`. |
| `PORT` | Não | Porta da API, padrão `4000`. |
| `APP_URL` | Produção | URL pública do sistema. |
| `FRONTEND_URL` | Não | Origem permitida em desenvolvimento. |
| `APP_TIMEZONE` | Não | Fuso usado para “contagens hoje”, padrão `America/Sao_Paulo`. |
| `COOKIE_SECURE` | Produção | `true` quando servido por HTTPS. |
| `SEED_ADMIN_NAME` | Não | Nome do administrador inicial. |
| `SEED_ADMIN_EMAIL` | Não | E-mail do administrador inicial. |
| `SEED_ADMIN_PASSWORD` | Não | Senha do administrador inicial (mínimo 10 caracteres). |

### Frontend (`frontend/.env`)

| Variável | Descrição |
|---|---|
| `VITE_API_URL` | Vazio em desenvolvimento (proxy do Vite), em produção servida pelo Express e na Vercel. **Não configure na Vercel**: a SPA usa `/api` pelo rewrite do mesmo domínio. |

Nunca versione arquivos `.env` nem connection strings.

## Scripts npm

| Comando | Função |
|---|---|
| `npm run dev` | Sobe API e frontend simultaneamente. |
| `npm run dev:backend` | Sobe apenas a API com nodemon. |
| `npm run dev:frontend` | Sobe apenas o Vite. |
| `npm run build` | Gera o build de produção do frontend. |
| `npm start` | Inicia a API e serve o build do frontend. |
| `npm run db:generate` | Gera o Prisma Client. |
| `npm run db:migrate` | Cria/aplica migrations em desenvolvimento. |
| `npm run db:deploy` | Aplica migrations pendentes (recomendado para Neon/produção). |
| `npm run db:seed` | Executa o seed idempotente. |
| `npm run db:reset` | Recria o banco local e aplica seed (destrutivo). |
| `npm run test:api` | Executa a suíte de integração da API. |

## Testes

A suíte cobre login/logout, bloqueio de usuário, permissões administrativas, CRUD logístico, validações de contagem, snapshots, idempotência, filtros, relatório, dashboard e geração real do Excel.

```bash
npm run test:api
```

Os testes usam `backend/.env.test` e um banco PostgreSQL separado. Consulte [docs/INSTALACAO.md](docs/INSTALACAO.md#testes-automatizados) para preparar o banco de testes.

## Segurança

- Senhas nunca são retornadas pela API e são armazenadas com bcrypt (12 rounds).
- JWT em cookie `HttpOnly` e `SameSite=Lax`; logout remove o cookie.
- Verificação de `Origin` em requisições de escrita.
- Rotas e endpoints administrativos protegidos por perfil.
- Usuários desativados perdem acesso imediatamente.
- Helmet com CSP, HSTS em produção e cabeçalhos de proteção.
- CORS restrito às origens configuradas.
- Rate limit global e limite específico no login.
- Zod no backend; nenhuma regra de negócio depende apenas do frontend.
- Histórico imutável e snapshots de materiais/localidades.
- Nenhuma credencial versionada.

## Git e GitHub

```bash
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin URL_DO_REPOSITORIO
git push -u origin main
```

Commits posteriores:

```bash
git status
git add .
git commit -m "feat: descreve a alteração"
git push
```

Sugestão de padrão: `feat:`, `fix:`, `docs:`, `test:`, `refactor:`, `chore:`.

O `.gitignore` já exclui `node_modules`, `.env`, builds, logs, banco local e arquivos temporários.

## Backup

O Neon oferece backup e restauração pelo painel. Para um dump local com PostgreSQL instalado:

```powershell
$env:DATABASE_URL = "postgresql://usuario:senha@host/banco?sslmode=require"
.\scripts\backup.ps1
```

Restauração:

```powershell
$env:DATABASE_URL = "postgresql://usuario:senha@host/banco_novo?sslmode=require"
.\scripts\restore.ps1 -File ".\backups\arquivo.dump"
```

Prefira restaurar em banco ou branch novo. Veja [scripts/README.md](scripts/README.md).

## Documentação

- [Arquitetura, modelagem e plano](docs/ARQUITETURA.md)
- [Instalação passo a passo](docs/INSTALACAO.md)
- [API REST](docs/API.md)
- [Deploy na Vercel](docs/VERCEL.md)
- [Backup e restauração](scripts/README.md)

## Escopo e próximas evoluções

Implementado conforme o escopo funcional: cadastros dinâmicos, contagem, histórico, relatório, Excel, permissões e temas.

Melhorias futuras possíveis, fora do escopo atual:

- Recuperação de senha por e-mail.
- Exportação PDF do relatório.
- Auditoria detalhada de alterações administrativas.
- Notificações de contagens pendentes por centro/cidade.
- Integração com Power BI por conexão direta ao PostgreSQL.
- Aplicativo PWA com suporte offline para canteiros sem sinal.

---

Projeto interno de gestão logística. Uso sujeito às políticas da organização.
