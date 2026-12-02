# Arquitetura e Plano de Implementação

## 1. Visão geral

O **Controle de Postes e Cruzetas** é um sistema web corporativo para registrar, consultar e consolidar as contagens diárias de materiais dos almoxarifados centrais e sub-bases. A solução substitui folhas de papel e mensagens de WhatsApp por uma aplicação centralizada, com histórico imutável e relatórios exportáveis.

A arquitetura é um **monorepo** com dois aplicativos:

- `frontend`: SPA React + Vite.
- `backend`: API REST Express + Prisma + PostgreSQL (Neon em produção).
- `docs`: documentação operacional e técnica.

Em desenvolvimento, o Vite faz proxy de `/api` para o Express. Em produção, o próprio Express serve o build do frontend, mantendo a aplicação em uma única origem — o que simplifica CORS, cookies e implantação.

```text
Navegador
   │  React SPA (Vite)
   │  HTTPS / JSON + cookie HttpOnly
   ▼
Express API REST
   │  middlewares: segurança, autenticação, autorização, validação, erros
   ▼
Prisma ORM
   ▼
PostgreSQL (Neon)
```

## 2. Decisões técnicas

| Área | Decisão | Justificativa |
|---|---|---|
| UI | React 19 + Vite 8 + React Router 7 | Stack solicitada, build rápido e rotas protegidas. |
| Estilos | CSS3 com design system em variáveis CSS | Sem dependência extra; temas claro/escuro e responsividade controlados. |
| API | Express 4.22 + JavaScript ESM | Estável, simples de manter e compatível com Node 24. |
| Validação | Zod 4 no backend + validação espelhada no frontend | Mensagens claras e regra de negócio garantida no servidor. |
| Banco | PostgreSQL + Prisma 6 + migrations | Modelo relacional, integridade e compatibilidade com Neon. |
| Autenticação | JWT assinado, entregue em cookie `HttpOnly`, `SameSite=Lax` | Evita expor token ao JavaScript; logout invalida o cookie. |
| Senhas | bcrypt (12 rounds) | Hash seguro com salt; nunca armazenar senha em texto puro. |
| Permissões | Perfil `ADMIN`/`USER` + permissões `canViewReports` e `canExportReports` | Admin gerencia tudo; usuário comum executa contagens e consulta conforme permissão. |
| Excel | ExcelJS no backend | Gera `.xlsx` real, com duas abas e formatação corporativa. |
| Datas | Datas de contagem em `DATE` (meia-noite UTC) + timestamps de auditoria | Evita deslocamento de fuso na data operacional. |
| Idempotência | `clientRequestId` único por envio | Impede duplicidade por clique duplo ou reenvio. |
| Histórico | Snapshots de região, centro, cidade e material em cada registro | Preserva o passado mesmo após edições/desativações. |

## 3. Estrutura de pastas

```text
controle-postes-cruzetas/
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/       # Button, Modal, DataTable, PageHeader, etc.
│   │   ├── layouts/          # AppLayout, AuthLayout
│   │   ├── pages/
│   │   │   ├── Login/
│   │   │   ├── Dashboard/
│   │   │   ├── Contagem/
│   │   │   ├── Historico/
│   │   │   ├── RelatorioHistorico/
│   │   │   └── Administracao/
│   │   ├── services/         # cliente HTTP e serviços de domínio
│   │   ├── contexts/         # Auth, Theme, Toast
│   │   ├── hooks/
│   │   ├── utils/            # formatação, validação, arquivos
│   │   ├── styles/           # tokens, base, componentes, páginas
│   │   ├── routes/
│   │   └── App.jsx
│   └── package.json
├── backend/
│   ├── src/
│   │   ├── config/           # env e Prisma Client
│   │   ├── controllers/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── middlewares/
│   │   ├── validators/
│   │   ├── utils/
│   │   └── server.js
│   ├── prisma/
│   │   ├── schema.prisma
│   │   ├── migrations/
│   │   └── seed.js
│   ├── tests/
│   └── package.json
├── docs/
│   ├── ARQUITETURA.md
│   └── INSTALACAO.md
├── scripts/
├── README.md
├── .gitignore
├── .env.example
└── package.json
```

