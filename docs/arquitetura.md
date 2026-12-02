# Documentação Técnica — Arquitetura e Modelagem (Caso 04A)

## 1. Diagrama da Arquitetura em Camadas

```mermaid
flowchart TD
    Cliente[Cliente HTTP / Swagger / Postman] --> Presentation

    subgraph Presentation [Camada de Apresentação - src/presentation]
        Guards[AutenticacaoGuard & PerfisGuard]
        Controllers[Controllers REST v1]
        DTOs[DTOs + ValidationPipe]
        MappersResp[Response Mappers]
        Filter[DominioExceptionFilter]
    end

    subgraph Application [Camada de Aplicação - src/application]
        Services[Services: Produto, Saldo, Pedido, Remessa, Ajuste, Movimento]
    end

    subgraph Domain [Camada de Domínio - src/domain]
        Entities[Entidades e Regras Puras]
        RepoInterfaces[Interfaces de Repositório]
        Errors[Exceções de Domínio]
    end

    subgraph Infrastructure [Camada de Infraestrutura - src/infrastructure]
        TypeOrmRepos[Implementações TypeORM Repository]
        DbMappers[DatabaseMappers]
        TypeOrmEntities[Entities ORM]
        SQLite[(Banco SQLite)]
    end

    Controllers --> Services
    Services --> Entities
    Services --> RepoInterfaces
    TypeOrmRepos -. implements .-> RepoInterfaces
    TypeOrmRepos --> DbMappers
    TypeOrmRepos --> TypeOrmEntities
    TypeOrmEntities --> SQLite
```

## 2. Modelo de Entidade-Relacionamento (MER)

```mermaid
erDiagram
    USUARIOS ||--o{ PEDIDOS : "vendedor cria"
    USUARIOS ||--o{ SEPARACOES : "estoquista executa"
    USUARIOS ||--o{ REMESSAS : "expedicao confirma"
    USUARIOS ||--o{ AJUSTES : "supervisor autoriza"
    USUARIOS ||--o{ MOVIMENTOS : "gera"

    PRODUTOS ||--o{ ITENS_PEDIDO : "compoe"
    PRODUTOS ||--o{ AJUSTES : "sofre"
    PRODUTOS ||--o{ MOVIMENTOS : "movimenta"

    PEDIDOS ||--|{ ITENS_PEDIDO : "contem"
    PEDIDOS ||--o{ SEPARACOES : "possui"
    PEDIDOS ||--o{ REMESSAS : "origina"

    ITENS_PEDIDO ||--|{ ALOCACOES_ITEM : "distribui por deposito"
    ITENS_PEDIDO ||--o{ SEPARACOES : "separado em"

    USUARIOS {
        int id PK
        string nome
        string token UK
        string perfil
        json depositos
    }

    PRODUTOS {
        int id PK
        string nome
        string descricao
        boolean ativo
    }

    PEDIDOS {
        int id PK
        int vendedorId FK
        boolean aceitaParcial
        string criadoEm
    }

    ITENS_PEDIDO {
        int id PK
        int pedidoId FK
        int produtoId FK
        int quantidade
        boolean cancelado
    }

    ALOCACOES_ITEM {
        int id PK
        int itemId FK
        string depositoId
        int reservada
        int separada
        int expedida
        int liberada
    }

    SEPARACOES {
        int id PK
        int pedidoId FK
        int itemId FK
        string depositoId
        int quantidade
        int estoquistaId FK
        string criadaEm
    }

    REMESSAS {
        int id PK
        string identificacao UK
        int pedidoId FK
        json itens
        int confirmadaPor FK
        string criadaEm
    }

    AJUSTES {
        int id PK
        int produtoId FK
        string depositoId
        int quantidade
        string motivo
        int autorId FK
        string criadoEm
    }

    MOVIMENTOS {
        int id PK
        string tipo
        int produtoId FK
        string depositoId
        int quantidade
        string origemTipo
        int origemId
        int usuarioId FK
        string data
    }
```

## 3. Decisões Arquiteturais e Integridade
- **Ledger de Movimentos (RN10):** O saldo nunca é sobrescrito diretamente em uma coluna mutável. O saldo físico e o reservado são derivados da soma dos movimentos imutáveis (`ENTRADA`, `RESERVA`, `LIBERACAO`, `SAIDA`, `AJUSTE`), permitindo auditoria completa.
- **Idempotência na Expedição (RN7):** A entidade `RemessaEntity` possui restrição `UNIQUE` no campo `identificacao`. Reenvios com o mesmo payload retornam HTTP `200` com `repetida: true`; payloads divergentes retornam HTTP `409 Conflict`.
- **Concorrência na Reserva (RN2):** O `PedidoService` serializa operações críticas de reserva/separação/cancelamento, impedindo condição de corrida (overselling) quando dois vendedores disputam o mesmo saldo.
