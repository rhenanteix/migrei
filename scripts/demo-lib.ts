import {canonicalFixtureSnapshot} from "../src/core/fixtures";
import {SimulatedWriter} from "../src/core/simulated";
import {clickupCapabilities} from "../src/connectors/clickup/capabilities";
import {notionCapabilities} from "../src/connectors/notion/capabilities";
import {InMemoryIdMap,MigrationEngine} from "../src/engine";
import {dryRun} from "../src/dryrun"; import {buildReport} from "../src/report"; import {allEntities} from "../src/core/canonical";
export function counts(snap:ReturnType<typeof canonicalFixtureSnapshot>){
 const m:Record<string,number>={}; for(const e of allEntities(snap))m[e.type]=(m[e.type]??0)+1; return m;
}
export async function runDemo(dest:"clickup"|"notion"="clickup"){
 const snap=canonicalFixtureSnapshot();
 const writer=new SimulatedWriter(dest,dest==="clickup"?clickupCapabilities:notionCapabilities);
 const engine=new MigrationEngine(new InMemoryIdMap());
 const dry=dryRun(snap,writer.capabilities);
 const res=await engine.run(snap,writer,{migrationId:"demo-1"});
 const report=buildReport(dry,res.records);
 console.log("Origem (Trello simulado):",counts(snap));
 console.log(`Destino (${dest} simulado):`,writer.countByType());
 console.log("Estado:",res.state,"| criados:",res.created,"| falhas:",res.failed);
 console.log(report.summary);
 return {snap,writer,res,report,dry};
}
