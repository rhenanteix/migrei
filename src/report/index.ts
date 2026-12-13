import type {DryRunResult} from "@/dryrun"; import type {IdMapRecord} from "@/engine";
export interface FidelityReport{summary:string;totals:DryRunResult["totals"];fidelity:number;weightedFidelity:number;byType:DryRunResult["byType"];adaptations:{sourceId:string;name:string;reason:string;destUrl?:string}[];losses:{sourceId:string;name:string;reason:string}[];items:{sourceId:string;entityType:string;name:string;classification:string;reason?:string;destUrl?:string}[]}
export function buildReport(dry:DryRunResult,records:IdMapRecord[]=[]):FidelityReport{
 const urlBy=new Map(records.map(r=>[r.sourceId,r.destUrl]));
 const pct=(n:number)=>`${Math.round(n*100)}%`;
 return {summary:`${dry.totals.exact} itens migraram fielmente, ${dry.totals.adapted} foram adaptados e ${dry.totals.lost} se perderam. Fidelidade de ${pct(dry.fidelity)} (ponderada: ${pct(dry.weightedFidelity)}).`,
  totals:dry.totals,fidelity:dry.fidelity,weightedFidelity:dry.weightedFidelity,byType:dry.byType,
  adaptations:dry.items.filter(i=>i.classification==="adapted").map(i=>({sourceId:i.sourceId,name:i.name,reason:i.reason??"",...(urlBy.get(i.sourceId)?{destUrl:urlBy.get(i.sourceId)}:{})})),
  losses:dry.losses.map(i=>({sourceId:i.sourceId,name:i.name,reason:i.reason??""})),
  items:dry.items.map(i=>({...i,...(urlBy.get(i.sourceId)?{destUrl:urlBy.get(i.sourceId)}:{})}))};
}
export async function summarizeWithAi(report:FidelityReport,ai?:(text:string)=>Promise<string>):Promise<string>{
 if(!ai)return report.summary; try{const out=await ai(report.summary);return out.trim()||report.summary}catch{return report.summary}
}
const esc=(s:string)=>s.replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]!));
export function reportHtml(r:FidelityReport):string{
 const rows=Object.entries(r.byType).map(([t,v])=>`<tr><td>${esc(t)}</td><td>${v.exact}</td><td>${v.adapted}</td><td>${v.lost}</td></tr>`).join("");
 const list=(arr:{name:string;reason:string;destUrl?:string}[])=>arr.map(i=>`<li>${i.destUrl?`<a href="${esc(i.destUrl)}">${esc(i.name)}</a>`:esc(i.name)} — ${esc(i.reason)}</li>`).join("");
 return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Relatório de fidelidade — Migrei</title></head><body><h1>Relatório de fidelidade</h1><p>${esc(r.summary)}</p><table><thead><tr><th>Tipo</th><th>Fiel</th><th>Adaptado</th><th>Perdido</th></tr></thead><tbody>${rows}</tbody></table><h2>Adaptações</h2><ul>${list(r.adaptations)}</ul><h2>Perdas</h2><ul>${list(r.losses)}</ul></body></html>`;
}
export function reportJson(r:FidelityReport):string{return JSON.stringify(r,null,2)}
// PDF mínimo gerado por código (sem serviço externo): texto simples, 1+ páginas.
export function reportPdf(r:FidelityReport):Buffer{
 const lines=["Relatorio de fidelidade - Migrei","",r.summary,"",`Fiel: ${r.totals.exact}  Adaptado: ${r.totals.adapted}  Perdido: ${r.totals.lost}`,"","Adaptacoes:",...r.adaptations.slice(0,40).map(a=>`- ${a.name}: ${a.reason}`),"","Perdas:",...r.losses.slice(0,40).map(a=>`- ${a.name}: ${a.reason}`)];
 const clean=(s:string)=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/([\\()])/g,"\\$1").slice(0,110);
 const content="BT /F1 11 Tf 50 800 Td "+lines.map(l=>`(${clean(l)}) Tj 0 -16 Td`).join(" ")+" ET";
 const objs=[`<< /Type /Catalog /Pages 2 0 R >>`,`<< /Type /Pages /Kids [3 0 R] /Count 1 >>`,`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>`,`<< /Length ${content.length} >>\nstream\n${content}\nendstream`,`<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>`];
 let pdf="%PDF-1.4\n"; const offsets:number[]=[];
 objs.forEach((o,i)=>{offsets.push(pdf.length);pdf+=`${i+1} 0 obj\n${o}\nendobj\n`});
 const xref=pdf.length; pdf+=`xref\n0 ${objs.length+1}\n0000000000 65535 f \n`+offsets.map(o=>`${String(o).padStart(10,"0")} 00000 n \n`).join("")+`trailer << /Size ${objs.length+1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
 return Buffer.from(pdf,"utf8");
}
