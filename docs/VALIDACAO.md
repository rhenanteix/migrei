# Validação manual com contas reais de teste

> Nada aqui foi executado ainda: o MVP foi validado só contra APIs simuladas (MSW) e
> fixtures. Use **contas descartáveis de teste** em cada ferramenta, nunca dados de
> cliente, na primeira rodada.

## Preparação

- [ ] `cp .env.example .env.local` e preencher tokens de teste (escopos mínimos;
      origem somente leitura).
- [ ] Gerar chave de criptografia real: `openssl rand -base64 32` em
      `ENCRYPTION_KEYS_JSON`.
- [ ] Subir Postgres (`docker compose up postgres`) e rodar `pnpm db:migrate`;
      conferir tabelas `waitlist`, `migrations`, `id_map`, `connections`, `audit_log`.
- [ ] Subir web + worker (`docker compose up` ou `pnpm dev` + `pnpm worker`) e
      confirmar que o worker registra as filas pg-boss sem erro.

## Por combinação (Trello→ClickUp, Trello→Notion, Asana→ClickUp, Asana→Notion)

- [ ] Criar na origem: 3 listas/seções, ~10 tarefas, 2 subtarefas, 1 checklist com
      itens marcados, comentários de 2 autores em datas diferentes, 2 anexos
      (1 pequeno, 1 acima do teto do Notion), labels/tags, campo customizado,
      responsável que existe no destino e um que não existe.
- [ ] Conectar origem e destino; conferir que a origem não foi alterada.
- [ ] Mapeamento: conferir sugestões (regras + IA), editar uma e salvar.
- [ ] Dry run: anotar fiéis/adaptados/perdidos e motivos; confirmar que **nada**
      foi criado no destino.
- [ ] Migrar; no destino conferir: contagens, ordem (subtarefa dentro da pai),
      checklist, comentários com prefixo `[autor, data]`, anexos, responsável
      mapeado e tarefa sem responsável quando não há correspondência.
- [ ] Relatório: números batem com o dry run; links abrem o item certo no destino;
      exportar HTML, JSON e PDF.
- [ ] Rodar a mesma migração de novo: **zero duplicados**.
- [ ] Interromper o worker no meio (`docker compose kill worker`), religar e retomar:
      zero duplicados, zero perdidos. ⚠️ Ponto crítico no ClickUp: validar a
      reconciliação pelo marcador.
- [ ] Pausar, retomar, cancelar; reprocessar só os itens `failed`.
- [ ] Expirar/revogar o token no meio: o sistema deve pedir reconexão mantendo o estado.

## Segurança/LGPD

- [ ] Inspecionar `connections` no banco: nenhum token em texto puro.
- [ ] Logs do worker/web sem tokens nem conteúdo de tarefas/comentários.
- [ ] "Apagar tudo agora": cache, `id_map` e tokens somem; auditoria mostra o comprovante.
- [ ] Retenção curta (7 dias) com relógio adiantado em ambiente de teste: apagamento
      automático registrado na auditoria.
- [ ] Waitlist em produção: grava em Postgres, duplicado responde "Você já está na
      lista", UTM é registrada, rate limit responde 429 após abuso.

## Landing

- [ ] Desktop e mobile: hero, pré-visualização (93%, selo "exemplo"), comparativo com
      scroll horizontal no mobile, preços, FAQ em acordeão, formulário funcional.
- [ ] Chips Jira/Monday marcados "em breve"; nenhum botão morto; `prefers-reduced-motion`
      respeitado.
