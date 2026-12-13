import {describe,it,expect} from "vitest";
import {canonicalFixtureSnapshot} from "@/core/fixtures"; import {SimulatedWriter} from "@/core/simulated";
import {clickupCapabilities} from "@/connectors/clickup/capabilities"; import {notionCapabilities} from "@/connectors/notion/capabilities";
import {dryRun} from "@/dryrun"; import {InMemoryIdMap,MigrationEngine} from "@/engine";
import {extractMetadata,suggestMapping,MockAiProvider,deterministicSuggestions} from "@/mapping";
describe("dry run",()=>{
 it("não escreve nada (escritor read-only lança) e classifica exact/adapted/lost",async()=>{
  const snap=canonicalFixtureSnapshot(); const writer=new SimulatedWriter("clickup",clickupCapabilities,true);
  const dry=dryRun(snap,clickupCapabilities);
  expect(writer.writeAttempts).toBe(0); expect(writer.store.size).toBe(0);
  expect(dry.totals.exact+dry.totals.adapted+dry.totals.lost).toBe(dry.items.length);
  expect(dry.weightedFidelity).toBeGreaterThan(dry.fidelity);
  await expect(writer.create(snap.tasks[0]!,{migrationId:"x",marker:"migrei:x:card-1",destIdBySource:new Map(),mappedUserIds:new Map()})).rejects.toThrow(/somente-leitura/);
 });
 it("consistência: dry run bate com execução real simulada (diferença 0)",async()=>{
  const snap=canonicalFixtureSnapshot(); const dry=dryRun(snap,notionCapabilities);
  const writer=new SimulatedWriter("notion",notionCapabilities);
  const res=await new MigrationEngine(new InMemoryIdMap()).run(snap,writer,{migrationId:"cons"});
  const real={exact:0,adapted:0,lost:0}; for(const r of res.records)if(r.classification)real[r.classification]++;
  expect(real).toEqual(dry.totals);
 });
 it("anexo acima do limite do Notion é lost com motivo",()=>{
  const snap=canonicalFixtureSnapshot(); snap.attachments[0]!.sizeBytes=notionCapabilities.anexosMaxBytes+1;
  const dry=dryRun(snap,notionCapabilities); expect(dry.totals.lost).toBe(1); expect(dry.losses[0]!.reason).toMatch(/limite/);
 });
});
describe("mapeamento + IA",()=>{
 it("IA só recebe metadados: nenhum comentário/descrição/anexo",async()=>{
  const snap=canonicalFixtureSnapshot(); const ai=new MockAiProvider();
  const meta=extractMetadata(snap);
  await suggestMapping(meta,{statuses:["Review"],labels:[],customFields:[],users:[]},ai);
  const sent=JSON.stringify(ai.lastInput);
  expect(sent).not.toContain("Texto do comentário"); expect(sent).not.toContain("Descrição do card"); expect(sent).not.toContain("arquivo-1.pdf");
 });
 it("regras determinísticas: nome igual, e-mail igual, sinônimo",()=>{
  const s=deterministicSuggestions(
   {statuses:["Em revisão"],labels:["Urgente"],customFields:[],users:[{name:"Maria",email:"maria@empresa.com"}]},
   {statuses:["Review"],labels:["Urgente"],customFields:[],users:[{name:"Maria Silva",email:"maria@empresa.com"}]});
  expect(s.find(x=>x.kind==="status")?.to).toBe("Review");
  expect(s.find(x=>x.kind==="user")?.reason).toBe("E-mail igual");
 });
 it("IA indisponível/lixo cai para manual sem quebrar",async()=>{
  const meta=extractMetadata(canonicalFixtureSnapshot());
  const broken={suggest:async()=>{throw new Error("down")}};
  const garbage={suggest:async()=>({lixo:true})};
  expect((await suggestMapping(meta,meta,broken)).suggestions.length).toBeGreaterThan(0);
  expect((await suggestMapping(meta,meta,garbage)).source).toBe("deterministic");
 });
});
