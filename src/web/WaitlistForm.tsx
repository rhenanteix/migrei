"use client";
import {useState} from "react";
export default function WaitlistForm(){
 const [email,setEmail]=useState(""); const [msg,setMsg]=useState(""); const [busy,setBusy]=useState(false);
 async function submit(ev:React.FormEvent){ev.preventDefault();setBusy(true);setMsg("");
  const params=new URLSearchParams(window.location.search);
  const utm=params.get("utm_source")??params.get("origem")??params.get("plano")??undefined;
  try{const r=await fetch("/api/waitlist",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({email,...(utm?{origem_utm:utm}:{})})});
   const data=await r.json() as {message?:string;error?:string};
   setMsg(r.ok?(data.message??"Você entrou na lista!"):(data.error??"Algo deu errado. Tente de novo."));
  }catch{setMsg("Falha de rede. Tente de novo.")}finally{setBusy(false)}}
 return <form onSubmit={submit} style={{display:"flex",gap:12,flexWrap:"wrap",justifyContent:"center"}}>
  <input type="email" required placeholder="voce@empresa.com" value={email} onChange={e=>setEmail(e.target.value)} aria-label="Seu e-mail"/>
  <button className="btn btn-primary" disabled={busy} type="submit">{busy?"Enviando…":"Simular minha migração grátis"}</button>
  {msg&&<p role="status" style={{width:"100%",margin:0}}>{msg}</p>}
 </form>;
}
