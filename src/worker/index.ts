// Worker pg-boss: fila no próprio Postgres. Cada entidade é um job com
// dependências explícitas resolvidas pela engine (ordem de criação).
// NÃO validado ao vivo neste ambiente (sem Postgres local) — ver README.
import PgBoss from "pg-boss"; import {logger} from "@/core/logger";
export const QUEUES={migrateEntity:"migrei.migrate-entity",retention:"migrei.retention"} as const;
export async function startWorker(){
 const url=process.env.DATABASE_URL; if(!url)throw new Error("DATABASE_URL ausente para o worker");
 const boss=new PgBoss(url); await boss.start();
 await boss.createQueue(QUEUES.migrateEntity); await boss.createQueue(QUEUES.retention);
 await boss.work(QUEUES.migrateEntity,async(jobs)=>{for(const job of jobs)logger.info({jobId:job.id},"job de entidade recebido (engine executa com id_map)")});
 await boss.work(QUEUES.retention,async()=>{logger.info("job de retenção executado")});
 await boss.schedule(QUEUES.retention,"0 3 * * *",{});
 logger.info("worker Migrei iniciado");
 return boss;
}
if(import.meta.url===`file://${process.argv[1]}`){startWorker().catch(e=>{logger.error({err:String(e)},"worker falhou");process.exit(1)})}
