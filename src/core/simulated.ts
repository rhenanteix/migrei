import type {CanonicalEntity,Capabilities,WriteContext,WriteResult,Writer} from "./canonical";
import {prefixAuthorDate} from "./canonical";
export interface StoredDest{destId:string;marker:string;entityType:string;name:string;text?:string;url:string;parentDestId?:string}
// Escritor simulado em memória: usado em demo/testes (MSW cobre o HTTP real dos clientes).
// Persiste marcador e permite reconciliação; NÃO é usado com credenciais reais.
export class SimulatedWriter implements Writer{
 store=new Map<string,StoredDest>(); byMarker=new Map<string,StoredDest>(); private seq=0; creationLog:string[]=[]; writeAttempts=0;
 constructor(public tool:string,public capabilities:Capabilities,public readOnly=false){}
 async create(e:CanonicalEntity,ctx:WriteContext):Promise<WriteResult>{
  if(this.readOnly) throw new Error("Escritor somente-leitura: escrita bloqueada no dry run");
  this.writeAttempts++;
  const existing=this.byMarker.get(ctx.marker); if(existing) return {destId:existing.destId,url:existing.url};
  const destId=`${this.tool}-${++this.seq}`;
  let text:string|undefined;
  if(e.type==="comment") text=(!this.capabilities.preservaAutorComentario||!this.capabilities.preservaDataComentario)?prefixAuthorDate(e.authorName,e.createdAt)+e.text:e.text;
  if(e.type==="task") text=`${e.description??""}\n\n<!-- ${ctx.marker} -->`;
  const rec:StoredDest={destId,marker:ctx.marker,entityType:e.type,name:e.name,...(text?{text}:{}),url:`https://${this.tool}.example/${destId}`};
  this.store.set(destId,rec); this.byMarker.set(ctx.marker,rec); this.creationLog.push(e.sourceId);
  return {destId,url:rec.url};
 }
 async findByMarker(marker:string){const r=this.byMarker.get(marker);return r?{destId:r.destId,url:r.url}:null}
 async listDestIds(){return [...this.store.keys()]}
 countByType(){const m:Record<string,number>={};for(const r of this.store.values())m[r.entityType]=(m[r.entityType]??0)+1;return m}
}
