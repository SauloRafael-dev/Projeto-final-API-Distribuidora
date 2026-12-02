# Projeto Final — API REST de Controle de Estoque de Distribuidora (Caso 04A)

## 1. Identificação

| | |
| :--- | :--- |
| **Integrante** | Saulo Rafael Pinto Borges |
| **Curso** | Engenharia de Software — UniEVANGÉLICA |
| **Disciplina** | Desenvolvimento de APIs Back-End |
| **Repositório GitHub** | _[cole aqui o link do repositório]_ |

---

## 2. Contextualização do Problema

Uma distribuidora opera com dois depósitos (**A** e **B**) e quatro perfis operacionais (**Vendedor**, **Estoquista**, **Expedição** e **Supervisor**). Anteriormente, a operação sofria com:

- **venda dupla** em disputas simultâneas de estoque (dois pedidos de 4 unidades para um saldo de 6);
- **falta de rastreabilidade** nas separações parciais;
- **baixas duplicadas** quando o aplicativo da expedição reenviava confirmações após falhas de rede.

## 3. Objetivos da Solução

Disponibilizar uma API REST versionada (`/api/v1`), persistida em banco relacional (SQLite + TypeORM), organizada em camadas com inversão de dependência (Repositories e Mappers), capaz de garantir a integridade dos saldos **físico**, **reservado** e **disponível**, evitar *overselling*, tornar a expedição idempotente e auditar toda movimentação de estoque.

---

## 4. Tecnologias Utilizadas

| Finalidade | Tecnologia |
| :--- | :--- |
| Linguagem / Framework | TypeScript, Node.js e NestJS 11 |
| Persistência | TypeORM + SQLite (`distribuidora.sqlite`) |
| Validação e transformação | `class-validator` e `class-transformer` |
| Documentação | Swagger / OpenAPI (`@nestjs/swagger`) e ReDoc (Redocly CLI) |
| Testes automatizados | Vitest, Supertest e `@nestjs/testing` (compilação via SWC) |
| Autenticação / autorização | Guards globais (token Bearer + perfis) |

---

## 5. Requisitos

### 5.1 Requisitos funcionais

| ID | Requisito |
| :--- | :--- |
| RF01 | Cadastrar, listar, consultar, atualizar e excluir produtos (CRUD). |
| RF02 | Consultar saldos físico, reservado e disponível por produto e por depósito. |
| RF03 | Criar pedidos reservando estoque, com atendimento parcial/entre depósitos quando permitido. |
| RF04 | Consultar um pedido com seus itens, alocações e separações. |
| RF05 | Registrar separações de itens por depósito. |
| RF06 | Cancelar item de pedido liberando a reserva ainda não expedida. |
| RF07 | Confirmar remessas de saída (baixa física) de forma idempotente. |
| RF08 | Registrar ajustes manuais de inventário com motivo. |
| RF09 | Consultar o histórico imutável de movimentos (auditoria). |
| RF10 | Autenticar usuários por token e restringir operações por perfil e por depósito. |

### 5.2 Requisitos não funcionais

| ID | Requisito |
| :--- | :--- |
| RNF1 | Arquitetura em camadas (Controllers → Services → Repositories) com separação de responsabilidades. |
| RNF2 | Persistência em banco relacional com entidades e relacionamentos. |
| RNF3 | Respostas com códigos HTTP adequados (200, 201, 204, 400, 401, 403, 404, 409, 422). |
| RNF4 | Validação de entrada via DTOs; propriedades desconhecidas são rejeitadas. |
| RNF5 | Endpoints versionados (`/api/v1`) e documentados com OpenAPI/Swagger. |
| RNF6 | Testes automatizados das regras de negócio e dos endpoints. |

### 5.3 Regras de negócio

