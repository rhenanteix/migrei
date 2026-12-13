import type {ConnectorConfig} from "@/core/http";
// Limites da documentação oficial (consultada em 2026-12-12): https://developers.notion.com/reference/request-limits
// Todos os valores são configuráveis por ambiente/deploy — nunca assuma sem conferir a doc.
export const notionConfig:ConnectorConfig={tool:"notion",baseUrl:process.env.NOTION_BASE_URL??"https://api.notion.com/v1",requestsPerMinute:180,pageSize:100,attachmentMaxBytes:5242880,maxRetries:5,baseDelayMs:250,docsUrl:"https://developers.notion.com/reference/request-limits",notes:'Média de 3 req/s por integração (180/min); máx. 100 blocos por requisição; upload 5 MiB no plano free (doc oficial Notion).'};
