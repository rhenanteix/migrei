import {canonicalFixtureSnapshot} from "../src/core/fixtures"; import {SimulatedWriter} from "../src/core/simulated";
import {clickupCapabilities} from "../src/connectors/clickup/capabilities"; import {InMemoryIdMap,MigrationEngine,SimulatedCrash} from "../src/engine";
const snap=canonicalFixtureSnapshot(); const writer=new SimulatedWriter("clickup",clickupCapabilities);
const store=new InMemoryIdMap(); const engine=new MigrationEngine(store);
for(const killAt of [10,60,140]){try{await engine.run(snap,writer,{migrationId:"chaos-1",interruptAfterCreates:killAt});}catch(e){if(e instanceof SimulatedCrash)console.log(`Worker morto após ${killAt} criações; retomando...`);else throw e}}
const res=await engine.run(snap,writer,{migrationId:"chaos-1"});
const total=Object.values(writer.countByType()).reduce((a,b)=>a+b,0);
console.log("Destino após caos:",writer.countByType(),"total",total);
console.log("Estado:",res.state,"reconciliados na última retomada:",res.reconciled,"duplicados:",total-res.records.filter(r=>r.status==="done").length);
