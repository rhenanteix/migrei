import {defineConfig} from "@playwright/test";
const baseURL=process.env.BASE_URL??"http://localhost:3000";
export default defineConfig({testDir:"./e2e",use:{baseURL},webServer:{command:"corepack pnpm dev",url:baseURL,reuseExistingServer:true,timeout:120000}});
