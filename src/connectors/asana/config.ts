import type {ConnectorConfig} from "@/core/http";
// Limites da documentação oficial (consultada em 2026-12-12): https://developers.asana.com/docs/rate-limits
// Todos os valores são configuráveis por ambiente/deploy — nunca assuma sem conferir a doc.
export const asanaConfig:ConnectorConfig={tool:"asana",baseUrl:process.env.ASANA_BASE_URL??"https://app.asana.com/api/1.0",requestsPerMinute:150,pageSize:100,attachmentMaxBytes:104857600,maxRetries:5,baseDelayMs:250,docsUrl:"https://developers.asana.com/docs/rate-limits",notes:'150 req/min domínio free, 1500 pago; página máx. 100 (doc oficial Asana).'};
