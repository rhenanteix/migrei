import {z} from "zod";
export const WaitlistInput=z.object({email:z.string().trim().toLowerCase().email("E-mail inválido"),origem_utm:z.string().max(200).optional()});
export interface WaitlistEntry{email:string;criado_em:string;origem_utm?:string}
// Fallback em memória SOMENTE para demo local sem banco. Em produção, com
// DATABASE_URL, a rota grava via Drizzle/Postgres (ver src/app/api/waitlist).
export class InMemoryWaitlist{entries=new Map<string,WaitlistEntry>();
 add(email:string,origem_utm?:string):{created:boolean;entry:WaitlistEntry}{
  const existing=this.entries.get(email); if(existing)return {created:false,entry:existing};
  const entry:WaitlistEntry={email,criado_em:new Date().toISOString(),...(origem_utm?{origem_utm}:{})};
  this.entries.set(email,entry); return {created:true,entry};
 }
}
export const demoWaitlist=new InMemoryWaitlist();
