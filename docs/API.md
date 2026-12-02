# API REST

Base local: `http://localhost:4000/api`

Em produção, a API é servida pelo mesmo domínio do frontend. Todas as respostas são JSON, exceto o download do Excel.

## Autenticação

O login grava um JWT em cookie `HttpOnly`, `SameSite=Lax`, com duração configurada em `JWT_EXPIRES_IN`. O navegador envia o cookie automaticamente; não é necessário armazenar token em `localStorage`.

Requisições também aceitam `Authorization: Bearer <token>`, útil apenas em integrações controladas.

### `POST /auth/login`

```json
{
  "email": "admin@empresa.com",
  "password": "SuaSenhaSegura123"
}
```

Resposta `200`:

```json
{
  "data": {
    "id": "uuid",
    "name": "Administrador",
    "email": "admin@empresa.com",
    "role": "ADMIN",
    "active": true,
    "canViewReports": true,
    "canExportReports": true
  },
  "message": "Login realizado com sucesso."
}
```

Erros: `401` para credenciais inválidas; `403` para usuário desativado; `429` após muitas tentativas.

### `POST /auth/logout`

Encerra a sessão removendo o cookie. Requer autenticação.

### `GET /auth/me`

Retorna o usuário autenticado e as permissões atuais. A cada requisição o backend relê o usuário no banco, portanto desativações e alterações de permissão passam a valer imediatamente.

### `POST /auth/change-password`

```json
{
  "currentPassword": "SenhaAtual123",
  "newPassword": "NovaSenha456"
}
```

A nova senha deve ter de 10 a 72 caracteres, com letras e números, e ser diferente da atual.

## Perfis e permissões

| Recurso | Administrador | Usuário comum |
|---|---|---|
| Contagens: criar/consultar | Sim | Sim |
| Histórico e detalhes | Sim | Sim |
| Relatórios | Sim | Se `canViewReports` |
| Excel | Sim | Se `canViewReports` **e** `canExportReports` |
| Cadastros e usuários | Sim | Não |
| Ativar/desativar qualquer cadastro | Sim | Não |

Regra de consistência: conceder exportação concede consulta; revogar consulta revoga exportação.

## Formato de erro

```json
{
  "error": {
    "message": "Mensagem legível para o usuário.",
    "code": "VALIDATION_ERROR",
    "details": [
      { "field": "responsible", "message": "Informe o responsável pela contagem." }
    ]
  }
}
```

Códigos HTTP usados: `400`, `401`, `403`, `404`, `409`, `413`, `422`, `429`, `500`, `503`.

## Saúde

### `GET /health`

Público. Verifica a conexão com o banco.

```json
{
  "status": "ok",
  "database": "ok",
  "timestamp": "2026-12-01T23:00:00.000Z",
  "version": "1.0.0"
}
```

## Usuários — somente administrador

| Método | Rota | Descrição |
|---|---|---|
| GET | `/users?search=texto` | Lista usuários. |
| POST | `/users` | Cria usuário. |
| PUT | `/users/:id` | Atualiza dados, perfil, status e permissões. |
| PATCH | `/users/:id/status` | Ativa/desativa com `{ "active": true }`. |

Payload de criação:

```json
{
  "name": "Maria Souza",
  "email": "maria@empresa.com",
  "password": "SenhaInicial123",
  "role": "USER",
  "active": true,
  "canViewReports": true,
  "canExportReports": false
}
```

Regras: e-mail único; não é possível desativar a própria conta, remover o próprio perfil de administrador ou deixar o sistema sem administrador ativo.

## Regiões

| Método | Rota | Permissão |
|---|---|---|
| GET | `/regions?includeInactive=true&search=` | Autenticado |
| POST | `/regions` | Administrador |
| PUT | `/regions/:id` | Administrador |
| PATCH | `/regions/:id/status` | Administrador |

`includeInactive` só tem efeito para administradores; usuários comuns recebem apenas registros ativos.

```json
{ "name": "Região Centro" }
```

## Centros logísticos

