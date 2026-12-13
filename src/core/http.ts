import {z} from "zod";
export interface ConnectorConfig{tool:string;baseUrl:string;requestsPerMinute:number;pageSize:number;attachmentMaxBytes:number;maxRetries:number;baseDelayMs:number;docsUrl:string;notes:string}
export class HttpError extends Error{constructor(public status:number,msg:string){super(msg)}}
export class RateLimiter{
 private times:number[]=[]; constructor(private limit:number,private windowMs=60000,private now:()=>number=Date.now){}
 async acquire(sleep:(ms:number)=>Promise<void>){ // sliding window
  for(;;){const t=this.now();this.times=this.times.filter(x=>t-x<this.windowMs);
   if(this.times.length<this.limit){this.times.push(t);return}
   const wait=this.windowMs-(t-(this.times[0]??t))+1; await sleep(Math.max(wait,1));}
 }
 get count(){return this.times.length}
}
export interface HttpClientOpts{config:ConnectorConfig;headers?:Record<string,string>;fetchFn?:typeof fetch;sleep?:(ms:number)=>Promise<void>;random?:()=>number;readOnly?:boolean;onRequest?:(method:string,url:string)=>void}
export class HttpClient{
 private limiter:RateLimiter; private fetchFn:typeof fetch; private sleep:(ms:number)=>Promise<void>; private random:()=>number;
 attempts=0;
 constructor(private opts:HttpClientOpts){this.limiter=new RateLimiter(opts.config.requestsPerMinute);this.fetchFn=opts.fetchFn??fetch;this.sleep=opts.sleep??((ms)=>new Promise(r=>setTimeout(r,ms)));this.random=opts.random??Math.random}
 async request<T>(method:string,path:string,schema:z.ZodType<T,z.ZodTypeDef,unknown>,body?:unknown):Promise<T>{
  if(this.opts.readOnly&&method!=="GET") throw new Error("Cliente somente-leitura: escrita bloqueada no dry run");
  const url=path.startsWith("http")?path:`${this.opts.config.baseUrl}${path}`;
  let lastErr:unknown;
  for(let attempt=0;attempt<=this.opts.config.maxRetries;attempt++){
   await this.limiter.acquire(this.sleep); this.attempts++; this.opts.onRequest?.(method,url);
   try{
    const res=await this.fetchFn(url,{method,headers:{"content-type":"application/json",...(this.opts.headers??{})},...(body!==undefined?{body:JSON.stringify(body)}:{})});
    if(res.status===429||res.status>=500){
      if(attempt===this.opts.config.maxRetries) throw new HttpError(res.status,`HTTP ${res.status} após retries`);
      const ra=res.headers.get("retry-after"); const delay=ra?Number(ra)*1000:this.opts.config.baseDelayMs*2**attempt*(0.5+this.random());
      await this.sleep(Math.min(delay,30000)); continue;
    }
    if(!res.ok) throw new HttpError(res.status,`HTTP ${res.status} em ${method} ${new URL(url).pathname}`);
    const json:unknown=await res.json().catch(()=>({}));
    const parsed=schema.safeParse(json);
    if(!parsed.success) throw new Error(`Resposta externa inesperada (${this.opts.config.tool}): ${parsed.error.issues.map(i=>i.path.join(".")+": "+i.message).join("; ")}`);
    return parsed.data;
   }catch(e){ lastErr=e; if(e instanceof HttpError&&e.status<500&&e.status!==429) throw e;
     if(attempt===this.opts.config.maxRetries) throw e;
     if(!(e instanceof HttpError)) await this.sleep(this.opts.config.baseDelayMs*2**attempt*(0.5+this.random()));
   }
  }
  throw lastErr instanceof Error?lastErr:new Error("Falha HTTP");
 }
 get<T>(p:string,s:z.ZodType<T,z.ZodTypeDef,unknown>){return this.request("GET",p,s)}
 post<T>(p:string,s:z.ZodType<T,z.ZodTypeDef,unknown>,b?:unknown){return this.request("POST",p,s,b)}
 patch<T>(p:string,s:z.ZodType<T,z.ZodTypeDef,unknown>,b?:unknown){return this.request("PATCH",p,s,b)}
}