## 4. Modelagem do banco

```mermaid
erDiagram
    USER ||--o{ COUNT : registra
    REGION ||--o{ LOGISTIC_CENTER : possui
    LOGISTIC_CENTER ||--o{ CITY : possui
    REGION ||--o{ COUNT : referencia
    LOGISTIC_CENTER ||--o{ COUNT : referencia
    CITY ||--o{ COUNT : referencia
    COUNT ||--|{ COUNT_ITEM : contem
    MATERIAL ||--o{ COUNT_ITEM : utilizado

    USER {
      uuid id PK
      string name
      string email UK
      string passwordHash
      enum role
      boolean active
      boolean canViewReports
      boolean canExportReports
      datetime createdAt
      datetime updatedAt
    }
    REGION {
      uuid id PK
      string name UK
      boolean active
      datetime createdAt
      datetime updatedAt
    }
    LOGISTIC_CENTER {
      uuid id PK
      string name
      uuid regionId FK
      boolean active
      datetime createdAt
      datetime updatedAt
    }
    CITY {
      uuid id PK
      string name
      uuid logisticCenterId FK
      boolean active
      datetime createdAt
      datetime updatedAt
    }
    MATERIAL {
      uuid id PK
      string code UK
      string description
      enum type
      enum category
      boolean active
      datetime createdAt
      datetime updatedAt
    }
    COUNT {
      uuid id PK
      uuid clientRequestId UK
      date countDate
      string responsible
      uuid regionId FK
      uuid logisticCenterId FK
      uuid cityId FK
      uuid createdById FK
      string regionNameSnapshot
      string logisticCenterNameSnapshot
      string cityNameSnapshot
      datetime createdAt
      datetime updatedAt
    }
    COUNT_ITEM {
      uuid id PK
      uuid countId FK
      uuid materialId FK
      string materialCodeSnapshot
      string materialDescriptionSnapshot
      enum materialTypeSnapshot
      enum materialCategorySnapshot
      int quantity
    }
```

### Restrições e índices

- `User.email`, `Region.name`, `Material.code`, `Count.clientRequestId` únicos.
- `LogisticCenter` único por `(regionId, name)`; `City` único por `(logisticCenterId, name)`.
- `CountItem` único por `(countId, materialId)` e com `CHECK (quantity >= 0)`.
- Índices de contagem: `countDate`, `regionId`, `logisticCenterId`, `cityId`, `responsible`, `createdAt`.
- Exclusões: `RESTRICT` para cadastros usados em contagens; desativação em vez de exclusão.
- Histórico imutável: não há endpoints de alteração/exclusão de contagens ou itens.

## 5. API REST

Prefixo: `/api`. Todas as rotas, exceto login e health, exigem sessão válida.

| Método | Rota | Perfil | Função |
|---|---|---|---|
| POST | `/auth/login` | público | Autenticar e emitir cookie. |
| POST | `/auth/logout` | autenticado | Limpar cookie. |
| GET | `/auth/me` | autenticado | Usuário atual e permissões. |
| GET/POST | `/users` | admin | Listar/criar usuários. |
| PUT | `/users/:id` | admin | Editar usuário/permissões. |
| PATCH | `/users/:id/status` | admin | Ativar/desativar. |
| GET/POST | `/regions` | autenticado/admin | Listar/criar regiões. |
| PUT | `/regions/:id` | admin | Editar. |
| PATCH | `/regions/:id/status` | admin | Ativar/desativar. |
| GET/POST | `/logistic-centers` | autenticado/admin | Listar (filtro `regionId`)/criar. |
| PUT | `/logistic-centers/:id` | admin | Editar. |
| PATCH | `/logistic-centers/:id/status` | admin | Ativar/desativar. |
| GET/POST | `/cities` | autenticado/admin | Listar (filtros `logisticCenterId`, `regionId`)/criar. |
| PUT | `/cities/:id` | admin | Editar. |
| PATCH | `/cities/:id/status` | admin | Ativar/desativar. |
| GET/POST | `/materials` | autenticado/admin | Listar (tipo/categoria)/criar. |
| PUT | `/materials/:id` | admin | Editar. |
| PATCH | `/materials/:id/status` | admin | Ativar/desativar. |
| POST | `/counts` | autenticado | Registrar contagem. |
| GET | `/counts` | autenticado | Histórico paginado e filtrado. |
| GET | `/counts/:id` | autenticado | Detalhes com itens. |
| GET | `/reports/history` | permissão de relatório | Relatório agrupado + indicadores. |
| GET | `/reports/history/export` | permissão de exportação | Excel com todos os registros filtrados. |
| GET | `/dashboard` | autenticado | Indicadores e últimas contagens. |

