import {readFileSync} from "node:fs"; import {Pool} from "pg";
const url=process.env.DATABASE_URL; if(!url){console.error("DATABASE_URL ausente");process.exit(1)}
const pool=new Pool({connectionString:url});
await pool.query(readFileSync(new URL("../drizzle/0000_init.sql",import.meta.url),"utf8"));
console.log("Migrations aplicadas."); await pool.end();