| Método | Rota | Permissão |
|---|---|---|
| GET | `/logistic-centers?regionId=&includeInactive=true` | Autenticado |
| POST | `/logistic-centers` | Administrador |
| PUT | `/logistic-centers/:id` | Administrador |
| PATCH | `/logistic-centers/:id/status` | Administrador |

```json
{ "name": "Iguatu", "regionId": "uuid-da-regiao" }
```

Nome único dentro da região. A resposta inclui `region` e contadores `_count.cities` e `_count.counts`.

## Cidades

| Método | Rota | Permissão |
|---|---|---|
| GET | `/cities?logisticCenterId=&regionId=&includeInactive=true` | Autenticado |
| POST | `/cities` | Administrador |
| PUT | `/cities/:id` | Administrador |
| PATCH | `/cities/:id/status` | Administrador |

```json
{ "name": "Acopiara", "logisticCenterId": "uuid-do-centro" }
```

Nome único dentro do centro logístico. A resposta inclui o centro e a região.

## Materiais

| Método | Rota | Permissão |
|---|---|---|
| GET | `/materials?type=CONCRETO&category=POSTE&includeInactive=true&search=` | Autenticado |
| POST | `/materials` | Administrador |
| PUT | `/materials/:id` | Administrador |
| PATCH | `/materials/:id/status` | Administrador |

```json
{
  "code": "231228",
  "description": "Poste 300/9",
  "type": "CONCRETO",
  "category": "POSTE"
}
```

`type`: `CONCRETO` ou `FIBRA`. `category`: `POSTE` ou `CRUZETA`. Código único, comparado sem diferenciar maiúsculas/minúsculas.

## Contagens

### `POST /counts`

Cria uma contagem imutável. Requer autenticação. Todos os materiais ativos no momento do envio devem comparecer **exatamente uma vez**.

```json
{
  "clientRequestId": "5e3f5b0e-...",
  "regionId": "uuid",
  "logisticCenterId": "uuid",
  "cityId": "uuid",
  "countDate": "2026-12-01",
  "responsible": "Carlos Almeida",
  "items": [
    { "materialId": "uuid", "quantity": 10 },
    { "materialId": "uuid", "quantity": 0 }
  ]
}
```

Regras:

- `clientRequestId` é um UUID gerado pelo frontend e único. Reenvios do mesmo usuário com o mesmo identificador retornam a contagem já criada com `duplicate: true` e HTTP `200`.
- Quantidade inteira entre 0 e 1.000.000.000.
- O centro precisa pertencer à região e a cidade ao centro.
- Região, centro, cidade e materiais precisam estar ativos.
- O backend grava snapshots de região, centro, cidade, código, descrição, tipo e categoria.
- Resposta de criação: HTTP `201` com `data` contendo a contagem completa.

### `GET /counts`

Histórico paginado, ordenado por data da contagem e data de registro decrescentes.

Parâmetros:

- `page` (padrão 1), `limit` (1 a 100, padrão 10)
- `date=AAAA-MM-DD` **ou** `startDate` / `endDate`
- `regionId`, `logisticCenterId`, `cityId`
- `responsible` (busca parcial sem diferenciar maiúsculas/minúsculas)

Resposta:

```json
{
  "data": [
    {
      "id": "uuid",
      "countDate": "2026-12-01",
      "responsible": "Carlos Almeida",
      "region": { "id": "uuid", "name": "Região Centro" },
      "logisticCenter": { "id": "uuid", "name": "Iguatu" },
      "city": { "id": "uuid", "name": "Iguatu" },
      "createdBy": { "id": "uuid", "name": "Administrador", "email": "..." },
      "itemsCount": 15,
      "createdAt": "2026-12-01T23:00:00.000Z"
    }
  ],
  "pagination": { "page": 1, "limit": 10, "total": 1, "totalPages": 1 }
}
```

### `GET /counts/:id`

Retorna a contagem com todos os itens e snapshots:

```json
{
  "data": {
    "id": "uuid",
    "countDate": "2026-12-01",
    "responsible": "Carlos Almeida",
    "items": [
      {
        "id": "uuid",
        "quantity": 10,
        "material": {
          "id": "uuid",
          "code": "231228",
          "description": "Poste 300/9",
          "type": "CONCRETO",
          "category": "POSTE"
        }
      }
    ]
  }
}
```

