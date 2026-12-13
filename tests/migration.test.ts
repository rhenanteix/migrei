import {describe,it,expect} from "vitest";
import {canonicalFixtureSnapshot} from "@/core/fixtures"; import {asanaFixtureSnapshot} from "@/connectors/asana/fixtures";
import {SimulatedWriter} from "@/core/simulated"; import {clickupCapabilities} from "@/connectors/clickup/capabilities";
import {notionCapabilities} from "@/connectors/notion/capabilities"; import {InMemoryIdMap,MigrationEngine,SimulatedCrash} from "@/engine";
import {allEntities,dependenciesOf} from "@/core/canonical"; import {dryRun} from "@/dryrun";
const caps={clickup:clickupCapabilities,notion:notionCapabilities};
describe("migração simulada ponta a ponta",()=>{
 it("Trello->ClickUp: contagem exata (3 listas, 50 cards, 10 subtarefas, 8 checklists, 100 comentários, 12 anexos)",async()=>{
  const snap=canonicalFixtureSnapshot(); expect(snap.sections).toHaveLength(3);
  expect(snap.tasks.filter(t=>!t.parentId)).toHaveLength(50); expect(snap.tasks.filter(t=>t.parentId)).toHaveLength(10);
  expect(snap.checklists).toHaveLength(8); expect(snap.comments).toHaveLength(100); expect(snap.attachments).toHaveLength(12);
  const writer=new SimulatedWriter("clickup",clickupCapabilities);
  const res=await new MigrationEngine(new InMemoryIdMap()).run(snap,writer,{migrationId:"m1"});
  expect(res.state).toBe("completed"); expect(writer.store.size).toBe(allEntities(snap).length);
  const byType=writer.countByType(); for(const e of allEntities(snap))expect(byType[e.type]).toBeGreaterThan(0);
  expect(byType.task).toBe(60); expect(byType.comment).toBe(100); expect(byType.attachment).toBe(12);
 });
 it("rodar duas vezes não duplica",async()=>{
  const snap=canonicalFixtureSnapshot(); const writer=new SimulatedWriter("clickup",clickupCapabilities);
  const engine=new MigrationEngine(new InMemoryIdMap());
  await engine.run(snap,writer,{migrationId:"m2"}); const size=writer.store.size;
  const second=await engine.run(snap,writer,{migrationId:"m2"});
  expect(writer.store.size).toBe(size); expect(second.created).toBe(0);
 });
 it("caos: matar no meio e retomar = zero duplicados, zero perdidos",async()=>{
  const snap=canonicalFixtureSnapshot(); const writer=new SimulatedWriter("clickup",clickupCapabilities);
  const engine=new MigrationEngine(new InMemoryIdMap());
  for(const killAt of [5,40,90]){await expect(engine.run(snap,writer,{migrationId:"chaos",interruptAfterCreates:killAt})).rejects.toBeInstanceOf(SimulatedCrash)}
  const res=await engine.run(snap,writer,{migrationId:"chaos"});
  expect(res.state).toBe("completed"); expect(writer.store.size).toBe(allEntities(snap).length);
  expect(new Set(writer.creationLog).size).toBe(writer.creationLog.length);
 });
 it("ordem: nenhum item antes da dependência",async()=>{
  const snap=canonicalFixtureSnapshot(); const writer=new SimulatedWriter("notion",notionCapabilities);
  await new MigrationEngine(new InMemoryIdMap()).run(snap,writer,{migrationId:"ord"});
  const pos=new Map(writer.creationLog.map((id,i)=>[id,i]));
  for(const e of allEntities(snap))for(const dep of dependenciesOf(e))if(pos.has(dep))expect(pos.get(dep)!).toBeLessThan(pos.get(e.sourceId)!);
 });
 it("falha isolada vira completed_with_issues e reprocessa só failed",async()=>{
  const snap=canonicalFixtureSnapshot(); const writer=new SimulatedWriter("clickup",clickupCapabilities);
  const engine=new MigrationEngine(new InMemoryIdMap());
  const res=await engine.run(snap,writer,{migrationId:"fail",failSourceIds:new Set(["card-1"])});
  expect(res.state).toBe("completed_with_issues"); expect(res.failed).toBeGreaterThan(0);
  const retry=await engine.run(snap,writer,{migrationId:"fail",onlyFailed:true});
  expect(retry.failed).toBe(0);
 });
 it("pausar e cancelar",async()=>{
  const snap=canonicalFixtureSnapshot();
  const paused=await new MigrationEngine(new InMemoryIdMap()).run(snap,new SimulatedWriter("clickup",clickupCapabilities),{migrationId:"p",shouldPause:()=>true});
  expect(paused.state).toBe("paused");
  const cancelled=await new MigrationEngine(new InMemoryIdMap()).run(snap,new SimulatedWriter("clickup",clickupCapabilities),{migrationId:"c",shouldCancel:()=>true});
  expect(cancelled.state).toBe("cancelled");
 });
 for(const [srcName,make] of [["trello",canonicalFixtureSnapshot],["asana",asanaFixtureSnapshot]] as const)
  for(const dest of ["clickup","notion"] as const)
   it(`${srcName}->${dest}: contagem + idempotência`,async()=>{
    const snap=make(); const writer=new SimulatedWriter(dest,caps[dest]);
    const engine=new MigrationEngine(new InMemoryIdMap());
    const dry=dryRun(snap,caps[dest]);
    const res=await engine.run(snap,writer,{migrationId:`${srcName}-${dest}`});
    expect(res.state).toBe("completed");
    expect(writer.store.size).toBe(allEntities(snap).length-dry.totals.lost);
    await engine.run(snap,writer,{migrationId:`${srcName}-${dest}`});
    expect(writer.store.size).toBe(allEntities(snap).length-dry.totals.lost);
   });
});
