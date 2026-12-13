import {createCipheriv,createDecipheriv,randomBytes,randomUUID,timingSafeEqual} from "node:crypto";
export interface EncryptedToken{keyId:string;iv:string;ciphertext:string;authTag:string}
export class Keyring{
 constructor(private keys:Record<string,string>,private current:string){
  if(!keys[current])throw new Error("Chave atual de criptografia ausente");
  for(const [id,k] of Object.entries(keys))if(Buffer.from(k,"base64").length!==32)throw new Error(`Chave ${id} deve ter 32 bytes em base64`);
 }
 static fromEnv(env:NodeJS.ProcessEnv=process.env){return new Keyring(JSON.parse(env.ENCRYPTION_KEYS_JSON??'{"k1":"AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="}') as Record<string,string>,env.ENCRYPTION_CURRENT_KEY_ID??"k1")}
 encrypt(plaintext:string):EncryptedToken{
  const iv=randomBytes(12); const cipher=createCipheriv("aes-256-gcm",Buffer.from(this.keys[this.current]!,"base64"),iv);
  const ct=Buffer.concat([cipher.update(plaintext,"utf8"),cipher.final()]);
  return {keyId:this.current,iv:iv.toString("base64"),ciphertext:ct.toString("base64"),authTag:cipher.getAuthTag().toString("base64")};
 }
 decrypt(e:EncryptedToken):string{
  const key=this.keys[e.keyId]; if(!key)throw new Error(`key_id desconhecido: ${e.keyId}`);
  const d=createDecipheriv("aes-256-gcm",Buffer.from(key,"base64"),Buffer.from(e.iv,"base64"));
  d.setAuthTag(Buffer.from(e.authTag,"base64"));
  return Buffer.concat([d.update(Buffer.from(e.ciphertext,"base64")),d.final()]).toString("utf8");
 }
}
export interface AuditEntry{id:string;at:string;actor:string;action:"connect"|"map"|"dry_run"|"migrate"|"erase"|"retention_erase"|"accept_terms";migrationId?:string;details?:Record<string,string|number|boolean>}
export class AuditLog{entries:AuditEntry[]=[];
 append(actor:string,action:AuditEntry["action"],migrationId?:string,details?:AuditEntry["details"]){const e:AuditEntry={id:randomUUID(),at:new Date().toISOString(),actor,action,...(migrationId?{migrationId}:{}),...(details?{details}:{})};this.entries.push(e);return e}
}
export interface MigrationDataStore{deleteMigrationData(migrationId:string):Promise<{tokens:number;cache:number;idMap:number}>}
export async function eraseEverything(store:MigrationDataStore,audit:AuditLog,actor:string,migrationId:string){
 const removed=await store.deleteMigrationData(migrationId);
 const proof=audit.append(actor,"erase",migrationId,{...removed});
 return {removed,proofId:proof.id,at:proof.at};
}
export function retentionDue(createdAt:Date,days:7|14|30,now:Date){return now.getTime()-createdAt.getTime()>=days*86400000}
export async function runRetention(items:{migrationId:string;createdAt:Date;retentionDays:7|14|30}[],store:MigrationDataStore,audit:AuditLog,now=new Date()){
 const erased:string[]=[]; for(const i of items)if(retentionDue(i.createdAt,i.retentionDays,now)){await store.deleteMigrationData(i.migrationId);audit.append("system","retention_erase",i.migrationId,{retentionDays:i.retentionDays});erased.push(i.migrationId)} return erased;
}
// Rate limit leve para rotas públicas (janela fixa por chave/IP).
export class FixedWindowLimiter{private hits=new Map<string,{count:number;reset:number}>();
 constructor(private limit:number,private windowMs=60000){}
 check(key:string,now=Date.now()):boolean{const h=this.hits.get(key);if(!h||now>h.reset){this.hits.set(key,{count:1,reset:now+this.windowMs});return true}h.count++;return h.count<=this.limit}
}
export function csrfTokenValid(expected:string,provided:string|null):boolean{
 if(!provided||expected.length!==provided.length)return false;
 return timingSafeEqual(Buffer.from(expected),Buffer.from(provided));
}
export const SECURITY_HEADERS={"x-content-type-options":"nosniff","x-frame-options":"DENY","referrer-policy":"strict-origin-when-cross-origin","permissions-policy":"camera=(), microphone=(), geolocation=()","strict-transport-security":"max-age=31536000; includeSubDomains"};