Não existem endpoints de edição ou exclusão de contagens.

## Relatórios

### `GET /reports/history`

Permissão: `canViewReports` ou administrador.

Parâmetros opcionais: `startDate`, `endDate`, `regionId`, `logisticCenterId`, `cityId`.

- Datas no formato `AAAA-MM-DD`.
- `startDate` não pode ser posterior a `endDate`.
- Todos os filtros são opcionais e combináveis.
- A resposta contém todos os registros correspondentes, organizados em memória por centro logístico (snapshot), cidade (snapshot), contagem e materiais.

Estrutura resumida:

```json
{
  "data": {
    "generatedAt": "2026-12-01T23:00:00.000Z",
    "filters": {
      "startDate": "2026-12-01",
      "endDate": "2026-12-03",
      "periodLabel": "01/12/2026 até 03/12/2026",
      "labels": { "region": "Todas", "logisticCenter": "Todos", "city": "Todas" }
    },
    "summary": {
      "totalCounts": 3,
      "totalCenters": 2,
      "totalCities": 3,
      "totalMaterials": 15,
      "totalUnits": 118
    },
    "groups": [
      {
        "id": "uuid-centro",
        "name": "Iguatu",
        "cities": [
          {
            "id": "uuid-cidade",
            "name": "Acopiara",
            "counts": [
              {
                "id": "uuid",
                "countDate": "2026-12-01",
                "responsible": "Maria Souza",
                "createdAt": "...",
                "items": {
                  "CONCRETO": { "POSTE": [], "CRUZETA": [] },
                  "FIBRA": { "POSTE": [], "CRUZETA": [] }
                },
                "groupTotals": {
                  "concretoPostes": { "items": 5, "units": 15 },
                  "concretoCruzetas": { "items": 3, "units": 5 },
                  "fibraPostes": { "items": 3, "units": 7 },
                  "fibraCruzetas": { "items": 4, "units": 4 },
                  "totalUnits": 31
                }
              }
            ]
          }
        ]
      }
    ]
  }
}
```

Se não houver registros, `summary` retorna zeros e `groups` retorna `[]`.

### `GET /reports/history/export`

Permissão: `canViewReports` **e** `canExportReports`, ou administrador.

Aceita os mesmos filtros do relatório. Gera um `.xlsx` com **todos** os registros da consulta, não apenas uma página.

- `Content-Type`: `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`
- `Content-Disposition`: `attachment; filename="Relatorio_Contagem_Materiais_AAAA-MM-DD.xlsx"`
- Cabeçalho auxiliar `X-Report-Filename`.
- HTTP `409` com `EMPTY_EXPORT` quando não há dados.

Abas:

1. **Resumo** — cabeçalho corporativo, filtros, geração, indicadores, centros, cidades, contagens e totais por grupo.
2. **Dados Detalhados** — uma linha por material em cada contagem, com filtros automáticos e colunas compatíveis com Power BI.

## Dashboard

### `GET /dashboard`

Autenticado. Retorna dados reais:

```json
{
  "data": {
    "summary": {
      "totalCounts": 12,
      "todayCounts": 2,
      "totalLogisticCenters": 4,
      "activeLogisticCenters": 4,
      "totalCities": 18,
      "activeCities": 17,
      "activeMaterials": 15
    },
    "latestCounts": []
  }
}
```

O “hoje” é calculado no fuso `APP_TIMEZONE` (padrão `America/Sao_Paulo`).

## Comunicação segura

- Cookie de sessão `HttpOnly`; logout remove o cookie.
- `SameSite=Lax` e verificação de `Origin` em métodos de escrita.
- Senhas com bcrypt (12 rounds).
- Rate limit global e limite específico de login.
- Helmet com CSP, HSTS em produção e cabeçalhos de segurança.
- CORS restrito às origens configuradas.
- Validação Zod no backend e validação espelhada no frontend.
- Erros internos não expõem stack trace em produção.

## Exemplo rápido com cURL

```bash
curl -c cookies.txt -X POST http://localhost:4000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@empresa.com","password":"SuaSenha123"}'

curl -b cookies.txt http://localhost:4000/api/dashboard
```
