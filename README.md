# Migrei

> **Troque de ferramenta de projetos sem perder nada.**
> Veja exatamente o que migra, o que muda e o que se perde — antes de mover um único dado.

O Migrei é um SaaS que migra dados entre ferramentas de gestão de projetos preservando
tarefas, subtarefas, checklists, comentários, anexos, labels, campos customizados e
pessoas. Antes de migrar, você roda uma **simulação (dry run)** que classifica cada item
como **fiel**, **adaptado** (com motivo) ou **perdido** (com motivo). Depois da migração,
você recebe um **relatório de fidelidade item por item**.

**Suporte no MVP:** origens **Trello** e **Asana** → destinos **ClickUp** e **Notion**
(as 4 combinações). Jira e Monday aparecem na landing marcados como **“em breve”** —
ainda não são suportados.

> ⚠️ **Estado honesto deste repositório:** é um MVP **simulado-primeiro**. A engine, o
> modelo canônico, o dry run, o mapeamento, o relatório e a segurança estão implementados
> e testados contra APIs simuladas (MSW + fixtures). Os clientes HTTP dos conectores são
> reais (fetch contra as APIs oficiais, com retry, rate limit e validação Zod), mas
> **nada foi validado com contas reais** de Trello/ClickUp/Asana/Notion, nem com
> Docker/Postgres ao vivo neste ambiente. Veja [Status por fase](#status-por-fase) e
> [docs/VALIDACAO.md](docs/VALIDACAO.md).

---

## Setup em 5 comandos

Pré-requisitos: Node 20+ e pnpm 9 (`corepack enable`).

```bash
pnpm install
cp .env.example .env.local   # ajuste os valores; para demo, os padrões servem
pnpm demo                    # Trello → ClickUp simulado, ponta a ponta no terminal
pnpm test                    # suíte completa (unit + integração + caos, via MSW)
pnpm dev                     # landing + app em http://localhost:3000
```

Com Docker (Postgres + web + worker) — **não validado neste ambiente, sem Docker aqui**:

```bash
docker compose up --build
```

Sem `DATABASE_URL`, a waitlist usa um fallback **em memória, só para demo local**
(não persiste). Com `DATABASE_URL`, grava em Postgres via Drizzle
(`pnpm db:migrate` aplica `drizzle/0000_init.sql`).

## Como funciona

```
Origem ──► Leitor ──► Modelo canônico ──► Escritor ──► Destino
Trello     (paginação,   Workspace, Project,   (ordem de criação,
Asana       comentários,  Section, Task,        marcador de
            anexos…)      Checklist, Comment,   idempotência,
                          Attachment, Label,    prefixo [autor, data]
                          CustomField, User,    quando necessário)
                          Status
                              │
              ┌───────────────┼────────────────┐
           Mapeamento      Dry run         Relatório
           (regras + IA    (fiel /         de fidelidade
            só metadados)   adaptado /     (HTML/JSON/PDF)
                            perdido)
```

Cada ferramenta tem **1 leitor e 1 escritor** que falam apenas com o modelo canônico.
Adicionar um conector novo **não exige alterar a engine** — há um teste de contrato
compartilhado que todo leitor/escritor precisa passar, e um lint de arquitetura que
impede conectores de importarem uns aos outros.

### Idempotência (a parte crítica)

- Tabela `id_map(migration_id, entity_type, source_id, dest_id, status, attempts)`,
  com índice único em `(migration_id, entity_type, source_id)`.
- Antes de criar no destino, gravamos a **intenção** (`status=pending`); depois,
  `dest_id` + `status=done`.
- Se o processo cair **depois** de criar no destino e **antes** de gravar o `dest_id`,
  a retomada reconcilia os itens `pending` buscando o marcador
  `migrei:<migration_id>:<source_id>` no destino — **antes** de qualquer nova criação.
- Cada entidade é um job independente, com dependência explícita (subtarefa só roda
  após a tarefa-pai). Falha de um item não derruba a migração: ela termina como
  **“concluída com ressalvas”** (`completed_with_issues`) e você pode reprocessar só
  os itens que falharam.
- Estados da migração: `draft → mapped → dry_run_ready → running ⇄ paused →
  completed | completed_with_issues | failed | cancelled`.

Isso é provado por teste de caos: matar a execução no meio (3 vezes) e retomar resulta
em **zero duplicados e zero itens perdidos**.

### A IA nunca move dados

A IA só sugere mapeamento (status, usuários, labels, campos) e só recebe **metadados
de estrutura** — nomes de status, campos, labels e usuários. **Nunca** descrições,
comentários ou anexos (há teste que prova). Primeiro rodam regras determinísticas
(nome igual, e-mail igual, sinônimos); a IA entra só para o que sobrou, devolve JSON
validado por Zod com confiança 0–1, e abaixo do limiar o item fica “precisa de
revisão”. Se a IA falhar ou devolver lixo, o fluxo cai para o mapeamento manual.

## O que migra fiel, adaptado ou se perde

A previsão vem **exclusivamente** de `capabilities.ts` de cada escritor — nada é
“adivinhado” fora desse arquivo. O dry run e a execução real usam a mesma função de
classificação, e há teste de consistência provando **diferença 0** entre os dois
(no ambiente simulado).

| Item | ClickUp | Notion |
|---|---|---|
| Projetos / listas / seções | ✅ Fiel (Space/List) | ✅ Adaptado (projeto vira database) |
| Tarefas e subtarefas | ✅ Fiel | ✅ Adaptado (página + relação pai/filho) |
| Checklists e itens | ✅ Fiel | 🔶 Adaptado (blocos `to_do` no corpo) |
| Comentários | 🔶 Adaptado — autor/data originais como prefixo `[autor, data]` | 🔶 Adaptado — idem; autor é o da integração |
| Anexos | ✅ Fiel (teto configurável) | 🔶 Fiel até o teto configurado (5 MiB no plano free); acima, ❌ perdido e reportado |
| Labels / tags | ✅ Fiel | 🔶 Adaptado (multi-select) |
| Campos customizados | ✅ Fiel | 🔶 Adaptado (propriedades) |
| Responsáveis | 🔶 Só mapeados para membros existentes — **usuários nunca são criados**; sem correspondência, tarefa fica sem responsável e isso vai ao relatório | 🔶 Idem |
| Data de criação original | 🔶 Adaptado (não é gravável no destino) | 🔶 Adaptado (idem) |
| Status por lista | ✅ Suportado | 🔶 Status único do database |

Limites de API (taxa, tamanho de página, anexo) vivem em `src/connectors/<tool>/config.ts`,
com a fonte oficial citada em cada arquivo — nunca espalhados pelo código:

| Ferramenta | Limite configurado | Fonte oficial |
|---|---|---|
| Trello | 100 req/min por conexão (teto conservador; doc: 300/10s por chave, 100/10s por token) | developer.atlassian.com |
| Asana | 150 req/min (free; 1.500 pago), página máx. 100 | developers.asana.com |
| ClickUp | 100 req/min por token (Free/Unlimited/Business; 1.000 Business Plus; 10.000 Enterprise) | developer.clickup.com |
| Notion | 180 req/min (≈3 req/s), máx. 100 blocos/requisição, anexo 5 MiB (free) | developers.notion.com |

Todo cliente HTTP trata **429 e 5xx** com backoff exponencial + jitter, respeita
`Retry-After`, tem **limitador de taxa por conexão** e valida **toda** resposta externa
com Zod (dado inesperado vira erro explícito, não crash).

## Comandos de validação

```bash
pnpm test          # 28 testes: contagem, idempotência, caos, 429, ordem,
                   # dry run sem escrita, consistência, IA só metadados,
                   # 4 combinações, contrato, segurança/LGPD, relatório
pnpm demo          # Trello → ClickUp simulado; imprime contagens origem vs destino
pnpm demo:chaos    # mata a execução 3x no meio e prova resultado idêntico
pnpm demo:dryrun   # dry run vs execução real simulada (diferença deve ser 0)
pnpm typecheck     # TypeScript strict
pnpm lint          # arquitetura (conectores isolados) + typecheck
pnpm build         # build do Next.js (landing, app, API)
pnpm test:e2e      # Playwright: landing + waitlist (inclui duplicado)
```

Fixture de referência dos testes/demo (programática, determinística): board com
**3 listas, 50 cards, 10 subtarefas, 8 checklists (16 itens), 100 comentários e
12 anexos** — 207 entidades no total.

## Segurança e LGPD

- Tokens OAuth **criptografados em repouso com AES-256-GCM**, chave em variável de
  ambiente, com **rotação suportada** (`key_id` por registro). Teste prova que o token
  persistido não está em texto puro.
- Escopos OAuth mínimos; **somente leitura na origem**.
- **Auditoria append-only** (quem, quando, o quê) para conectar, mapear, simular,
  migrar e apagar — sem conteúdo de tarefas.
- Logs Pino com **redaction**; teste prova que logs não contêm tokens nem conteúdo.
- **Retenção configurável** por migração (7, 14 ou 30 dias): job apaga cache, `id_map`
  e tokens, mantendo só metadados mínimos e a auditoria. Botão/endpoint
  **“apagar tudo agora”** com comprovante.
- Rate limit nas rotas públicas, proteção CSRF, cabeçalhos de segurança e validação
  de entrada (Zod) em todas as rotas.
- Páginas de [privacidade](/privacidade) e [termos](/termos) (texto base — revisar
  com jurídico), aceite registrado e aviso de que a IA recebe só metadados.

## Landing page

A rota marketing segue o design oficial (PDF UXpilot): tema escuro, gradiente
violeta → azul → teal, hero “Troque de ferramenta de projetos sem perder nada”,
pré-visualização Trello → ClickUp, comparativo, segurança/LGPD, preços por migração
(Pequeno R$ 99 até 500 tarefas · Time R$ 399 até 5.000 · Agências sob consulta), FAQ
em acordeão e formulário de lista de espera funcional (validação, anti-duplicado,
UTM, rate limit).

Divergências intencionais do mock, registradas: **(a)** a fidelidade exibida é **93%**
(435 fiéis / 468 itens) — o PDF mostrava 33% por erro de mock; **(b)** os chips
**Jira** e **Monday** aparecem marcados **“em breve”**, pois não fazem parte do MVP;
**(c)** os números da pré-visualização são ilustrativos e rotulados como **exemplo**.

## Arquitetura (resumo)

Monolito modular, um repositório e um package, dois processos: **web** (Next.js App
Router) e **worker** (`src/worker`, pg-boss — fila no próprio Postgres). Sem
microsserviços.

```
src/core/canonical    tipos e schemas Zod do modelo canônico
src/connectors/<tool> reader.ts, writer.ts, capabilities.ts, client.ts, config.ts, fixtures/
src/engine            pipeline, ordem de criação, idempotência, retomada
src/mapping           regras de mapeamento e sugestão com IA
src/dryrun            simulação e classificação de fidelidade
src/report            relatório de fidelidade (HTML/JSON/PDF)
src/security          criptografia, auditoria, retenção
src/web               componentes e camada da waitlist
src/app               rotas Next.js (marketing, app, API)
src/worker            consumidores de fila (pg-boss)
src/db                schema Drizzle + migrations SQL
tests/  e2e/  scripts/ (demo, demo:chaos, demo:dryrun, seed)
```

Regra: os módulos só dependem de `core`. Conectores nunca importam uns aos outros
(verificado por `pnpm lint`). Detalhes e trade-offs em
[docs/ARQUITETURA.md](docs/ARQUITETURA.md); checklist com contas reais em
[docs/VALIDACAO.md](docs/VALIDACAO.md).

**Stack:** TypeScript strict · Next.js (App Router) · PostgreSQL · Drizzle · pg-boss ·
Zod · Vitest · MSW · Playwright · Pino · Docker + docker-compose (postgres, web, worker).

## Status por fase

| Fase | Escopo | Estado |
|---|---|---|
| 1–2 | Modelo canônico + Trello → ClickUp ponta a ponta, idempotência, caos, 429, ordem | ✅ Implementado e testado (simulado/MSW) |
| 3 | Mapeamento com IA (só metadados) + dry run fiel/adaptado/perdido, consistência 0 | ✅ Implementado e testado (IA mock) |
| 4 | Asana (leitor) + Notion (escritor) + relatório HTML/JSON/PDF, 4 combinações, contrato | ✅ Implementado e testado (simulado/MSW) |
| 5 | Segurança/LGPD (AES-256-GCM, auditoria, retenção, apagar tudo), retomada | ✅ Implementado e testado na camada testável |
| Web | Landing oficial + waitlist + telas do app (demo) + privacidade/termos | ✅ Build verde; e2e Playwright da landing/waitlist passando |
| Infra | Docker/compose, Postgres/Drizzle, worker pg-boss | ⚠️ Código completo, **não validado ao vivo** (sem Docker/Postgres neste ambiente) |
| APIs reais | Contas reais Trello/ClickUp/Asana/Notion, OAuth, IA real | ❌ **Não validado** — seguir docs/VALIDACAO.md com contas de teste |

### Riscos conhecidos

- **Reconciliação no ClickUp real:** a API pública não oferece busca confiável pelo
  marcador; o escritor tenta busca textual e, sem encontrar, o item `pending` pode ser
  recriado. Validar com conta real antes de prometer “zero duplicados” fora do simulado.
- **Notion:** modelo de databases/data sources evoluiu (API 2025-09-03); confirmar
  versão e propriedades com conta real. Anexo acima do teto é perdido (reportado).
- **Upload de anexos** nos escritores reais está simplificado (URL/referência);
  transferência binária completa é trabalho de validação com contas reais.
- Textos de privacidade/termos são **base** e precisam de revisão jurídica.
- A waitlist sem `DATABASE_URL` é só demo em memória.

## Licença

O repositório original (`rhenanteix/migrei`) é licenciado sob **GNU AGPL-3.0**
(arquivo `LICENSE` existente lá deve ser preservado ao integrar este código).
