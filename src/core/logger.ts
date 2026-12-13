import pino from "pino";
export const REDACT_PATHS=["token","accessToken","refreshToken","authorization","password","secret","*.token","*.accessToken","*.authorization","headers.authorization","description","text","comment","content"];
export function createLogger(destination?:{write:(s:string)=>void}){
 return pino({level:process.env.LOG_LEVEL??"info",redact:{paths:REDACT_PATHS,censor:"[REDACTED]"},base:{service:"migrei"}},destination as never);
}
export const logger=createLogger();