| Regra | Descrição | Endpoint associado |
| :--- | :--- | :--- |
| **RN1** | Distingue saldo físico, reservado e disponível (`disponível = físico − reservado`). | `GET /api/v1/produtos/:id/saldos` |
| **RN2** | Reserva estoque sem ultrapassar o disponível; disputa retorna `409 Conflict`. | `POST /api/v1/pedidos` |
| **RN3** | Atendimento parcial e alocação entre depósitos A e B quando `aceitaParcial = true`. | `POST /api/v1/pedidos` |
| **RN4** | Separação vinculada ao depósito e limitada à quantidade reservada (`422` se exceder). | `POST /api/v1/pedidos/:id/separacoes` |
| **RN5** | Cancelamento de item libera apenas saldo reservado ainda não expedido. | `POST /api/v1/pedidos/:id/itens/:itemId/cancelamento` |
| **RN6** | Confirmação de remessa dá baixa no saldo físico e consome reserva. | `POST /api/v1/remessas` |
| **RN7** | Idempotência: reenvio com mesma `identificacao` devolve `200` sem nova baixa. | `POST /api/v1/remessas` |
| **RN8** | Ajuste manual de inventário permitido apenas para `SUPERVISOR`, com motivo obrigatório. | `POST /api/v1/ajustes` |
| **RN9** | Isolamento de acesso por depósito vinculado ao usuário (`404` para depósito não vinculado). | `GET /api/v1/depositos/:id/saldos` |
| **RN10** | Todo saldo é derivado da soma de movimentos imutáveis registrados no histórico. | `GET /api/v1/movimentos` |

---

## 6. Arquitetura e Modelo de Dados

- **Diagrama da arquitetura e MER (Mermaid):** [`docs/arquitetura.md`](docs/arquitetura.md)

Estrutura de pastas (organização em camadas, adaptação da estrutura sugerida no enunciado):

```text
src/
├── presentation/            # Camada de apresentação
│   ├── controllers/         #   Controllers REST (documentados com Swagger)
│   ├── dto/                 #   DTOs + validações (class-validator)
│   ├── mappers/             #   Mapper de resposta (domínio -> JSON)
│   ├── guards/              #   Autenticação (Bearer) e autorização por perfil
│   └── filters/             #   Filtro de exceções de domínio -> HTTP
├── application/services/    # Services: regras de negócio
├── domain/                  # Entidades puras, erros de domínio, interfaces de Repository
├── infrastructure/database/
│   ├── entities/            #   Entities TypeORM
│   ├── repositories/        #   Implementações dos Repositories (TypeORM)
│   ├── mappers/             #   Mapper entity <-> domínio
│   └── seed.service.ts      #   Carga inicial (usuários, produtos, estoque)
├── app.module.ts
└── main.ts
docs/                        # openapi.json, index.html (ReDoc), arquitetura.md, coleção Postman
test/
├── unit/                    # Testes unitários das regras de negócio (*.spec.ts)
└── *.e2e-spec.ts            # Testes de endpoints (E2E)
```

**Versionamento:** por URI, com `app.enableVersioning({ type: VersioningType.URI })` no `main.ts`, prefixo global `/api` e `version: '1'` em cada controller, resultando em rotas `/api/v1/...`. Uma futura `v2` poderá coexistir sem quebrar os clientes atuais.

---

## 7. Endpoints

Base URL: `http://localhost:3000/api/v1` — todos exigem `Authorization: Bearer <token>`.

