import {readdirSync,readFileSync,statSync} from "node:fs"; import {join} from "node:path";
const tools=["trello","asana","clickup","notion"]; let bad=0;
function walk(d:string):string[]{return readdirSync(d).flatMap(f=>{const p=join(d,f);return statSync(p).isDirectory()?walk(p):[p]})}
for(const tool of tools)for(const file of walk(`src/connectors/${tool}`)){
 const src=readFileSync(file,"utf8");
 for(const other of tools)if(other!==tool&&src.includes(`connectors/${other}`)){console.error(`Arquitetura: ${file} importa conector ${other}`);bad++}
}
if(bad)process.exit(1); console.log("Arquitetura OK: conectores não importam uns aos outros.");
