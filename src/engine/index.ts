import type {CanonicalEntity,Snapshot,Writer} from "@/core/canonical"; import {allEntities,dependenciesOf,markerFor} from "@/core/canonical";
import {classify,type Classification} from "@/dryrun";
export type MigrationState="draft"|"mapped"|"dry_run_ready"|"running"|"paused"|"completed"|"completed_with_issues"|"failed"|"cancelled";
export interface IdMapRecord{migrationId:string;entityType:string;sourceId:string;destId?:string;destUrl?:string;status:"pending"|"done"|"failed"|"skipped";attempts:number;error?:string;classification?:Classification;reason?:string}
export interface IdMapStore{
 get(m:string,t:string,s:string):Promise<IdMapRecord|undefined>;
 put(r:IdMapRecord):Promise<void>;
 list(m:string):Promise<IdMapRecord[]>;
 deleteMigration(m:string):Promise<void>;
}
export class InMemoryIdMap implements IdMapStore{
 map=new Map<string,IdMapRecord>(); private k=(m:string,t:string,s:string)=>`${m}|${t}|${s}`;
 async get(m:string,t:string,s:string){return this.map.get(this.k(m,t,s))}
 async put(r:IdMapRecord){this.map.set(this.k(r.migrationId,r.entityType,r.sourceId),{...r})}
 async list(m:string){return [...this.map.values()].filter(r=>r.migrationId===m)}
 async deleteMigration(m:string){for(const k of [...this.map.keys()])if(k.startsWith(m+"|"))this.map.delete(k)}
}
export class SimulatedCrash extends Error{}
export interface EngineOpts{migrationId:string;mappedUsers?:Map<string,string>;interruptAfterCreates?:number;failSourceIds?:Set<string>;onlyFailed?:boolean;shouldPause?:()=>boolean;shouldCancel?:()=>boolean;onEvent?:(msg:string)=>void}
export interface EngineResult{state:MigrationState;records:IdMapRecord[];created:number;skipped:number;failed:number;reconciled:number}
export class MigrationEngine{
 state:MigrationState="draft";
 constructor(private store:IdMapStore){}
 async run(snap:Snapshot,writer:Writer,opts:EngineOpts):Promise<EngineResult>{
  this.state="running"; let created=0,skipped=0,failed=0,reconciled=0,createsThisRun=0;
  const entities=allEntities(snap); const byId=new Map(entities.map(e=>[e.sourceId,e]));
  const destIdBySource=new Map<string,string>();
  for(const r of await this.store.list(opts.migrationId)) if(r.status==="done"&&r.destId)destIdBySource.set(r.sourceId,r.destId);
  const mapped=new Set(opts.mappedUsers?.keys()??[]);
  for(const e of entities){
   if(opts.shouldCancel?.()){this.state="cancelled";break}
   if(opts.shouldPause?.()){this.state="paused";break}
   const existing=await this.store.get(opts.migrationId,e.type,e.sourceId);
   if(existing?.status==="done"){skipped++;continue}
   if(opts.onlyFailed&&existing?.status!=="failed"){skipped++;continue}
   const cls=classify(e,writer.capabilities,mapped);
   if(cls.classification==="lost"){await this.store.put({migrationId:opts.migrationId,entityType:e.type,sourceId:e.sourceId,status:"skipped",attempts:(existing?.attempts??0)+1,classification:"lost",...(cls.reason?{reason:cls.reason}:{})});skipped++;continue}
   // Dependências precisam estar done (ordem de criação já garante; aqui é a trava).
   const missing=dependenciesOf(e).filter(dep=>byId.has(dep)&&!destIdBySource.has(dep));
   if(missing.length){failed++;await this.store.put({migrationId:opts.migrationId,entityType:e.type,sourceId:e.sourceId,status:"failed",attempts:(existing?.attempts??0)+1,error:`Dependência não concluída: ${missing.join(",")}`,classification:cls.classification});continue}
   const marker=markerFor(opts.migrationId,e.sourceId);
   // Reconciliação: pending de execução anterior pode já existir no destino.
   if(existing?.status==="pending"){
     const found=await writer.findByMarker(marker);
     if(found){reconciled++;destIdBySource.set(e.sourceId,found.destId);
       await this.store.put({migrationId:opts.migrationId,entityType:e.type,sourceId:e.sourceId,destId:found.destId,...(found.url?{destUrl:found.url}:{}),status:"done",attempts:existing.attempts,classification:cls.classification,...(cls.reason?{reason:cls.reason}:{})});continue}
   }
   await this.store.put({migrationId:opts.migrationId,entityType:e.type,sourceId:e.sourceId,status:"pending",attempts:(existing?.attempts??0)+1,classification:cls.classification,...(cls.reason?{reason:cls.reason}:{})});
   try{
     if(opts.failSourceIds?.has(e.sourceId))throw new Error("Falha simulada do item");
     const res=await writer.create(e,{migrationId:opts.migrationId,marker,destIdBySource,mappedUserIds:opts.mappedUsers??new Map()});
     createsThisRun++;
     if(opts.interruptAfterCreates!==undefined&&createsThisRun>=opts.interruptAfterCreates)
       throw new SimulatedCrash("Worker morto após criar no destino e antes de gravar dest_id");
     destIdBySource.set(e.sourceId,res.destId); created++;
     await this.store.put({migrationId:opts.migrationId,entityType:e.type,sourceId:e.sourceId,destId:res.destId,...(res.url?{destUrl:res.url}:{}),status:"done",attempts:(existing?.attempts??0)+1,classification:cls.classification,...(cls.reason?{reason:cls.reason}:{})});
   }catch(err){
     if(err instanceof SimulatedCrash)throw err;
     failed++;await this.store.put({migrationId:opts.migrationId,entityType:e.type,sourceId:e.sourceId,status:"failed",attempts:(existing?.attempts??0)+1,error:err instanceof Error?err.message:"erro",classification:cls.classification});
   }
  }
  if(this.state==="running")this.state=failed>0?"completed_with_issues":"completed";
  return {state:this.state,records:await this.store.list(opts.migrationId),created,skipped,failed,reconciled};
 }
}
