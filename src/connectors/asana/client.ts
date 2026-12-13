import {HttpClient} from "@/core/http"; import {asanaConfig} from "./config";
export function createAsanaClient(token:string,opts:{fetchFn?:typeof fetch;sleep?:(ms:number)=>Promise<void>;readOnly?:boolean;baseUrl?:string}={}){
 const headers:Record<string,string>={"authorization":`Bearer ${token}`};
 
 return new HttpClient({config:{...asanaConfig,...(opts.baseUrl?{baseUrl:opts.baseUrl}:{})},headers,...opts});
}
