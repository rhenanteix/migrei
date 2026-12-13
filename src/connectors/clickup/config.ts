import type {ConnectorConfig} from "@/core/http";
// Limites da documentação oficial (consultada em 2026-12-12): https://developer.clickup.com/docs/rate-limits
// Todos os valores são configuráveis por ambiente/deploy — nunca assuma sem conferir a doc.
export const clickupConfig:ConnectorConfig={tool:"clickup",baseUrl:process.env.CLICKUP_BASE_URL??"https://api.clickup.com/api/v2",requestsPerMinute:100,pageSize:100,attachmentMaxBytes:1073741824,maxRetries:5,baseDelayMs:250,docsUrl:"https://developer.clickup.com/docs/rate-limits",notes:'100 req/min por token nos planos Free/Unlimited/Business; 1000 Business Plus; 10000 Enterprise (doc oficial ClickUp). Anexo: teto configurável.'};