Formato de erro padrão:

```json
{ "error": { "message": "Mensagem para o usuário", "code": "VALIDATION_ERROR", "details": [] } }
```

## 6. Telas e componentes

- **Login**: e-mail, senha, feedback, tema.
- **Layout autenticado**: sidebar responsiva, topbar, alternância de tema, perfil, logout, menu mobile.
- **Dashboard**: 6 cards reais, últimas contagens, atalhos.
- **Nova Contagem**: identificação em cascata, responsável sugerido, 4 grupos de materiais, validação, estados de envio e sucesso, limpeza confirmada.
- **Histórico**: filtros combináveis, tabela paginada, detalhes por rota.
- **Relatório de Histórico**: filtros, resumo, agrupamento Centro → Cidade → Contagem → Materiais, exportação Excel, voltar ao início, estado vazio.
- **Administração**: materiais, regiões, centros, cidades e usuários, com modais de cadastro/edição e ativação.
- **Configurações**: preferências de tema e dados da conta.

Componentes reutilizáveis: `Button`, `Input`, `Select`, `Field`, `Modal`, `ConfirmDialog`, `Table`, `Badge`, `EmptyState`, `Loader`, `PageHeader`, `StatCard`, `Toast`, `Pagination`, `MaterialGroups`, `QuantityInput`.

## 7. Regras críticas implementadas no backend

1. Validação de todos os campos e das quantidades (inteiro ≥ 0).
2. Verificação de que o centro pertence à região e a cidade pertence ao centro.
3. Todos os materiais ativos devem estar presentes exatamente uma vez, sem itens desconhecidos/inativos.
4. Snapshots de localização e material gravados na transação.
5. Idempotência por `clientRequestId`.
6. Usuários desativados perdem acesso imediatamente na próxima requisição.
7. Usuário comum não acessa rotas administrativas nem altera histórico.
8. Filtros do relatório e da exportação usam exatamente a mesma consulta.
9. Datas de contagem normalizadas para `DATE` sem horário.
10. Erros de conexão/banco traduzidos em mensagens claras.

## 8. Plano de execução

1. Estrutura do monorepo, dependências, configuração e Git.
2. Schema Prisma, migration, restrições, seed de 15 materiais e admin inicial.
3. Backend: segurança, autenticação, cadastros, contagens, consultas, relatório e Excel.
4. Frontend: design system, contextos, rotas, layout, autenticação.
5. Páginas operacionais e administrativas.
6. Tema claro/escuro, responsividade, acessibilidade e estados.
7. Testes de integração da API, build do frontend e validação do Excel.
8. Documentação de instalação, operação, backup e manutenção.

## 9. Critérios de aceite

- Login/logout e permissões funcionando com bloqueio no servidor.
- CRUDs administrativos persistindo e refletindo imediatamente nos formulários.
- Contagem completa salva com snapshots e sem duplicidade.
- Histórico paginado, filtrável e imutável.
- Relatório agrupado e Excel com duas abas e todos os registros filtrados.
- Dashboard sem números fictícios.
- Layout utilizável em celular, com temas claro e escuro persistentes.
- Migrations e seed reproduzíveis; documentação permite instalação do zero.