| Método | Rota | Perfis | Sucesso | Erros possíveis |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/produtos` | SUPERVISOR | 201 | 400, 401, 403 |
| `GET` | `/produtos` | Todos | 200 | 401 |
| `GET` | `/produtos/:id` | Todos | 200 | 400, 401, 404 |
| `PUT` | `/produtos/:id` | SUPERVISOR | 200 | 400, 401, 403, 404 |
| `DELETE` | `/produtos/:id` | SUPERVISOR | 204 | 400, 401, 403, 404, 409 |
| `GET` | `/produtos/:produtoId/saldos` | Todos | 200 | 400, 401, 404 |
| `GET` | `/depositos/:depositoId/saldos` | Todos | 200 | 401, 404 |
| `POST` | `/pedidos` | VENDEDOR | 201 | 400, 401, 403, 404, 409 |
| `GET` | `/pedidos/:id` | VENDEDOR (dono), SUPERVISOR | 200 | 400, 401, 403, 404 |
| `POST` | `/pedidos/:id/separacoes` | ESTOQUISTA | 201 | 400, 401, 403, 404, 422 |
| `POST` | `/pedidos/:id/itens/:itemId/cancelamento` | VENDEDOR | 200 | 400, 401, 403, 404, 409 |
| `POST` | `/remessas` | EXPEDICAO | 201 (novo) / 200 (reenvio) | 400, 401, 403, 404, 409, 422 |
| `POST` | `/ajustes` | SUPERVISOR | 201 | 400, 401, 403, 404, 422 |
| `GET` | `/movimentos` | SUPERVISOR | 200 | 400, 401, 403, 404 |

A documentação detalhada (parâmetros, corpos, exemplos e respostas) está no **Swagger** (`/docs`), em [`docs/openapi.json`](docs/openapi.json) e na versão **ReDoc** [`docs/index.html`](docs/index.html).

### Exemplos de requisição e resposta

**Criar pedido** — `POST /api/v1/pedidos` (token `token-vendedor`)

```json
{ "aceitaParcial": false, "itens": [{ "produtoId": 1, "quantidade": 4, "depositoId": "A" }] }
```

Resposta `201`:

```json
{
  "id": 1, "vendedorId": 1, "aceitaParcial": false, "criadoEm": "2026-01-01T10:00:00.000Z",
  "itens": [{
    "id": 1, "produtoId": 1, "quantidade": 4, "pendente": 0, "cancelado": false,
    "alocacoes": [{ "depositoId": "A", "reservada": 4, "separada": 0, "expedida": 0, "liberada": 0, "reservaAtiva": 4 }]
  }],
  "separacoes": []
}
```

**Disputa de estoque** — segundo pedido sem aceitar parcial → `409`:

```json
{ "statusCode": 409, "message": "Estoque disponível insuficiente para o produto 1" }
```

**Confirmar remessa** — `POST /api/v1/remessas` (token `token-expedicao`)

```json
{ "identificacao": "REM-2026-001", "pedidoId": 1, "itens": [{ "itemId": 1, "depositoId": "A", "quantidade": 3 }] }
```

Primeiro envio → `201` com `"repetida": false`; reenvio idêntico → `200` com `"repetida": true` (sem nova baixa).

**Erro de validação** — qualquer campo inválido ou propriedade extra → `400` (formato do `ValidationPipe`).

---

## 8. Instalação e Execução

Pré-requisitos: **Node.js LTS** (v20 ou superior) e npm.

```bash
# 1. Instalar dependências
npm install

# 2. Subir a aplicação em modo desenvolvimento
npm run start:dev

# 3. (Opcional) Build e execução de produção
npm run build
npm run start:prod
```

- **API:** `http://localhost:3000/api/v1`
- **Swagger UI:** `http://localhost:3000/docs`
- **OpenAPI JSON:** `http://localhost:3000/docs-json`
- **Porta/banco configuráveis:** variáveis `PORT` e `DB_PATH` (padrão: `3000` e `distribuidora.sqlite`).

### Usuários de teste (seed automático)

Na primeira execução o banco é populado com estoque inicial (`Produto 1`: 6 unid. no A e 3 no B; `Produto 2`: 5 unid. em cada) e os usuários abaixo:

