import {z} from "zod"; import type {Reader,Snapshot} from "@/core/canonical"; import type {HttpClient} from "@/core/http"; import {trelloConfig} from "./config";
const Board=z.object({id:z.string(),name:z.string(),url:z.string().optional()});
const List=z.object({id:z.string(),name:z.string(),closed:z.boolean().optional()});
const Card=z.object({id:z.string(),name:z.string(),desc:z.string().optional(),idList:z.string(),idMembers:z.array(z.string()).default([]),idLabels:z.array(z.string()).default([]),due:z.string().nullable().optional(),closed:z.boolean().optional(),url:z.string().optional(),dateLastActivity:z.string().optional()});
const Action=z.object({id:z.string(),type:z.string(),date:z.string().optional(),memberCreator:z.object({id:z.string(),fullName:z.string().optional()}).optional(),data:z.object({text:z.string().optional()}).optional()});
const Checklist=z.object({id:z.string(),name:z.string(),idCard:z.string(),checkItems:z.array(z.object({id:z.string(),name:z.string(),state:z.string().optional()})).default([])});
const Attachment=z.object({id:z.string(),name:z.string(),url:z.string().optional(),bytes:z.number().nullable().optional()});
const Member=z.object({id:z.string(),fullName:z.string().optional(),username:z.string().optional(),email:z.string().optional()});
const Label=z.object({id:z.string(),name:z.string().optional(),color:z.string().nullable().optional()});
export class TrelloReader implements Reader{
 tool="trello"; constructor(private http:HttpClient,private boardId:string){}
 async read(opts:{includeArchived?:boolean}={}):Promise<Snapshot>{
  const board=await this.http.get(`/boards/${this.boardId}`,Board);
  const lists=await this.http.get(`/boards/${this.boardId}/lists?filter=${opts.includeArchived?"all":"open"}`,z.array(List));
  const cardsAll=await this.http.get(`/boards/${this.boardId}/cards?filter=${opts.includeArchived?"all":"visible"}`,z.array(Card));
  const members=await this.http.get(`/boards/${this.boardId}/members`,z.array(Member)).catch(()=>[]);
  const labels=await this.http.get(`/boards/${this.boardId}/labels`,z.array(Label)).catch(()=>[]);
  const snap:Snapshot={source:"trello",projects:[{type:"project",sourceId:board.id,sourceType:"trello",name:board.name,...(board.url?{sourceUrl:board.url}:{})}],
   sections:lists.map(l=>({type:"section",sourceId:l.id,sourceType:"trello",name:l.name,projectId:board.id})),
   tasks:cardsAll.map(c=>({type:"task",sourceId:c.id,sourceType:"trello",name:c.name,projectId:board.id,sectionId:c.idList,...(c.desc?{description:c.desc}:{}),assigneeIds:c.idMembers??[],labelIds:c.idLabels??[],...(c.due?{dueAt:c.due}:{}),completed:false,customFieldValues:{},archived:!!c.closed,...(c.url?{sourceUrl:c.url}:{})})),
   checklists:[],checklistItems:[],comments:[],attachments:[],
   labels:labels.map(l=>({type:"label",sourceId:l.id,sourceType:"trello",name:l.name||l.color||"label",...(l.color?{color:l.color}:{})})),
   customFields:[],users:members.map(m=>({type:"user",sourceId:m.id,sourceType:"trello",name:m.fullName??m.username??m.id,...(m.email?{email:m.email}:{})})),
   statuses:lists.map(l=>({type:"status",sourceId:`status-${l.id}`,sourceType:"trello",name:l.name,sectionId:l.id}))};
  for(const card of cardsAll){
   const cls=await this.http.get(`/cards/${card.id}/checklists`,z.array(Checklist)).catch(()=>[]);
   for(const cl of cls){snap.checklists.push({type:"checklist",sourceId:cl.id,sourceType:"trello",name:cl.name,taskId:card.id});
     for(const it of cl.checkItems??[])snap.checklistItems.push({type:"checklistItem",sourceId:it.id,sourceType:"trello",name:it.name,checklistId:cl.id,completed:it.state==="complete"});}
   // Paginação de comentários: actions com before=último id, além da 1ª página.
   let before=""; for(;;){const page=await this.http.get(`/cards/${card.id}/actions?filter=commentCard&limit=${trelloConfig.pageSize}${before?`&before=${before}`:""}`,z.array(Action));
     for(const a of page) if(a.data?.text) snap.comments.push({type:"comment",sourceId:a.id,sourceType:"trello",name:"Comentário",taskId:card.id,text:a.data.text,...(a.memberCreator?{authorId:a.memberCreator.id,authorName:a.memberCreator.fullName??""}:{}),...(a.date?{createdAt:a.date}:{})});
     if(page.length<trelloConfig.pageSize)break; before=page[page.length-1]!.id;}
   const atts=await this.http.get(`/cards/${card.id}/attachments`,z.array(Attachment)).catch(()=>[]);
   for(const a of atts)snap.attachments.push({type:"attachment",sourceId:a.id,sourceType:"trello",name:a.name,taskId:card.id,...(a.url?{url:a.url}:{}),...(a.bytes?{sizeBytes:a.bytes}:{})});
  }
  return snap;
 }
}
