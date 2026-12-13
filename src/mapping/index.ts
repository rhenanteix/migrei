import {z} from "zod"; import type {Snapshot} from "@/core/canonical";
// A IA só recebe metadados de estrutura. Este tipo é a fronteira: não há campo
// para descrição, comentário ou anexo — e há teste que prova isso.
export interface StructureMetadata{statuses:string[];labels:string[];customFields:{name:string;fieldType:string;options:string[]}[];users:{name:string;email?:string}[]}
export function extractMetadata(s:Snapshot):StructureMetadata{
 return {statuses:s.statuses.map(x=>x.name),labels:s.labels.map(x=>x.name),
  customFields:s.customFields.map(c=>({name:c.name,fieldType:c.fieldType,options:c.options})),
  users:s.users.map(u=>({name:u.name,...(u.email?{email:u.email}:{})}))};
}
export const Suggestion=z.object({kind:z.enum(["status","user","label","customField"]),from:z.string(),to:z.string().nullable(),confidence:z.number().min(0).max(1),reason:z.string()});
export type Suggestion=z.infer<typeof Suggestion>;
export interface AiProvider{suggest(input:{source:StructureMetadata;dest:StructureMetadata}):Promise<unknown>}
export class MockAiProvider implements AiProvider{
 lastInput:unknown;
 async suggest(input:{source:StructureMetadata;dest:StructureMetadata}){
  this.lastInput=input; const out:Suggestion[]=[];
  for(const st of input.source.statuses){const hit=input.dest.statuses.find(d=>d.toLowerCase().includes(st.toLowerCase().slice(0,4)));
   if(hit)out.push({kind:"status",from:st,to:hit,confidence:0.82,reason:"Nome semelhante"});}
  return out;
 }
}
const SYNONYMS:Record<string,string[]>={ "a fazer":["to do","todo","pendente"],"em revisao":["review","em analise","revisao"],"concluido":["done","complete","finalizado"],"urgente":["urgent","prioridade alta"]};
const norm=(s:string)=>s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").trim();
export function deterministicSuggestions(source:StructureMetadata,dest:StructureMetadata):Suggestion[]{
 const out:Suggestion[]=[];
 const match=(kind:Suggestion["kind"],from:string,candidates:string[])=>{
   const exact=candidates.find(c=>norm(c)===norm(from));
   if(exact){out.push({kind,from,to:exact,confidence:1,reason:"Nome igual"});return}
   const syn=SYNONYMS[norm(from)]??[]; const hit=candidates.find(c=>syn.includes(norm(c)));
   if(hit)out.push({kind,from,to:hit,confidence:0.9,reason:"Sinônimo conhecido"});
 };
 for(const s of source.statuses)match("status",s,dest.statuses);
 for(const l of source.labels)match("label",l,dest.labels);
 for(const c of source.customFields)match("customField",c.name,dest.customFields.map(x=>x.name));
 for(const u of source.users){const byEmail=u.email?dest.users.find(d=>d.email&&norm(d.email)===norm(u.email!)):undefined;
   if(byEmail)out.push({kind:"user",from:u.name,to:byEmail.name,confidence:1,reason:"E-mail igual"});
   else match("user",u.name,dest.users.map(x=>x.name));}
 return out;
}
export interface MappingResult{suggestions:Suggestion[];needsReview:Suggestion[];source:"deterministic+ai"|"deterministic"|"manual"}
export async function suggestMapping(source:StructureMetadata,dest:StructureMetadata,ai?:AiProvider,threshold=0.7):Promise<MappingResult>{
 const det=deterministicSuggestions(source,dest); const covered=new Set(det.map(s=>s.kind+":"+s.from));
 let all=[...det]; let usedAi=false;
 if(ai){try{const raw=await ai.suggest({source,dest}); const parsed=z.array(Suggestion).parse(raw); usedAi=true;
   for(const s of parsed)if(!covered.has(s.kind+":"+s.from))all.push(s);
 }catch{/* IA falhou/lixo: cai para manual sem quebrar */}}
 return {suggestions:all.filter(s=>s.confidence>=threshold),needsReview:all.filter(s=>s.confidence<threshold),source:usedAi?"deterministic+ai":"deterministic"};
}