| Usuário | Perfil | Depósitos | Header `Authorization` |
| :--- | :--- | :--- | :--- |
| Ana | `VENDEDOR` | A, B | `Bearer token-vendedor` |
| Bruno | `VENDEDOR` | A, B | `Bearer token-vendedor2` |
| Carlos | `ESTOQUISTA` | A | `Bearer token-estoquista` |
| Diana | `EXPEDICAO` | A, B | `Bearer token-expedicao` |
| Elisa | `SUPERVISOR` | A, B | `Bearer token-supervisor` |

No Swagger, clique em **Authorize** e informe apenas o token (ex.: `token-vendedor`).

---

## 9. Documentação da API (OpenAPI / Swagger / ReDoc)

| Artefato | Local |
| :--- | :--- |
| Swagger UI interativo | `http://localhost:3000/docs` |
| Contrato OpenAPI (JSON) | [`docs/openapi.json`](docs/openapi.json) |
| Documentação HTML ReDoc | [`docs/index.html`](docs/index.html) |
| Coleção Postman | [`docs/colecao-postman.json`](docs/colecao-postman.json) |

Para atualizar o contrato exportando-o da aplicação em execução e regenerar o ReDoc:

```bash
# com a API rodando (npm run start:dev), em outro terminal:
curl http://localhost:3000/docs-json -o docs/openapi.json   # no PowerShell: Invoke-WebRequest http://localhost:3000/docs-json -OutFile docs/openapi.json
npm run docs:lint     # valida o contrato (redocly lint)
npm run docs:redoc    # gera docs/index.html (redocly build-docs)
```

---

## 10. Testes

```bash
npm test           # testes unitários das regras de negócio (test/unit)
npm run test:e2e   # testes dos endpoints (banco SQLite em memória; usa @swc/core)
npm run test:cov   # unitários com relatório de cobertura
```

> **Windows:** se o `test:e2e` falhar com `Failed to load native binding` / `ERR_SWC_NATIVE_CACHE` (@swc/core), crie uma pasta de cache e rode novamente:
> `mkdir $env:USERPROFILE\swc-cache; $env:SWC_NATIVE_BINDING_CACHE="$env:USERPROFILE\swc-cache"; npm run test:e2e`

### Cobertura dos testes

| Camada | Arquivo | O que valida |
| :--- | :--- | :--- |
| Unitário | `test/unit/dominio-e-saldo.spec.ts` | Funções de domínio, RN1, RN9, RN10 |
| Unitário | `test/unit/pedido.service.spec.ts` | RN2, RN3, RN4, RN5, RN9 |
| Unitário | `test/unit/remessa-ajuste-produto.spec.ts` | RN6, RN7, RN8, CRUD e integridade de produto |
| E2E | `test/distribuidora.e2e-spec.ts` | Fluxo completo RN1–RN10, 401, 403, 404, 409, 422 |
| E2E | `test/produtos.e2e-spec.ts` | CRUD de produtos, validações (400), 401, 403, 404, 409, 204 |

### Evidências dos testes realizados

![Testes unitários, build e testes e2e](docs/evidencias/testes.png)
Também se encontra em docs/evidencias
```text
(saída do npm test)

(saída do npm run test:e2e)
```

| Cenário | Requisição | Esperado | Obtido |
| :--- | :--- | :--- | :--- |
| Sem token | `GET /produtos/1/saldos` | 401 | |
| Saldo inicial | `GET /produtos/1/saldos` | 200 (A=6, B=3) | |
| Reserva | `POST /pedidos` (4 un. em A) | 201 | |
| Disputa de estoque | `POST /pedidos` (4 un., sem parcial) | 409 | |
| Atendimento parcial | `POST /pedidos` (`aceitaParcial: true`) | 201 (A+B) | |
| Separação acima do reservado | `POST /pedidos/1/separacoes` | 422 | |
| Remessa | `POST /remessas` | 201 | |
| Reenvio idempotente | `POST /remessas` (mesma identificação) | 200 | |
| Ajuste sem permissão | `POST /ajustes` (vendedor) | 403 | |
| Validação | `POST /produtos` (sem `nome`) | 400 | |
