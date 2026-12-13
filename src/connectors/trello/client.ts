import {HttpClient} from "@/core/http"; import {trelloConfig} from "./config";
export function createTrelloClient(token:string,opts:{fetchFn?:typeof fetch;sleep?:(ms:number)=>Promise<void>;readOnly?:boolean;baseUrl?:string}={}){
 const headers:Record<string,string>={"authorization":`OAuth oauth_consumer_key="${process.env.TRELLO_API_KEY??""}", oauth_token="${token}"`};
 
 return new HttpClient({config:{...trelloConfig,...(opts.baseUrl?{baseUrl:opts.baseUrl}:{})},headers,...opts});
}
