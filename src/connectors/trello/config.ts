import type {ConnectorConfig} from "@/core/http";
// Limites da documentação oficial (consultada em 2026-12-12): https://developer.atlassian.com/cloud/trello/guides/rest-api/rate-limits/
// Todos os valores são configuráveis por ambiente/deploy — nunca assuma sem conferir a doc.
export const trelloConfig:ConnectorConfig={tool:"trello",baseUrl:process.env.TRELLO_BASE_URL??"https://api.trello.com/1",requestsPerMinute:100,pageSize:50,attachmentMaxBytes:10485760,maxRetries:5,baseDelayMs:250,docsUrl:"https://developer.atlassian.com/cloud/trello/guides/rest-api/rate-limits/",notes:'300 req/10s por API key e 100 req/10s por token (doc oficial Atlassian); usamos teto conservador configurável de 100/min por conexão.'};
