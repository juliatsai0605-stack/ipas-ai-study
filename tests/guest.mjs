// Nickname mode: usable with no account, survives reload, sends nothing, and works when sync is down.
import {chromium} from "playwright";
import assert from "node:assert/strict";
const U="http://127.0.0.1:4173/",browser=await chromium.launch({headless:true,args:["--no-sandbox"]});
const errors=[];
async function open(ctx,cloudDown){
 const page=await ctx.newPage();page.on("pageerror",e=>errors.push(e.message));
 page.writes=[];page.on("request",r=>{if(r.method()!=="GET")page.writes.push(r.method()+" "+r.url());});
 await page.route("**/api/cloud-config",r=>r.fulfill({json:cloudDown?{configured:true,url:"https://paused.supabase.co",publishableKey:"k"}:{configured:false}}));
 await page.route("https://paused.supabase.co/**",r=>r.abort());
 await page.route("https://esm.sh/**",r=>r.fulfill({contentType:"text/javascript",headers:{"access-control-allow-origin":"*"},body:"export const createClient=()=>({auth:{onAuthStateChange(){},async getSession(){return {data:{session:null}}}}})"}));
 await page.goto(U,{waitUntil:"networkidle"});await page.locator("#dashContinue").waitFor();return page;
}
try{
 for(const down of [false,true]){
  const ctx=await browser.newContext({viewport:{width:390,height:844}}),page=await open(ctx,down);
  assert.equal(await page.locator(".cloud-account-host").isVisible(),false,"sync button must hide when unavailable");
  assert.equal(await page.locator("#nickDialog").count(),0,"no prompt on arrival");
  await page.locator("#dashContinue").click();
  assert.equal(await page.locator("#nickDialog input[type=email],#nickDialog input[type=password]").count(),0);
  await page.locator("#nickName").fill("<b>小芽</b>");await page.locator("#nickStart").click();
  await page.locator(".sec-head h2").waitFor();
  await page.evaluate(()=>window.IPAS_BRIDGE.setNote("t",{text:"n",updatedAt:1}));
  await page.reload({waitUntil:"networkidle"});await page.locator("#dashContinue").waitFor();
  assert.match(await page.locator(".dash-hero-greeting").innerText(),/<b>小芽<\/b>/,"nickname kept and escaped");
  await page.locator('.tabs [data-v="drill"]').click();
  assert.equal(await page.locator("#nickDialog").count(),0,"must not ask twice");
  assert.equal(await page.evaluate(()=>window.IPAS_BRIDGE.getNote("t")?.text),"n");
  // The late "no session" signal from cloud.js must not wipe a running guest.
  await page.evaluate(()=>window.IPAS_BRIDGE.setAuthState(false));
  assert.match(await page.evaluate(()=>window.IPAS_BRIDGE.snapshot().localName),/小芽/);
  // Optional sync later: progress moves into the account, sign-out hides it again.
  await page.evaluate(()=>{const b=window.IPAS_BRIDGE;b.attachUser("u1",{});});
  assert.equal(await page.evaluate(()=>window.IPAS_BRIDGE.getNote("t")?.text),"n","guest progress must migrate");
  await page.evaluate(()=>{const b=window.IPAS_BRIDGE;b.setAuthState(false);b.signOut();});
  assert.equal(await page.evaluate(()=>window.IPAS_BRIDGE.isAuthenticated()),false);
  assert.deepEqual(page.writes,[],"nickname mode must send nothing");
  await ctx.close();
 }
 // Skipping the name works, and browsing before starting never erases older progress.
 const ctx=await browser.newContext();
 await ctx.addInitScript(()=>{if(!localStorage.getItem("ipas-ai-study-v4"))localStorage.setItem("ipas-ai-study-v4",JSON.stringify({localName:"舊進度",lastSec:"L11102"}));});
 const page=await open(ctx,false);
 await page.locator('.seg [data-lv="M"]').click();await page.locator('.seg [data-lv="P"]').click();
 await page.locator('.tabs [data-v="me"]').click();await page.locator("#nickStart").click();
 assert.equal(await page.locator("#localName").inputValue(),"舊進度");
 assert.deepEqual(errors,[]);console.log("PASS guest: nickname only, reload, offline sync, migration, no uploads, old progress kept");
}finally{await browser.close();}
