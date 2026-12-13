import type {CanonicalEntity,Capabilities,Snapshot} from "@/core/canonical"; import {allEntities} from "@/core/canonical";
export type Classification="exact"|"adapted"|"lost";
export interface Classified{sourceId:string;entityType:string;name:string;classification:Classification;reason?:string}
// Única fonte de verdade da previsão: capabilities do escritor + mapeamento de usuários.
export function classify(e:CanonicalEntity,cap:Capabilities,mappedUsers:Set<string>):Classified{
 const base={sourceId:e.sourceId,entityType:e.type,name:e.name};
 if(e.type==="attachment"){
   if(!cap.anexos)return {...base,classification:"lost",reason:"Destino não suporta anexos"};
   if((e.sizeBytes??0)>cap.anexosMaxBytes)return {...base,classification:"lost",reason:`Anexo acima do limite do destino (${cap.anexosMaxBytes} bytes)`};
   return {...base,classification:"exact"};
 }
 if(e.type==="comment"&&(!cap.preservaAutorComentario||!cap.preservaDataComentario))
   return {...base,classification:"adapted",reason:"Autor/data originais preservados como prefixo [autor, data]; comentário sai com autor da integração"};
 if(e.type==="task"){
   if(e.parentId&&!cap.subtarefas)return {...base,classification:"adapted",reason:"Subtarefa vira tarefa comum vinculada"};
   const unmapped=e.assigneeIds.filter(id=>!mappedUsers.has(id));
   if(unmapped.length)return {...base,classification:"adapted",reason:"Responsável sem correspondência no destino: tarefa fica sem responsável"};
   if(e.createdAt&&!cap.preservaDataOriginal)return {...base,classification:"adapted",reason:"Data de criação original não é gravável no destino"};
   return {...base,classification:"exact"};
 }
 if(e.type==="checklist"&&!cap.checklists)return {...base,classification:"adapted",reason:"Checklist vira lista no corpo da tarefa"};
 if(e.type==="checklistItem"&&!cap.checklistItems)return {...base,classification:"adapted",reason:"Item de checklist vira texto"};
 if(e.type==="customField"&&!cap.camposCustomizados)return {...base,classification:"lost",reason:"Destino não suporta campos customizados"};
 if(e.type==="label"&&!cap.labels)return {...base,classification:"adapted",reason:"Label vira texto/tag equivalente"};
 if(e.type==="user"&&!cap.usuariosCriaveis)return {...base,classification:"adapted",reason:"Usuário não é criado: apenas mapeado para membro existente"};
 return {...base,classification:"exact"};
}
export interface DryRunResult{items:Classified[];totals:Record<Classification,number>;byType:Record<string,Record<Classification,number>>;fidelity:number;weightedFidelity:number;adaptationsByReason:Record<string,number>;losses:Classified[]}
export function dryRun(snap:Snapshot,cap:Capabilities,mappedUsers:Set<string>=new Set()):DryRunResult{
 const items=allEntities(snap).map(e=>classify(e,cap,mappedUsers));
 const totals:Record<Classification,number>={exact:0,adapted:0,lost:0}; const byType:DryRunResult["byType"]={}; const adaptationsByReason:Record<string,number>={};
 for(const i of items){totals[i.classification]++; byType[i.entityType]??={exact:0,adapted:0,lost:0}; byType[i.entityType]![i.classification]++;
  if(i.classification==="adapted"&&i.reason)adaptationsByReason[i.reason]=(adaptationsByReason[i.reason]??0)+1;}
 const total=items.length||1;
 return {items,totals,byType,fidelity:totals.exact/total,weightedFidelity:(totals.exact+0.5*totals.adapted)/total,adaptationsByReason,losses:items.filter(i=>i.classification==="lost")};
}
