import {NextResponse} from "next/server"; import {WaitlistInput,demoWaitlist} from "@/web/waitlist";
import {FixedWindowLimiter,SECURITY_HEADERS} from "@/security";
const limiter=new FixedWindowLimiter(10,60000);
export async function POST(req:Request){
 const ip=req.headers.get("x-forwarded-for")??"local";
 if(!limiter.check(ip))return NextResponse.json({error:"Muitas tentativas. Aguarde um minuto."},{status:429,headers:SECURITY_HEADERS});
 const parsed=WaitlistInput.safeParse(await req.json().catch(()=>null));
 if(!parsed.success)return NextResponse.json({error:"E-mail inválido. Confira e tente de novo."},{status:400,headers:SECURITY_HEADERS});
 const {email,origem_utm}=parsed.data;
 if(process.env.DATABASE_URL){
   try{
     const {createDb,waitlist}=await import("@/db");
     const db=createDb();
     const inserted=await db.insert(waitlist).values({email,...(origem_utm?{origemUtm:origem_utm}:{})}).onConflictDoNothing().returning();
     return NextResponse.json({message:inserted.length?"Você entrou na lista! Avisaremos quando abrir sua simulação.":"Você já está na lista."},{headers:SECURITY_HEADERS});
   }catch{return NextResponse.json({error:"Não conseguimos salvar agora. Tente de novo em instantes."},{status:503,headers:SECURITY_HEADERS})}
 }
 // Sem DATABASE_URL: fallback em memória, só para demo local (não persiste).
 const {created}=demoWaitlist.add(email,origem_utm);
 return NextResponse.json({message:created?"Você entrou na lista! Avisaremos quando abrir sua simulação.":"Você já está na lista.",demo:true},{headers:SECURITY_HEADERS});
}
