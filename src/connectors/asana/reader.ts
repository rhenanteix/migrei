import {z} from "zod"; import type {Reader,Snapshot} from "@/core/canonical"; import type {HttpClient} from "@/core/http"; import {asanaConfig} from "./config";
const paged=<T extends z.ZodTypeAny>(item:T)=>z.object({data:z.array(item),next_page:z.object({offset:z.string()}).nullable().optional()});
const Project=z.object({gid:z.string(),name:z.string()});
const Section=z.object({gid:z.string(),name:z.string()});
const Task=z.object({gid:z.string(),name:z.string(),notes:z.string().optional(),completed:z.boolean().optional(),due_at:z.string().nullable().optional(),assignee:z.object({gid:z.string(),name:z.string().optional(),email:z.string().optional()}).nullable().optional(),tags:z.array(z.object({gid:z.string(),name:z.string()})).default([]),memberships:z.array(z.object({section:z.object({gid:z.string()}).nullable().optional()})).default([]),custom_fields:z.array(z.object({gid:z.string(),name:z.string(),type:z.string().optional(),display_value:z.string().nullable().optional()})).default([]),created_at:z.string().optional(),permalink_url:z.string().optional(),parent:z.object({gid:z.string()}).nullable().optional()});
const Story=z.object({gid:z.string(),type:z.string(),resource_subtype:z.string().optional(),text:z.string().optional(),created_at:z.string().optional(),created_by:z.object({gid:z.string(),name:z.string().optional()}).optional()});
const Attachment=z.object({gid:z.string(),name:z.string().optional(),download_url:z.string().nullable().optional(),size:z.number().optional()});
export class AsanaReader implements Reader{
 tool="asana"; constructor(private http:HttpClient,private projectGid:string){}
 private async all<T>(path:string,item:z.ZodType<T,z.ZodTypeDef,unknown>):Promise<T[]>{
  const out:T[]=[]; let offset=""; for(;;){const sep=path.includes("?")?"&":"?";
   const page=await this.http.get(`${path}${sep}limit=${asanaConfig.pageSize}${offset?`&offset=${encodeURIComponent(offset)}`:""}`,paged(item));
   out.push(...page.data); if(!page.next_page?.offset)break; offset=page.next_page.offset;}
  return out;
 }
 async read():Promise<Snapshot>{
  const proj=await this.http.get(`/projects/${this.projectGid}`,z.object({data:Project}));
  const sections=await this.all(`/projects/${this.projectGid}/sections`,Section);
  const tasks=await this.all(`/projects/${this.projectGid}/tasks?opt_fields=name,notes,completed,due_at,assignee.name,assignee.email,tags.name,memberships.section,custom_fields,created_at,permalink_url,parent`,Task);
  const snap:Snapshot={source:"asana",projects:[{type:"project",sourceId:proj.data.gid,sourceType:"asana",name:proj.data.name}],
   sections:sections.map(s=>({type:"section",sourceId:s.gid,sourceType:"asana",name:s.name,projectId:proj.data.gid})),
   tasks:[],checklists:[],checklistItems:[],comments:[],attachments:[],labels:[],customFields:[],users:[],
   statuses:sections.map(s=>({type:"status",sourceId:`status-${s.gid}`,sourceType:"asana",name:s.name,sectionId:s.gid}))};
  const userSeen=new Set<string>(),labelSeen=new Set<string>(),cfSeen=new Set<string>();
  const addTask=(t:z.output<typeof Task>,parentId?:string)=>{
   snap.tasks.push({type:"task",sourceId:t.gid,sourceType:"asana",name:t.name,projectId:proj.data.gid,...((t.memberships??[])[0]?.section?{sectionId:(t.memberships??[])[0]!.section!.gid}:{}),...(parentId||t.parent?{parentId:parentId??t.parent!.gid}:{}),...(t.notes?{description:t.notes}:{}),assigneeIds:t.assignee?[t.assignee.gid]:[],labelIds:(t.tags??[]).map(x=>x.gid),...(t.due_at?{dueAt:t.due_at}:{}),completed:!!t.completed,customFieldValues:Object.fromEntries((t.custom_fields??[]).map(c=>[c.gid,c.display_value])),archived:false,...(t.created_at?{createdAt:t.created_at}:{}),...(t.permalink_url?{sourceUrl:t.permalink_url}:{})});
   if(t.assignee&&!userSeen.has(t.assignee.gid)){userSeen.add(t.assignee.gid);snap.users.push({type:"user",sourceId:t.assignee.gid,sourceType:"asana",name:t.assignee.name??t.assignee.gid,...(t.assignee.email?{email:t.assignee.email}:{})});}
   for(const tag of t.tags??[]) if(!labelSeen.has(tag.gid)){labelSeen.add(tag.gid);snap.labels.push({type:"label",sourceId:tag.gid,sourceType:"asana",name:tag.name});}
   for(const cf of t.custom_fields??[]) if(!cfSeen.has(cf.gid)){cfSeen.add(cf.gid);snap.customFields.push({type:"customField",sourceId:cf.gid,sourceType:"asana",name:cf.name,fieldType:cf.type??"text",options:[]});}
  };
  for(const t of tasks){addTask(t);
   const subs=await this.all(`/tasks/${t.gid}/subtasks?opt_fields=name,notes,completed,due_at,assignee.name,tags.name,custom_fields,created_at`,Task).catch(()=>[]);
   for(const s of subs)addTask(s,t.gid);
   const stories=await this.all(`/tasks/${t.gid}/stories?opt_fields=type,resource_subtype,text,created_at,created_by.name`,Story).catch(()=>[]);
   for(const st of stories){ if(st.type!=="comment"&&st.resource_subtype!=="comment_added")continue; if(!st.text)continue;
     snap.comments.push({type:"comment",sourceId:st.gid,sourceType:"asana",name:"Comentário",taskId:t.gid,text:st.text,...(st.created_by?{authorId:st.created_by.gid,authorName:st.created_by.name??""}:{}),...(st.created_at?{createdAt:st.created_at}:{})});}
   const atts=await this.all(`/tasks/${t.gid}/attachments?opt_fields=name,download_url,size`,Attachment).catch(()=>[]);
   for(const a of atts)snap.attachments.push({type:"attachment",sourceId:a.gid,sourceType:"asana",name:a.name??"anexo",taskId:t.gid,...(a.download_url?{url:a.download_url}:{}),...(a.size?{sizeBytes:a.size}:{})});
  }
  return snap;
 }
}
