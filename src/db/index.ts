import {drizzle} from "drizzle-orm/node-postgres"; import {Pool} from "pg"; import * as schema from "./schema";
export function createDb(url=process.env.DATABASE_URL){if(!url)throw new Error("DATABASE_URL ausente");return drizzle(new Pool({connectionString:url}),{schema})}
export * from "./schema";
