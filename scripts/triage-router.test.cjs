"use strict";
const assert=require("node:assert/strict"),route=require("./triage-router.cjs");
const sha="a".repeat(40),repo={owner:"owner",repo:"catalog"},source="contributor/fork";
const pr={number:12,state:"open",base:{ref:"main",repo:{full_name:"owner/catalog"}},head:{sha,ref:"submission",repo:{full_name:source}}};
const run={event:"pull_request",name:"catalog-validation",head_sha:sha,head_repository:{full_name:source},head_branch:"submission",pull_requests:[{number:12}]};
async function check(name,{eventName="workflow_run",payload={workflow_run:run},candidate=pr,expected=1,fallback=false}={}){
 const calls=[];let listed=0;
 const github={paginate:async(fn,args)=>fn(args),rest:{pulls:{get:async()=>({data:candidate}),list:async args=>{listed++;assert.equal(args.head,"contributor:submission");return [candidate]}}}};
 await route({github,context:{repo,eventName,payload},core:{info(){}}},async arg=>calls.push(arg.context));
 assert.equal(calls.length,expected,name);
 if(fallback)assert.equal(listed,1,name);
 if(expected&&eventName==="workflow_run"){assert.equal(calls[0].payload.pull_request.number,12);assert.equal(calls[0].payload.validation_conclusion,payload.workflow_run.conclusion);}
 console.log("PASS "+name);
}
async function sweep(eventName,payload,{fail=false}={}){
 const calls=[],fetched=[];
 const candidates=[
  {...pr,number:12},
  {...pr,number:13,state:"closed"},
  {...pr,number:14,base:{...pr.base,ref:"other"}},
  {...pr,number:15},
  {...pr,number:16}
 ];
 const github={paginate:async(fn,args)=>fn(args),rest:{pulls:{
  list:async args=>{assert.equal(args.state,"open");assert.equal(args.base,"main");return [...candidates,{number:12},{number:-1}]},
  get:async({pull_number})=>{fetched.push(pull_number);if(fail&&pull_number===15)throw Error("transient");return {data:candidates.find(p=>p.number===pull_number)}}
 }}};
 const invoke=()=>route({github,context:{repo,eventName,payload},core:{info(){}}},async arg=>calls.push(arg.context));
 if(fail)await assert.rejects(invoke,/Refresh failed for PRs: 15/);else await invoke();
 assert.deepEqual(fetched,[12,13,14,15,16]);
 const refresh=calls.filter(x=>x.eventName==="pull_request_target");
 assert.deepEqual(refresh.map(x=>x.payload.pull_request.number),fail?[12,16]:[12,15,16]);
 assert.ok(refresh.every(x=>x.payload.validation_conclusion===undefined),"no stale CI success inherited");
 assert.equal(calls.filter(x=>x.eventName==="push").length,eventName==="push"?1:0);
 console.log("PASS batch refresh "+eventName+(fail?" continues on individual error":""));
}
(async()=>{
 await check("fresh PR completion routes");
 await check("failed read-only validation still routes",{payload:{workflow_run:{...run,conclusion:"failure"}}});
 await check("fork with empty PR association falls back",{payload:{workflow_run:{...run,pull_requests:[]}},fallback:true});
 await check("stale commit ignored",{candidate:{...pr,head:{...pr.head,sha:"b".repeat(40)}},expected:0});
 await check("closed PR ignored",{candidate:{...pr,state:"closed"},expected:0});
 await check("wrong base ignored",{candidate:{...pr,base:{...pr.base,ref:"other"}},expected:0});
 await check("unrelated repository ignored",{candidate:{...pr,head:{...pr.head,repo:{full_name:"other/fork"}}},expected:0});
 await check("push completion ignored",{payload:{workflow_run:{...run,event:"push"}},expected:0});
 await check("unrelated workflow ignored",{payload:{workflow_run:{...run,name:"unrelated"}},expected:0});
 await check("manual PR recovery",{eventName:"workflow_dispatch",payload:{inputs:{pr_number:"12"}}});
 await check("manual label sync still routes",{eventName:"workflow_dispatch",payload:{inputs:{pr_number:""}}});
 await check("issue event still routes",{eventName:"issues",payload:{issue:{number:3}}});
 await sweep("push",{});
 await sweep("schedule",{});
 await sweep("workflow_dispatch",{inputs:{pr_number:"all"}});
 await sweep("schedule",{},{fail:true});
 console.log("16 routing tests passed");
})().catch(e=>{console.error(e);process.exitCode=1});
