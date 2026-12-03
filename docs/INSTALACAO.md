# Instalação e operação

Este guia leva uma pessoa com conhecimentos básicos de programação da instalação à operação do sistema, incluindo Neon, Prisma, testes, Git, backup e manutenção.

> **Importante:** nunca envie arquivos `.env`, senhas ou connection strings para o Git, para o WhatsApp ou para documentos compartilhados.

## Sumário

1. [Visão geral](#1-visão-geral)
2. [Instalar Node.js](#2-instalar-nodejs)
3. [Instalar Git](#3-instalar-git)
4. [Instalar VS Code](#4-instalar-vs-code)
5. [Obter o projeto](#5-obter-o-projeto)
6. [Abrir no VS Code](#6-abrir-no-vs-code)
7. [Instalar dependências](#7-instalar-dependências)
8. [Criar o projeto no Neon](#8-criar-o-projeto-no-neon)
9. [Copiar a connection string](#9-copiar-a-connection-string)
10. [Configurar o backend](#10-configurar-o-backend)
11. [Configurar o frontend](#11-configurar-o-frontend)
12. [Entender todas as variáveis](#12-entender-todas-as-variáveis)
13. [Configurar o Prisma](#13-configurar-o-prisma)
14. [Executar as migrations](#14-executar-as-migrations)
15. [Executar o seed](#15-executar-o-seed)
16. [Criar o primeiro administrador](#16-criar-o-primeiro-administrador)
17. [Iniciar backend e frontend](#17-iniciar-backend-e-frontend)
18. [Acessar o sistema](#18-acessar-o-sistema)
19. [Conhecer as telas](#19-conhecer-as-telas)
20. [Parar e reiniciar](#20-parar-e-reiniciar)
21. [Executar os testes](#21-executar-os-testes)
22. [Gerar build de produção](#22-gerar-build-de-produção)
23. [Publicar em produção](#23-publicar-em-produção)
24. [Solução de problemas](#24-solução-de-problemas)
25. [Git e GitHub](#25-git-e-github)
26. [Atualizar o sistema](#26-atualizar-o-sistema)
27. [Backup do banco](#27-backup-do-banco)
28. [Restaurar backup](#28-restaurar-backup)
29. [Manter o projeto organizado](#29-manter-o-projeto-organizado)
30. [Checklist final](#30-checklist-final)

---

## 1. Visão geral

O projeto é um monorepo com:

- `frontend`: aplicação React servida pelo Vite em desenvolvimento ou pelo Express em produção.
- `backend`: API REST Express com Prisma e PostgreSQL.
- `docs`: documentação.
- `scripts`: backup e restauração em Windows.

Em desenvolvimento, o Vite encaminha chamadas `/api` para `http://localhost:4000`. Em produção, o Express serve o build do frontend e a API na mesma origem.

## 2. Instalar Node.js

1. Acesse <https://nodejs.org>.
2. Baixe a versão **LTS** (Node 22 ou superior; o projeto exige 20.19+).
3. Execute o instalador e mantenha a opção de adicionar ao `PATH`.
4. Abra um terminal novo e confirme:

```bash
node --version
npm --version
```

Exemplo de saída aceitável:

```text
v24.20.0
11.19.0
```

Se `node` não for reconhecido, feche e abra o terminal novamente. Em último caso, reinstale marcando a opção de `PATH`.

## 3. Instalar Git

1. Acesse <https://git-scm.com/downloads>.
2. Baixe o instalador do seu sistema.
3. No Windows, mantenha as opções padrão (Git Bash, linha de comando e credenciais).
4. Confirme:

```bash
git --version
```

Configure nome e e-mail usados nos commits:

```bash
git config --global user.name "Seu Nome"
git config --global user.email "seu.email@empresa.com"
```

## 4. Instalar VS Code

1. Acesse <https://code.visualstudio.com>.
2. Instale a versão para seu sistema.
3. Extensões recomendadas:
   - **Prisma** (`Prisma.prisma`)
   - **ESLint** (opcional)
   - **GitLens** (opcional)
   - **Prettier** (opcional)

O projeto não depende de extensões para funcionar.

## 5. Obter o projeto

Se o projeto estiver no GitHub:

```bash
git clone URL_DO_REPOSITORIO
cd controle-postes-cruzetas
```

Se foi entregue em uma pasta compactada, extraia e abra a pasta raiz que contém `package.json`, `frontend` e `backend`.

Confirme que você está na raiz correta:

```bash
pwd
```

No Windows PowerShell, `Get-Location` também funciona.

## 6. Abrir no VS Code

Na pasta raiz:

```bash
code .
```

Ou abra o VS Code e use **Arquivo → Abrir Pasta**.

Abra o terminal integrado em **Terminal → Novo Terminal**. Todos os comandos deste guia partem da raiz do projeto, salvo indicação diferente.

## 7. Instalar dependências

```bash
npm install
```

O projeto usa npm workspaces; uma única instalação cobre frontend e backend.

Se houver erro de permissão em scripts nativos no Windows, execute o terminal como administrador ou libere a pasta para o usuário. O `bcrypt` possui binário pré-compilado para versões comuns do Node.

Em seguida, gere o Prisma Client:

```bash
npm run db:generate
```

## 8. Criar o projeto no Neon

1. Acesse <https://console.neon.tech>.
2. Crie uma conta ou entre com GitHub.
3. Clique em **New Project**.
4. Escolha um nome, por exemplo `controle-postes-cruzetas`.
5. Escolha a região mais próxima dos usuários (por exemplo, `AWS São Paulo` se disponível).
6. Selecione a versão do PostgreSQL indicada pelo Neon.
7. Confirme a criação.
8. O Neon criará um banco padrão (`neondb`) e uma role de aplicação.
9. Guarde a senha da role; ela aparece na connection string.

Para este sistema, um único banco PostgreSQL é suficiente. Não é necessário criar schemas separados para desenvolvimento e produção; use projetos ou branches diferentes do Neon.

### Alternativa local (sem Neon)

Se preferir desenvolver localmente, instale PostgreSQL 15+ e crie um banco:

```sql
CREATE DATABASE controle_postes;
```

Use uma destas connection strings:

```text
postgresql://postgres:senha@localhost:5432/controle_postes?schema=public
```

O código é o mesmo; apenas a `DATABASE_URL` muda.

## 9. Copiar a connection string

No painel do Neon:

1. Abra o projeto.
2. Clique em **Connect**.
3. Selecione a branch principal.
4. Escolha **Prisma** ou **Connection string**.
5. Prefira a **conexão direta** (Direct connection) para migrations.
6. Copie a string completa, incluindo `sslmode=require`.

Exemplo de formato:

```text
postgresql://usuario:senha@ep-xxxxx.us-east-2.aws.neon.tech/neondb?sslmode=require
```

Se a senha tiver caracteres especiais (`@`, `#`, `/`, `:`), use a versão codificada para URL fornecida pelo Neon ou faça a codificação percentual.

Nunca cole essa string em arquivos versionados.

## 10. Configurar o backend

Windows PowerShell:

```powershell
Copy-Item backend\.env.example backend\.env
```

Linux/macOS:

```bash
cp backend/.env.example backend/.env
```

Abra `backend/.env` e preencha:

```env
NODE_ENV=development
PORT=4000
APP_URL=http://localhost:4000
FRONTEND_URL=http://localhost:5173
APP_TIMEZONE=America/Sao_Paulo

DATABASE_URL="postgresql://usuario:senha@host/neondb?sslmode=require"

JWT_SECRET="uma-chave-aleatoria-longa"
JWT_EXPIRES_IN=8h
COOKIE_SECURE=false

SEED_ADMIN_NAME="Administrador"
SEED_ADMIN_EMAIL="admin@empresa.com"
SEED_ADMIN_PASSWORD="TroqueEstaSenha@123"
```

Gere o segredo JWT com:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Use um valor diferente para cada ambiente.

## 11. Configurar o frontend

Windows:

```powershell
Copy-Item frontend\.env.example frontend\.env
```

Linux/macOS:

```bash
cp frontend/.env.example frontend/.env
```

Conteúdo recomendado:

```env
VITE_API_URL=
```

Com vazio, o frontend usa `/api` e o proxy do Vite em desenvolvimento, ou a própria origem do Express em produção.

Só preencha `VITE_API_URL` se a API estiver publicada em outro domínio, por exemplo:

```env
VITE_API_URL=https://api.suaempresa.com/api
```

Nesse caso, configure corretamente `FRONTEND_URL`, `APP_URL`, CORS e cookies no backend, com HTTPS.

## 12. Entender todas as variáveis

### `DATABASE_URL`

Obrigatória. Connection string do PostgreSQL/Neon. Inclua `sslmode=require` para o Neon.

### `JWT_SECRET`

Obrigatória. Chave usada para assinar a sessão. Deve ter no mínimo 32 caracteres; recomenda-se 96 caracteres hexadecimais. Se trocar a chave, todas as sessões existentes serão invalidadas.

### `JWT_EXPIRES_IN`

Duração da sessão. Aceita formatos como `30m`, `8h`, `7d`. A sessão também expira no navegador pelo cookie.

### `NODE_ENV`

- `development`: logs detalhados e mensagens de erro de desenvolvimento.
- `test`: logs reduzidos e limites de requisição desativados.
- `production`: logs combinados, erros internos genéricos e HSTS.

### `PORT`

Porta HTTP da API. Padrão `4000`. Em produção, o proxy reverso deve encaminhar para ela.

### `APP_URL`

URL pública do sistema em produção. Exemplo: `https://controle.suaempresa.com`. Também é usada na verificação de origem.

### `FRONTEND_URL`

URL do frontend em desenvolvimento. Padrão `http://localhost:5173`. Em produção na mesma origem, mantenha a URL pública.

### `APP_TIMEZONE`

Fuso usado no cálculo de “contagens de hoje”. Padrão `America/Sao_Paulo`.

### `COOKIE_SECURE`

`false` em HTTP local. **`true` em produção com HTTPS.** Com HTTPS e `false`, o cookie fica menos protegido; com HTTP e `true`, o navegador não envia o cookie.

### `SEED_ADMIN_NAME`, `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`

Dados usados pelo seed para criar o primeiro administrador, somente se o e-mail ainda não existir. A senha deve ter pelo menos 10 caracteres; use letras, números e símbolos.

## 13. Configurar o Prisma

O Prisma já está configurado em:

- `backend/prisma/schema.prisma`
- `backend/prisma/migrations/`
- `backend/prisma/seed.js`

Com `backend/.env` preenchido:

```bash
npm run db:generate
```

Esse comando gera o cliente tipado a partir do schema.

Para inspecionar o banco visualmente em desenvolvimento:

```bash
cd backend
npx prisma studio
```

O Prisma Studio abre uma interface local. Não o exponha publicamente.

## 14. Executar as migrations

A migration inicial já está no repositório. Para aplicá-la no Neon ou em um banco novo:

```bash
npm run db:deploy
```

Esse é o comando recomendado para Neon e produção. Ele aplica apenas migrations pendentes.

Para criar uma **nova** migration durante o desenvolvimento local:

```bash
cd backend
npx prisma migrate dev --name nome_da_alteracao
```

Boas práticas:

- Crie e teste migrations em PostgreSQL local.
- Versione a pasta `backend/prisma/migrations`.
- Aplique em Neon com `npm run db:deploy`.
- Nunca execute `prisma migrate reset` no Neon de produção: ele apaga os dados.
- Em caso de divergência, não edite o banco manualmente sem avaliar; consulte a seção de problemas.

## 15. Executar o seed

```bash
npm run db:seed
```

O seed:

- cria os 15 materiais iniciais;
- não duplica materiais já existentes;
- não sobrescreve correções feitas pelo administrador;
- cria o administrador inicial se o e-mail ainda não existir.

Saída esperada na primeira execução:

```text
Materiais: 15 criado(s), 0 preservado(s).
Administrador criado: admin@empresa.com
```

Em execuções seguintes:

```text
Materiais: 0 criado(s), 15 preservado(s).
Administrador: admin@empresa.com já existe; nenhuma alteração feita.
```

## 16. Criar o primeiro administrador

O seed usa as variáveis `SEED_ADMIN_*`.

1. Edite `backend/.env`.
2. Defina nome, e-mail e senha.
3. Execute:

```bash
npm run db:seed
```

Se o administrador não for criado:

- Confirme que `SEED_ADMIN_PASSWORD` está definida e tem pelo menos 10 caracteres.
- Verifique se o e-mail já existe com outro perfil. O seed não promove um usuário existente.
- Para corrigir um e-mail já existente, entre com outro administrador e edite o usuário pela tela **Usuários**.

Depois do primeiro acesso, altere a senha em **Configurações → Alterar senha**.

## 17. Iniciar backend e frontend

Na raiz:

```bash
npm run dev
```

Saída esperada:

```text
[API] Controle de Postes e Cruzetas — API
[API] Endereço: http://localhost:4000
[WEB] VITE ready
[WEB] Local: http://localhost:5173
```

Para subir separadamente:

```bash
npm run dev:backend
npm run dev:frontend
```

Em outro terminal, confirme a API:

```bash
curl http://localhost:4000/api/health
```

Ou abra no navegador: <http://localhost:4000/api/health>.

## 18. Acessar o sistema

Abra <http://localhost:5173>.

Entre com o e-mail e senha do administrador definidos no seed.

Fluxo recomendado no primeiro uso:

1. Acesse **Configurações** e altere a senha inicial.
2. Cadastre **Regiões**.
3. Cadastre **Centros logísticos** vinculados às regiões.
4. Cadastre **Cidades** vinculadas aos centros.
5. Revise **Materiais** e ajuste códigos/descrições se necessário.
6. Crie usuários comuns em **Usuários**.
7. Registre a primeira contagem.
8. Consulte o histórico e gere o relatório.

## 19. Conhecer as telas

| Menu | Função |
|---|---|
| Dashboard | Indicadores, últimas contagens e atalhos. |
| Nova contagem | Registro diário por região, centro, cidade, data e responsável. |
| Histórico de contagens | Consulta paginada com filtros e detalhes. |
| Relatório de histórico | Consolidação por centro/cidade/contagem e exportação Excel. |
| Materiais | Catálogo administrativo de postes e cruzetas. |
| Regiões e centros | Estrutura logística. |
| Cidades | Cidades vinculadas aos centros. |
| Usuários | Perfis, permissões e status. |
| Configurações | Tema claro/escuro e troca de senha. |

O menu administrativo só aparece para administradores.

## 20. Parar e reiniciar

Para parar, pressione `Ctrl + C` no terminal do `npm run dev`. Se houver dois processos em terminais separados, pare ambos.

Para reiniciar:

```bash
npm run dev
```

Se a porta estiver ocupada, encerre o processo antigo. No Windows:

```powershell
Get-NetTCPConnection -LocalPort 4000
Stop-Process -Id PROCESSO_ID
```

Repita para a porta 5173. Tenha certeza de que o processo pertence ao projeto antes de encerrá-lo.

## 21. Executar os testes

### Preparar o banco de testes

Crie um banco separado. Nunca use o banco de produção.

```sql
CREATE DATABASE controle_postes_test;
```

Copie o exemplo:

```powershell
Copy-Item backend\.env.test.example backend\.env.test
```

Edite a `DATABASE_URL` para o banco de testes. Em seguida, aplique migration e seed com essa URL:

```powershell
cd backend
$env:DATABASE_URL = "postgresql://postgres:senha@localhost:5432/controle_postes_test?schema=public"
$env:SEED_ADMIN_NAME = "Admin Teste"
$env:SEED_ADMIN_EMAIL = "admin@teste.local"
$env:SEED_ADMIN_PASSWORD = "Teste@12345"
npx prisma migrate deploy
npx prisma db seed
cd ..
```

Linux/macOS:

```bash
cd backend
export DATABASE_URL="postgresql://postgres:senha@localhost:5432/controle_postes_test?schema=public"
npx prisma migrate deploy
npx prisma db seed
cd ..
```

Execute a suíte:

```bash
npm run test:api
```

Os testes limpam os dados operacionais do banco de teste no início. Não aponte `.env.test` para produção ou desenvolvimento.

A suíte valida:

- login, logout e sessão;
- bloqueio de usuário desativado;
- permissões administrativas e de relatório;
- CRUD de região, centro, cidade, material e usuário;
- validação de vínculos e quantidades;
- idempotência de contagem;
- snapshots históricos;
- filtros e paginação;
- relatório e dashboard;
- arquivo `.xlsx` real com duas abas, filtros e formatação.

## 22. Gerar build de produção

```bash
npm run build
```

O build é gravado em `frontend/dist`. Em seguida:

```bash
npm start
```

O Express serve o frontend e a API em `http://localhost:4000` (ou na porta configurada).

Variáveis recomendadas em produção:

```env
NODE_ENV=production
PORT=4000
APP_URL=https://controle.suaempresa.com
FRONTEND_URL=https://controle.suaempresa.com
COOKIE_SECURE=true
```

Use HTTPS obrigatoriamente.

## 23. Publicar em produção

Opções comuns:

- VPS Linux com Node.js + proxy reverso Nginx.
- Plataforma PaaS compatível com Node.js e processo persistente.
- Container gerenciado, desde que o build e as variáveis sejam configurados.

Passos gerais:

1. Provisione PostgreSQL no Neon.
2. Configure as variáveis de ambiente no servidor/plataforma.
3. Execute `npm ci --include=dev` (o build e as migrations usam ferramentas de desenvolvimento).
4. Execute `npm run db:generate`.
5. Execute `npm run db:deploy`.
6. Execute `npm run db:seed` uma única vez para criar o administrador inicial.
7. Execute `npm run build`.
8. Inicie com `npm start`.
9. Configure HTTPS e proxy reverso.
10. Teste login, contagem, relatório e download do Excel.

Não use `npm run dev` em produção.

Se usar Nginx, encaminhe o domínio para `http://127.0.0.1:4000` e preserve os cabeçalhos `Host`, `X-Forwarded-For` e `X-Forwarded-Proto`. O Express está configurado com `trust proxy` para funcionar atrás de um proxy confiável.

### Vercel Services

O projeto também inclui [`vercel.json`](../vercel.json) para deploy como **um projeto com duas services**:

- `frontend` (Vite) em `/`;
- `backend` (Express) em `/api/(.*)`.

O navegador chama `/api` no mesmo domínio; não há binding entre services. O backend serverless usa [`backend/src/index.js`](../backend/src/index.js).

Variáveis mínimas na Vercel:

```env
DATABASE_URL=postgresql://...pooled...neon.tech/neondb?sslmode=require
JWT_SECRET=...
APP_URL=https://seu-dominio.vercel.app
FRONTEND_URL=https://seu-dominio.vercel.app
COOKIE_SECURE=true
APP_TIMEZONE=America/Sao_Paulo
```

Não defina `VITE_API_URL` na Vercel. Migrations e seed devem rodar com a conexão **direta** do Neon, fora do build:

```bash
npm run db:deploy
npm run db:seed
```

Consulte o guia completo em [VERCEL.md](VERCEL.md).

## 24. Solução de problemas

### `node` ou `npm` não reconhecido

Feche e reabra o terminal. Reinstale o Node marcando a opção de adicionar ao PATH.

### `EADDRINUSE` / porta em uso

Descubra o processo e encerre-o:

```powershell
Get-NetTCPConnection -LocalPort 4000
Stop-Process -Id PROCESSO_ID
```

### `Can't reach database server` / `P1001`

- Confirme a connection string.
- Verifique se o projeto Neon está ativo.
- Confirme `sslmode=require`.
- Teste a conexão com `psql` ou pelo SQL Editor do Neon.
- Em redes corporativas, verifique bloqueios de saída.

### `SSL connection is required`

Adicione `?sslmode=require` à `DATABASE_URL` do Neon.

### `The table ... does not exist`

Execute:

```bash
npm run db:deploy
```

### `P3005: database is not empty`

O banco possui tabelas sem histórico de migrations. Não apague dados sem avaliar. Em um banco novo, use `prisma migrate deploy`. Em um banco de desenvolvimento descartável, `prisma migrate reset` pode ser usado, mas **nunca em produção**.

### Login retorna 200, mas a sessão não persiste

- Em produção, use HTTPS e `COOKIE_SECURE=true`.
- Garanta que frontend e API estão na mesma origem ou que `FRONTEND_URL`/`APP_URL` estão corretos.
- Verifique se o navegador não está bloqueando cookies.
- Atrás de proxy, confirme que `X-Forwarded-Proto` está sendo enviado.

### Erro de origem não autorizada (`403`)

O `Origin` da requisição não está em `FRONTEND_URL` ou `APP_URL`. Ajuste as variáveis e reinicie o backend.

### Seed não cria o administrador

- Defina `SEED_ADMIN_PASSWORD`.
- Verifique se o e-mail já existe.
- Confira a saída do comando.

### Esqueci a senha do administrador

Se houver outro administrador ativo, use **Usuários → Editar → Nova senha**.

Se não houver, um responsável técnico pode gerar um hash bcrypt e atualizar o banco com segurança, ou criar um usuário administrador temporário via script controlado. Não coloque senhas em texto puro no banco.

### Erro ao instalar `bcrypt`

- Use Node LTS.
- Remova `node_modules` e o lock, reinstale.
- No Windows, instale as Build Tools do Visual Studio se não houver binário pré-compilado para sua versão.

### Prisma Client desatualizado após `git pull`

```bash
npm install
npm run db:generate
npm run db:deploy
```

### Excel não baixa

- Confirme que o usuário tem `canViewReports` e `canExportReports`.
- Verifique se há registros para os filtros; o backend retorna `409 EMPTY_EXPORT`.
- Verifique bloqueios de download no navegador.
- Em produção, confirme que o proxy não remove `Content-Disposition`.

### Datas exibidas diferentes do esperado

As datas de contagem são gravadas como data sem horário (`DATE`). O horário de criação usa UTC e é exibido no fuso do navegador. O cálculo de “hoje” usa `APP_TIMEZONE`. Verifique essa variável.

## 25. Git e GitHub

### Primeiro envio

```bash
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin URL_DO_REPOSITORIO
git push -u origin main
```

Antes do commit, confirme que `.env`, `node_modules`, `dist` e `backups` não aparecem:

```bash
git status
```

### Commits posteriores

```bash
git status
git diff
git add .
git commit -m "feat: adiciona filtro por responsável"
git push
```

### Atualizar a partir do GitHub

```bash
git pull
npm install
npm run db:generate
npm run db:deploy
npm run build
```

Reinicie o processo da API após atualizar dependências ou código do backend.

### Conflitos

Não force push em branches compartilhadas. Resolva conflitos localmente, teste e só então envie. Nunca use `git add -f` para incluir `.env`.

## 26. Atualizar o sistema

Rotina segura:

1. Faça backup do banco.
2. Pare a aplicação.
3. Atualize o código (`git pull`).
4. Execute `npm ci --include=dev` (ou `npm install` em desenvolvimento).
5. Execute `npm run db:generate`.
6. Verifique novas migrations e execute `npm run db:deploy`.
7. Execute `npm run build`.
8. Inicie a aplicação.
9. Teste login, dashboard, contagem, histórico, relatório e Excel.

Não execute migrations destrutivas em produção sem backup e janela de manutenção.

## 27. Backup do banco

### Neon

O Neon oferece histórico e restauração pelo painel. Consulte a documentação oficial do Neon para o plano contratado. Crie branches de backup antes de alterações estruturais relevantes.

### Dump local

Com PostgreSQL instalado e `pg_dump` no PATH:

```powershell
$env:DATABASE_URL = "postgresql://usuario:senha@host/banco?sslmode=require"
.\scripts\backup.ps1
```

Ou diretamente:

```bash
pg_dump --dbname="CONNECTION_STRING" --format=custom --no-owner --file=backups/controle-postes.dump
```

Guarde os backups fora do repositório e proteja-os; eles contêm dados da operação.

## 28. Restaurar backup

Prefira um banco ou branch novo:

```powershell
$env:DATABASE_URL = "postgresql://usuario:senha@host/banco_novo?sslmode=require"
.\scripts\restore.ps1 -File ".\backups\controle-postes-20261201-230000.dump"
```

O script pede confirmação. A opção `-Force` remove a confirmação e deve ser usada com extremo cuidado.

Após restaurar:

```bash
npm run db:deploy
```

Teste o sistema e só então redirecione a aplicação para o banco restaurado. Não restaure por cima de produção sem autorização e backup adicional.

## 29. Manter o projeto organizado

- Mantenha `.env` apenas no ambiente local/servidor.
- Atualize `README.md` e `docs/` quando mudar comportamento.
- Crie migrations para toda alteração de schema; não altere o banco manualmente em produção.
- Preserve os snapshots históricos; não adicione exclusão física de contagens.
- Use commits pequenos e mensagens claras.
- Revise dependências periodicamente com `npm audit` e avalie os avisos.
- Faça backup antes de atualizações.
- Teste em banco separado.
- Não altere materiais já usados sem lembrar que o histórico preserva os dados antigos.
- Desative cadastros em vez de excluí-los.
- Monitore logs e o endpoint `/api/health`.

## 30. Checklist final

- [ ] Node e npm instalados.
- [ ] Projeto clonado/extraído.
- [ ] `npm install` concluído.
- [ ] Neon criado e connection string configurada.
- [ ] `JWT_SECRET` forte gerado.
- [ ] `npm run db:generate` executado.
- [ ] `npm run db:deploy` executado.
- [ ] `npm run db:seed` executado.
- [ ] Administrador inicial criado.
- [ ] Senha inicial alterada.
- [ ] `npm run dev` funcionando.
- [ ] Estrutura logística cadastrada.
- [ ] Materiais revisados.
- [ ] Usuários e permissões configurados.
- [ ] Primeira contagem registrada.
- [ ] Histórico e relatório testados.
- [ ] Excel baixado e aberto.
- [ ] Tema claro/escuro testado.
- [ ] Layout testado no celular.
- [ ] Backup configurado.
- [ ] Repositório Git com `.env` ignorado.
- [ ] Documentação revisada.
- [ ] Vercel: services `frontend` e `backend` publicadas nos rewrites corretos.
- [ ] Vercel: variáveis de ambiente e Neon configurados.
- [ ] Vercel: `/api/health` e recarga de rotas da SPA testados.
