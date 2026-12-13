import {describe,it,expect,beforeAll,afterAll,afterEach} from "vitest";
import {http,HttpResponse} from "msw"; import {setupServer} from "msw/node";
import {createTrelloClient} from "@/connectors/trello/client"; import {TrelloReader} from "@/connectors/trello/reader";
import {createClickupClient} from "@/connectors/clickup/client"; import {ClickUpWriter} from "@/connectors/clickup/writer";
import {createAsanaClient} from "@/connectors/asana/client"; import {AsanaReader} from "@/connectors/asana/reader";
import {createNotionClient} from "@/connectors/notion/client"; import {NotionWriter} from "@/connectors/notion/writer";
import {HttpClient} from "@/core/http"; import {z} from "zod";
const noSleep=async()=>{};
let clickupCalls=0; const clickupCreated:unknown[]=[];
const server=setupServer(
 http.get("https://api.trello.com/1/boards/b1",()=>HttpResponse.json({id:"b1",name:"Board"})),
 http.get("https://api.trello.com/1/boards/b1/lists",()=>HttpResponse.json([{id:"l1",name:"A fazer"}])),
 http.get("https://api.trello.com/1/boards/b1/cards",()=>HttpResponse.json([{id:"c1",name:"Card 1",idList:"l1",idMembers:[],idLabels:[]}])),
 http.get("https://api.trello.com/1/boards/b1/members",()=>HttpResponse.json([{id:"u1",fullName:"Maria",email:"maria@empresa.com"}])),
 http.get("https://api.trello.com/1/boards/b1/labels",()=>HttpResponse.json([])),
 http.get("https://api.trello.com/1/cards/c1/checklists",()=>HttpResponse.json([{id:"cl1",name:"Check",idCard:"c1",checkItems:[{id:"i1",name:"Item",state:"complete"}]}])),
 http.get("https://api.trello.com/1/cards/c1/actions",({request})=>{
   const url=new URL(request.url); const before=url.searchParams.get("before");
   // pageSize do config = 50; devolve 50 na 1ª página e 3 na 2ª para provar paginação.
   if(!before)return HttpResponse.json(Array.from({length:50},(_,i)=>({id:`a${i+1}`,type:"commentCard",date:"2024-03-12T10:00:00Z",memberCreator:{id:"u1",fullName:"Maria"},data:{text:`c${i+1}`}})));
   return HttpResponse.json(Array.from({length:3},(_,i)=>({id:`a${51+i}`,type:"commentCard",memberCreator:{id:"u1",fullName:"Maria"},data:{text:`c${51+i}`}})));
 }),
 http.get("https://api.trello.com/1/cards/c1/attachments",()=>HttpResponse.json([{id:"at1",name:"doc.pdf",url:"https://files.example/doc.pdf",bytes:100}])),
 http.post("https://api.clickup.com/api/v2/list/:list/task",async({request})=>{
   clickupCalls++; if(clickupCalls%3===1)return new HttpResponse(null,{status:429,headers:{"retry-after":"0"}});
   clickupCreated.push(await request.json()); return HttpResponse.json({id:`task-${clickupCalls}`,url:"https://clickup.example/t"});
 }),
 http.get("https://app.asana.com/api/1.0/projects/p1",()=>HttpResponse.json({data:{gid:"p1",name:"Projeto"}})),
 http.get("https://app.asana.com/api/1.0/projects/p1/sections",()=>HttpResponse.json({data:[{gid:"s1",name:"Seção"}],next_page:null})),
 http.get("https://app.asana.com/api/1.0/projects/p1/tasks",()=>HttpResponse.json({data:[{gid:"t1",name:"Tarefa",tags:[],memberships:[{section:{gid:"s1"}}],custom_fields:[]}],next_page:null})),
 http.get("https://app.asana.com/api/1.0/tasks/t1/subtasks",()=>HttpResponse.json({data:[],next_page:null})),
 http.get("https://app.asana.com/api/1.0/tasks/t1/stories",()=>HttpResponse.json({data:[
   {gid:"st1",type:"comment",text:"oi",created_by:{gid:"u1",name:"Maria"}},
   {gid:"st2",type:"system",resource_subtype:"assigned",text:"sistema"}],next_page:null})),
 http.get("https://app.asana.com/api/1.0/tasks/t1/attachments",()=>HttpResponse.json({data:[],next_page:null})),
 http.post("https://api.notion.com/v1/pages",()=>HttpResponse.json({id:"page-1",url:"https://notion.example/page-1"})),
);
beforeAll(()=>server.listen({onUnhandledRequest:"error"}));
afterEach(()=>server.resetHandlers());
afterAll(()=>server.close());
describe("conectores via MSW (HTTP real dos clientes, APIs simuladas)",()=>{
 it("Trello: lê board e pagina comentários além da 1ª página (53)",async()=>{
  const snap=await new TrelloReader(createTrelloClient("tok",{sleep:noSleep}),"b1").read();
  expect(snap.tasks).toHaveLength(1); expect(snap.comments).toHaveLength(53); expect(snap.attachments).toHaveLength(1);
  expect(snap.checklistItems[0]!.completed).toBe(true);
 });
 it("Asana: ignora stories de sistema",async()=>{
  const snap=await new AsanaReader(createAsanaClient("tok",{sleep:noSleep}),"p1").read();
  expect(snap.comments).toHaveLength(1); expect(snap.comments[0]!.text).toBe("oi");
 });
 it("ClickUp: 429 com Retry-After é respeitado e a criação conclui com marcador",async()=>{
  clickupCalls=0; clickupCreated.length=0;
  const writer=new ClickUpWriter(createClickupClient("tok",{sleep:noSleep}),"team1");
  const task={type:"task" as const,sourceId:"c1",sourceType:"trello",name:"Card",projectId:"b1",sectionId:"l1",assigneeIds:[],labelIds:[],completed:false,customFieldValues:{},archived:false};
  const res=await writer.create(task,{migrationId:"m",marker:"migrei:m:c1",destIdBySource:new Map([["l1","list-9"]]),mappedUserIds:new Map()});
  expect(res.destId).toBeTruthy(); expect(clickupCalls).toBeGreaterThan(1);
  expect(JSON.stringify(clickupCreated)).toContain("migrei:m:c1");
 });
 it("Notion: tarefa vira página com marcador",async()=>{
  const writer=new NotionWriter(createNotionClient("tok",{sleep:noSleep}),"parent1");
  const task={type:"task" as const,sourceId:"c1",sourceType:"trello",name:"Card",projectId:"b1",assigneeIds:[],labelIds:[],completed:false,customFieldValues:{},archived:false};
  const res=await writer.create(task,{migrationId:"m",marker:"migrei:m:c1",destIdBySource:new Map([["b1","db-1"]]),mappedUserIds:new Map()});
  expect(res.destId).toBe("page-1");
 });
 it("resposta externa inesperada vira erro explícito (Zod), não crash silencioso",async()=>{
  server.use(http.get("https://example.test/x",()=>HttpResponse.json({errado:true})));
  const client=new HttpClient({config:{tool:"t",baseUrl:"https://example.test",requestsPerMinute:1000,pageSize:10,attachmentMaxBytes:1,maxRetries:0,baseDelayMs:1,docsUrl:"",notes:""},sleep:noSleep});
  await expect(client.get("/x",z.object({id:z.string()}))).rejects.toThrow(/inesperada/);
 });
 it("contrato compartilhado: todo leitor tem tool/read, todo escritor tem capabilities/create/findByMarker",()=>{
  const readers=[new TrelloReader(createTrelloClient("t"),"b"),new AsanaReader(createAsanaClient("t"),"p")];
  const writers=[new ClickUpWriter(createClickupClient("t"),"team"),new NotionWriter(createNotionClient("t"),"parent")];
  for(const r of readers){expect(r.tool).toBeTruthy();expect(typeof r.read).toBe("function")}
  for(const w of writers){expect(w.capabilities.tool).toBe(w.tool);expect(typeof w.create).toBe("function");expect(typeof w.findByMarker).toBe("function");
   expect(w.capabilities.usuariosCriaveis).toBe(false)}
 });
});
