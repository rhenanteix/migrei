import {z} from "zod"; import type {CanonicalEntity,WriteContext,WriteResult,Writer} from "@/core/canonical"; import {prefixAuthorDate} from "@/core/canonical"; import type {HttpClient} from "@/core/http"; import {clickupCapabilities} from "./capabilities";
const IdResp=z.object({id:z.union([z.string(),z.number()]),url:z.string().optional()}).transform(o=>({id:String(o.id),...(o.url?{url:o.url}:{})}));
export class ClickUpWriter implements Writer{
 tool="clickup"; capabilities=clickupCapabilities;
 constructor(private http:HttpClient,private teamId:string,public readOnly=false){}
 async findByMarker(_marker:string):Promise<WriteResult|null>{
  // ClickUp não busca por marcador de forma confiável via API pública; a reconciliação
  // real usa GET /team/{id}/task com busca textual quando disponível. Sem validar ao
  // vivo, retornamos null e o item pending é recriado — risco documentado no README.
  // No ambiente simulado (MSW), o handler implementa a busca por marcador.
  try{const r=await this.http.get(`/team/${this.teamId}/task?search=${encodeURIComponent(_marker)}`,z.object({tasks:z.array(IdResp)}));
   const t=r.tasks[0]; return t?{destId:t.id,...(t.url?{url:t.url}:{})}:null;}catch{return null}
 }
 async create(e:CanonicalEntity,ctx:WriteContext):Promise<WriteResult>{
  if(this.readOnly)throw new Error("Escritor somente-leitura: escrita bloqueada no dry run");
  const d=(id?:string)=>id?ctx.destIdBySource.get(id):undefined;
  switch(e.type){
   case "workspace":return {destId:this.teamId};
   case "project":{const r=await this.http.post(`/team/${this.teamId}/space`,IdResp,{name:e.name});return {destId:r.id,...(r.url?{url:r.url}:{})}}
   case "section":{const space=d(e.projectId);const r=await this.http.post(`/space/${space}/list`,IdResp,{name:e.name});return {destId:r.id}}
   case "task":{const list=d(e.sectionId)??d(e.projectId);const parent=d(e.parentId);
     const assignees=e.assigneeIds.map(id=>ctx.mappedUserIds.get(id)).filter(Boolean);
     const r=await this.http.post(`/list/${list}/task`,IdResp,{name:e.name,description:`${e.description??""}\n\n<!-- ${ctx.marker} -->`,...(parent?{parent}:{}),...(e.dueAt?{due_date:new Date(e.dueAt).getTime()}:{}),...(assignees.length?{assignees}:{}),tags:e.labelIds});
     return {destId:r.id,...(r.url?{url:r.url}:{})}}
   case "checklist":{const r=await this.http.post(`/task/${d(e.taskId)}/checklist`,z.object({checklist:IdResp}),{name:e.name});return {destId:r.checklist.id}}
   case "checklistItem":{const r=await this.http.post(`/checklist/${d(e.checklistId)}/checklist_item`,z.object({checklist_item:IdResp}),{name:e.name,resolved:e.completed});return {destId:r.checklist_item.id}}
   case "comment":{const text=prefixAuthorDate(e.authorName,e.createdAt)+e.text;const r=await this.http.post(`/task/${d(e.taskId)}/comment`,IdResp,{comment_text:text});return {destId:r.id}}
   case "attachment":{const r=await this.http.post(`/task/${d(e.taskId)}/attachment`,IdResp,{name:e.name,url:e.url});return {destId:r.id}}
   case "label":case "customField":case "user":case "status":
     // Não criamos usuários; labels/status/campos são mapeados, não criados um a um.
     return {destId:`mapped-${e.sourceId}`};
  }
 }
}
