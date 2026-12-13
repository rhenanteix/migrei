# Arquitetura — Migrei

## Decisões

1. **Monolito modular, um package, dois processos** (web Next.js + worker pg-boss).
   Migração é trabalho de fila com estado no Postgres; microsserviços só adicionariam
   coordenação. A fila mora no próprio Postgres (pg-boss), sem Redis.
2. **Modelo canônico como fronteira.** Leitores convertem para o canônico; escritores
   consomem o canônico. Nenhum conector conhece outro conector (lint de arquitetura).
   Adicionar ferramenta = 1 leitor e/ou 1 escritor + capabilities + config + fixtures,
   sem tocar na engine (teste de contrato compartilhado).
3. **Capabilities como única fonte da previsão.** Dry run, relatório e classificação da
   execução real usam a mesma função `classify()` sobre `capabilities.ts`. É isso que
   torna a consistência dry run × real igual a 0 por construção (e por teste).
4. **Idempotência em duas camadas:** `id_map` com intenção `pending` antes de criar +
   marcador `migrei:<migration_id>:<source_id>` no destino para reconciliar a janela
   "criei mas caí antes de gravar". Sem isso, qualquer retry duplica.
5. **IA fora do caminho dos dados.** A fronteira é o tipo `StructureMetadata`: não
   existe campo para descrição/comentário/anexo. Regras determinísticas primeiro;
   IA só para o restante, com confiança e revisão humana abaixo do limiar.
6. **Limites de API em config, com fonte.** Cada `config.ts` cita a documentação
   oficial consultada em 2026-12-12 (Atlassian/Trello, Asana, ClickUp, Notion) e os
   valores são configuráveis — planos diferentes têm tetos diferentes.
7. **Simulado-primeiro.** Fixtures programáticas + MSW exercitam os clientes HTTP reais
   contra APIs simuladas. O escritor simulado em memória (`src/core/simulated.ts`) é
   só para demo/testes e nunca é usado com credenciais reais.

## Trade-offs e riscos

- **Busca por marcador no ClickUp real** não é garantida pela API pública; a
  reconciliação tenta busca textual. Risco de duplicado na janela de queda até validar
  com conta real (mitigação futura: campo customizado pesquisável por lista).
- **Notion** mudou para data sources (2025-09-03); o escritor usa o modelo clássico de
  database e precisa de validação real de versão/propriedades.
- **Anexos**: transferência binária completa (download da origem + upload no destino,
  com streaming e limites por plano) ainda não está implementada nos escritores reais;
  hoje vai a referência/URL. O dry run já classifica perda por tamanho.
- **Engine sequencial por migração** (ordem topológica): simples e determinística;
  paralelismo por nível de dependência é otimização futura, respeitando rate limits.
- **PDF** gerado por código mínimo (texto), sem dependência externa: suficiente para o
  relatório, sem layout rico.

## Segurança

AES-256-GCM com `key_id` e rotação; auditoria append-only sem conteúdo; logs Pino com
redaction; retenção 7/14/30 dias com apagamento de cache/`id_map`/tokens; "apagar tudo
agora" com comprovante; rate limit/CSRF/headers nas rotas públicas; validação Zod em
toda entrada e toda resposta externa.
