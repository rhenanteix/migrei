import {z} from "zod";
export const EntityType=z.enum(["workspace","project","section","task","checklist","checklistItem","comment","attachment","label","customField","user","status"]);
export type EntityType=z.infer<typeof EntityType>;
export const CREATION_ORDER:EntityType[]=["workspace","project","section","label","customField","user","status","task","checklist","checklistItem","comment","attachment"];
export const orderIndex=(t:EntityType)=>CREATION_ORDER.indexOf(t);
const base={sourceId:z.string().min(1),sourceType:z.string().min(1),name:z.string(),createdAt:z.string().optional(),authorId:z.string().optional(),authorName:z.string().optional(),sourceUrl:z.string().url().optional()};
export const Workspace=z.object({type:z.literal("workspace"),...base});
export const Project=z.object({type:z.literal("project"),...base,workspaceId:z.string().optional(),description:z.string().optional()});
export const Section=z.object({type:z.literal("section"),...base,projectId:z.string()});
export const Task=z.object({type:z.literal("task"),...base,projectId:z.string(),sectionId:z.string().optional(),parentId:z.string().optional(),description:z.string().optional(),statusId:z.string().optional(),assigneeIds:z.array(z.string()).default([]),labelIds:z.array(z.string()).default([]),dueAt:z.string().optional(),completed:z.boolean().default(false),customFieldValues:z.record(z.string(),z.unknown()).default({}),archived:z.boolean().default(false)});
export const Checklist=z.object({type:z.literal("checklist"),...base,taskId:z.string()});
export const ChecklistItem=z.object({type:z.literal("checklistItem"),...base,checklistId:z.string(),completed:z.boolean().default(false),assigneeId:z.string().optional(),dueAt:z.string().optional()});
export const Comment=z.object({type:z.literal("comment"),...base,taskId:z.string(),text:z.string()});
export const Attachment=z.object({type:z.literal("attachment"),...base,taskId:z.string(),url:z.string().optional(),sizeBytes:z.number().nonnegative().optional(),mimeType:z.string().optional()});
export const Label=z.object({type:z.literal("label"),...base,color:z.string().optional()});
export const CustomField=z.object({type:z.literal("customField"),...base,fieldType:z.string(),options:z.array(z.string()).default([])});
export const User=z.object({type:z.literal("user"),...base,email:z.string().email().optional()});
export const Status=z.object({type:z.literal("status"),...base,sectionId:z.string().optional()});
export const CanonicalEntity=z.discriminatedUnion("type",[Workspace,Project,Section,Task,Checklist,ChecklistItem,Comment,Attachment,Label,CustomField,User,Status]);
export type CanonicalEntity=z.infer<typeof CanonicalEntity>;
export type TaskEntity=z.infer<typeof Task>;
export interface Snapshot{source:string;workspace?:z.infer<typeof Workspace>;projects:z.infer<typeof Project>[];sections:z.infer<typeof Section>[];tasks:TaskEntity[];checklists:z.infer<typeof Checklist>[];checklistItems:z.infer<typeof ChecklistItem>[];comments:z.infer<typeof Comment>[];attachments:z.infer<typeof Attachment>[];labels:z.infer<typeof Label>[];customFields:z.infer<typeof CustomField>[];users:z.infer<typeof User>[];statuses:z.infer<typeof Status>[]}
export function allEntities(s:Snapshot):CanonicalEntity[]{
 const arr:CanonicalEntity[]=[...(s.workspace?[s.workspace]:[]),...s.projects,...s.sections,...s.labels,...s.customFields,...s.users,...s.statuses,...s.tasks,...s.checklists,...s.checklistItems,...s.comments,...s.attachments];
 return arr.sort((a,b)=>orderIndex(a.type)-orderIndex(b.type)||depth(s,a)-depth(s,b));
}
function depth(s:Snapshot,e:CanonicalEntity):number{ if(e.type!=="task"||!e.parentId)return 0; const p=s.tasks.find(t=>t.sourceId===e.parentId); return p?1+depth(s,p):1; }
export function dependenciesOf(e:CanonicalEntity):string[]{
 switch(e.type){
  case "project":return e.workspaceId?[e.workspaceId]:[];
  case "section":return [e.projectId];
  case "task":return [e.projectId,...(e.parentId?[e.parentId]:[]),...(e.sectionId?[e.sectionId]:[])];
  case "checklist":return [e.taskId];
  case "checklistItem":return [e.checklistId];
  case "comment":case "attachment":return [e.taskId];
  default:return [];
 }
}
export const Capabilities=z.object({
 tool:z.string(),preservaDataOriginal:z.boolean(),preservaAutorComentario:z.boolean(),preservaDataComentario:z.boolean(),
 subtarefas:z.boolean(),checklists:z.boolean(),checklistItems:z.boolean(),camposCustomizados:z.boolean(),labels:z.boolean(),
 anexos:z.boolean(),anexosMaxBytes:z.number(),statusPorLista:z.boolean(),usuariosCriaveis:z.boolean(),
 marcadorIdempotencia:z.enum(["descricao","campo_customizado","bloco","propriedade"]),
 limiteBlocosPorRequisicao:z.number().optional(),observacoes:z.array(z.string()).default([])
});
export type Capabilities=z.infer<typeof Capabilities>;
export interface Reader{tool:string;read(opts?:{includeArchived?:boolean}):Promise<Snapshot>}
export interface WriteContext{migrationId:string;marker:string;destIdBySource:Map<string,string>;mappedUserIds:Map<string,string>}
export interface WriteResult{destId:string;url?:string}
export interface Writer{tool:string;capabilities:Capabilities;readOnly?:boolean;create(e:CanonicalEntity,ctx:WriteContext):Promise<WriteResult>;findByMarker(marker:string):Promise<WriteResult|null>;listDestIds?():Promise<string[]>}
export const markerFor=(migrationId:string,sourceId:string)=>`migrei:${migrationId}:${sourceId}`;
export function prefixAuthorDate(author?:string,date?:string):string{
 const d=date?new Date(date).toLocaleDateString("pt-BR",{timeZone:"UTC"}):"data desconhecida";
 return `[${author??"autor desconhecido"}, ${d}] `;
}
