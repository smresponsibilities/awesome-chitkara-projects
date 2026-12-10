"use strict";
const assert=require("node:assert/strict");
const {scan}=require("./catalog-health.cjs"),{makeCatalog,append,entry}=require("./test-fixtures.cjs");
const categories=["Web Apps","Mobile Apps"],now="2026-12-04T00:00:00Z",base=makeCatalog(categories,0);
const good={full_name:"fixture/project",private:false,disabled:false,archived:false,size:10,fork:false,license:{spdx_id:"MIT"},pushed_at:"2026-12-01T00:00:00Z"};
const list=(urls)=>urls.reduce((s,u,i)=>append(s,categories[i%2],entry("Fixture "+i,u)),base);
const go=(urls,getRepo,limit)=>scan({readme:list(urls),categories,getRepo,now,limit});
const url="https://github.com/fixture/project",err=status=>Object.assign(Error("mock"),{status});
(async()=>{
 let count=0;
 const check=async(name,fn)=>{await fn();count++;console.log("PASS "+name)};
 await check("empty list does not call API",async()=>{const r=await go([],()=>{throw Error("unexpected")});assert.equal(r.requests,0);assert.equal(r.counts.total,0)});
 await check("healthy metadata",async()=>assert.equal((await go([url],async()=>good)).rows[0].status,"metadata-ok"));
 for(const [name,change,pattern] of [["archived",{archived:true},/EX001/],["inactive",{pushed_at:"2020-01-01"},/EX002/],["redirect",{full_name:"new/project"},/canonical name/],["no license",{license:null},/license/],["unknown activity",{pushed_at:null},/Activity date/],["disabled",{disabled:true},/disabled/],["empty",{size:0},/empty/],["fork",{fork:true},/fork/],["unknown canonical",{full_name:null},/Canonical name/]]){
  await check(name,async()=>{const x=(await go([url],async()=>({...good,...change}))).rows[0];assert.equal(x.status,"review");assert.ok(x.findings.some(v=>pattern.test(v)))});
 }
 await check("private metadata does not expose other details",async()=>{const x=(await go([url],async()=>({...good,private:true,full_name:"private/secret"}))).rows[0];assert.deepEqual(x.findings,["Repository is not public."]);assert.doesNotMatch(JSON.stringify(x),/private\/secret/)});
 await check("unavailable repository",async()=>assert.equal((await go([url],async()=>{throw err(404)})).rows[0].status,"review"));
 await check("server failure stays unchecked",async()=>assert.equal((await go([url],async()=>{throw err(503)})).rows[0].status,"unchecked"));
 await check("rate limit stops further calls",async()=>{let n=0;const x=await go([url,"https://github.com/fixture/other"],async()=>{n++;throw err(429)});assert.equal(n,1);assert.equal(x.counts.unchecked,2)});
 await check("request budget",async()=>{const x=await go([url,"https://github.com/fixture/other"],async()=>good,1);assert.equal(x.requests,1);assert.equal(x.counts.unchecked,1)});
 await check("other host is manual",async()=>{const x=await go(["https://codeberg.org/fixture/project"],async()=>{throw Error("unexpected")});assert.equal(x.requests,0);assert.equal(x.rows[0].status,"manual")});
 await check("invalid index fails before API",async()=>await assert.rejects(()=>scan({readme:"broken",categories,getRepo:async()=>{throw Error("unexpected")},now}),/Catalog invalid/));
 console.log(count+" catalog-health tests passed");
})().catch(e=>{console.error(e);process.exitCode=1});
