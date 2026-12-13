import {HttpClient} from "@/core/http"; import {clickupConfig} from "./config";
export function createClickupClient(token:string,opts:{fetchFn?:typeof fetch;sleep?:(ms:number)=>Promise<void>;readOnly?:boolean;baseUrl?:string}={}){
 const headers:Record<string,string>={"authorization":`Bearer ${token}`};
 
 return new HttpClient({config:{...clickupConfig,...(opts.baseUrl?{baseUrl:opts.baseUrl}:{})},headers,...opts});
}
