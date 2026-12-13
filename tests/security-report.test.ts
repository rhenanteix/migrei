import {describe,it,expect} from "vitest";
import {Keyring,AuditLog,eraseEverything,runRetention,FixedWindowLimiter,csrfTokenValid} from "@/security";
import {createLogger} from "@/core/logger"; import {canonicalFixtureSnapshot} from "@/core/fixtures";
import {dryRun} from "@/dryrun"; import {clickupCapabilities} from "@/connectors/clickup/capabilities";
import {buildReport,reportHtml,reportJson,reportPdf,summarizeWithAi} from "@/report";
import {InMemoryWaitlist,WaitlistInput} from "@/web/waitlist";
const key=(n:number)=>Buffer.alloc(32,n).toString("base64");
describe("segurança/LGPD",()=>{
 it("token cifrado em repouso (AES-256-GCM) com rotação por key_id",()=>{
  const old=new Keyring({k1:key(1)},"k1"); const enc=old.encrypt("token-secreto-123");
  expect(JSON.stringify(enc)).not.toContain("token-secreto-123");
  const rotated=new Keyring({k1:key(1),k2:key(2)},"k2");
  expect(rotated.decrypt(enc)).toBe("token-secreto-123");
  expect(rotated.encrypt("x").keyId).toBe("k2");
 });
 it("logs não contêm token nem conteúdo de tarefa",()=>{
  let out=""; const log=createLogger({write:(s:string)=>{out+=s}});
  log.info({token:"token-secreto-123",description:"conteúdo sigiloso da tarefa",migrationId:"m1"},"evento");
  expect(out).not.toContain("token-secreto-123"); expect(out).not.toContain("conteúdo sigiloso"); expect(out).toContain("m1");
 });
 it("retenção apaga no prazo (relógio simulado) e audita; apagar tudo gera comprovante",async()=>{
  const audit=new AuditLog(); const deleted:string[]=[];
  const store={deleteMigrationData:async(id:string)=>{deleted.push(id);return {tokens:1,cache:1,idMap:10}}};
  const erased=await runRetention([{migrationId:"old",createdAt:new Date("2026-01-01"),retentionDays:7},{migrationId:"new",createdAt:new Date("2026-01-09"),retentionDays:30}],store,audit,new Date("2026-01-10"));
  expect(erased).toEqual(["old"]); expect(audit.entries.some(e=>e.action==="retention_erase")).toBe(true);
  const proof=await eraseEverything(store,audit,"user-1","m9");
  expect(proof.proofId).toBeTruthy(); expect(deleted).toContain("m9");
 });
 it("rate limit e CSRF",()=>{
  const l=new FixedWindowLimiter(2,60000); expect(l.check("ip",0)).toBe(true); expect(l.check("ip",1)).toBe(true); expect(l.check("ip",2)).toBe(false);
  expect(csrfTokenValid("abc","abc")).toBe(true); expect(csrfTokenValid("abc","xyz")).toBe(false); expect(csrfTokenValid("abc",null)).toBe(false);
 });
 it("waitlist valida e não duplica",()=>{
  expect(WaitlistInput.safeParse({email:"invalido"}).success).toBe(false);
  const wl=new InMemoryWaitlist(); expect(wl.add("a@empresa.com","google").created).toBe(true);
  expect(wl.add("a@empresa.com").created).toBe(false); expect(wl.entries.size).toBe(1);
 });
});
describe("relatório de fidelidade",()=>{
 it("HTML/JSON/PDF com adaptações, perdas e links",async()=>{
  const snap=canonicalFixtureSnapshot(); const dry=dryRun(snap,clickupCapabilities);
  const report=buildReport(dry,[{migrationId:"m",entityType:"comment",sourceId:"comment-1",status:"done",attempts:1,destUrl:"https://clickup.example/1"}]);
  expect(reportHtml(report)).toContain("Relatório de fidelidade");
  expect(JSON.parse(reportJson(report)).totals).toEqual(dry.totals);
  expect(reportPdf(report).subarray(0,4).toString()).toBe("%PDF");
  expect(report.adaptations.length).toBe(dry.totals.adapted);
  expect(await summarizeWithAi(report,async()=>{throw new Error("ia fora")})).toBe(report.summary);
 });
});
