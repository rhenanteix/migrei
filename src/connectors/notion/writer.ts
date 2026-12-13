import {z} from "zod"; import type {CanonicalEntity,WriteContext,WriteResult,Writer} from "@/core/canonical"; import {prefixAuthorDate} from "@/core/canonical"; import type {HttpClient} from "@/core/http"; import {notionCapabilities} from "./capabilities";
const IdResp=z.object({id:z.string(),url:z.string().optional()});
const rt=(content:string)=>[{type:"text",text:{content:content.slice(0,2000)}}];
export class NotionWriter implements Writer{
 tool="notion"; capabilities=notionCapabilities;
 constructor(private http:HttpClient,private parentPageId:string,public readOnly=false){}
 async findByMarker(marker:string):Promise<WriteResult|null>{
  try{const r=await this.http.post(`/search`,z.object({results:z.array(IdResp)}),{query:marker});
   const t=r.results[0];return t?{destId:t.id,...(t.url?{url:t.url}:{})}:null;}catch{return null}
 }
 async create(e:CanonicalEntity,ctx:WriteContext):Promise<WriteResult>{
  if(this.readOnly)throw new Error("Escritor somente-leitura: escrita bloqueada no dry run");
  const d=(id?:string)=>id?ctx.destIdBySource.get(id):undefined;
  switch(e.type){
   case "workspace":return {destId:this.parentPageId};
   case "project":{const r=await this.http.post(`/databases`,IdResp,{parent:{type:"page_id",page_id:this.parentPageId},title:rt(e.name),properties:{Name:{title:{}},Status:{status:{}},Responsável:{people:{}},Prazo:{date:{}},Labels:{multi_select:{}},Origem:{rich_text:{}}}});return {destId:r.id,...(r.url?{url:r.url}:{})}}
   case "section":case "status":case "label":case "customField":case "user":return {destId:`mapped-${e.sourceId}`};
   case "task":{const db=d(e.projectId);const parent=d(e.parentId);
     const r=await this.http.post(`/pages`,IdResp,{parent:{database_id:db},properties:{Name:{title:rt(e.name)},Origem:{rich_text:rt(ctx.marker)},...(e.dueAt?{Prazo:{date:{start:e.dueAt}}}:{})},
      children:[...(e.description?[{object:"block",type:"paragraph",paragraph:{rich_text:rt(e.description)}}]:[]),{object:"block",type:"paragraph",paragraph:{rich_text:rt(ctx.marker)}},...(parent?[{object:"block",type:"paragraph",paragraph:{rich_text:rt(`Subtarefa de ${parent}`)}}]:[])]});
     return {destId:r.id,...(r.url?{url:r.url}:{})}}
   case "checklist":{const r=await this.http.patch(`/blocks/${d(e.taskId)}/children`,IdResp,{children:[{object:"block",type:"heading_3",heading_3:{rich_text:rt(e.name)}}]});return {destId:r.id}}
   case "checklistItem":{const r=await this.http.patch(`/blocks/${d(e.checklistId)}/children`,IdResp,{children:[{object:"block",type:"to_do",to_do:{rich_text:rt(e.name),checked:e.completed}}]});return {destId:r.id}}
   case "comment":{const r=await this.http.post(`/comments`,IdResp,{parent:{page_id:d(e.taskId)},rich_text:rt(prefixAuthorDate(e.authorName,e.createdAt)+e.text)});return {destId:r.id}}
   case "attachment":{const r=await this.http.patch(`/blocks/${d(e.taskId)}/children`,IdResp,{children:[{object:"block",type:"file",file:{type:"external",external:{url:e.url??""},name:e.name}}]});return {destId:r.id}}
  }
 }
}
