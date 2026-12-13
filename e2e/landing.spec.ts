import {test,expect} from "@playwright/test";
test("landing renderiza e waitlist aceita + detecta duplicado",async({page})=>{
 await page.goto("/");
 await expect(page.getByRole("heading",{name:/sem perder nada/})).toBeVisible();
 await expect(page.getByText("93% do histórico")).toBeVisible();
 const email=`piloto-${Date.now()}@empresa.com`;
 await page.getByPlaceholder("voce@empresa.com").fill(email);
 await page.getByRole("button",{name:"Simular minha migração grátis"}).last().click();
 await expect(page.getByText(/Você entrou na lista/)).toBeVisible();
 await page.getByRole("button",{name:"Simular minha migração grátis"}).last().click();
 await expect(page.getByText(/Você já está na lista/)).toBeVisible();
});
