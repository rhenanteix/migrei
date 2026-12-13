import {HttpClient} from "@/core/http"; import {notionConfig} from "./config";
export function createNotionClient(token:string,opts:{fetchFn?:typeof fetch;sleep?:(ms:number)=>Promise<void>;readOnly?:boolean;baseUrl?:string}={}){
 const headers:Record<string,string>={"authorization":`Bearer ${token}`};
 headers["Notion-Version"]="2022-06-28";
 return new HttpClient({config:{...notionConfig,...(opts.baseUrl?{baseUrl:opts.baseUrl}:{})},headers,...opts});
}
