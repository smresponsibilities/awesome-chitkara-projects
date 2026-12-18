"use strict";
const triage=require("./triage.cjs");
module.exports=async function route({github,context,core},handler=triage){
  const scope=context.repo;
  const run=context.payload.workflow_run;
  const manual=context.eventName==="workflow_dispatch"?String(context.payload.inputs?.pr_number||"").trim():"";
  const sweep=context.eventName==="push"||context.eventName==="schedule"||(context.eventName==="workflow_dispatch"&&manual==="all");
  if(sweep){
    // Sync labels before refreshing submissions; never execute candidate code.
    if(context.eventName==="push")await handler({github,context,core});
    const open=await github.paginate(github.rest.pulls.list,{...scope,state:"open",base:"main",per_page:100});
    const failures=[];
    for(const number of new Set(open.map(p=>p.number))){
      if(!Number.isSafeInteger(number)||number<1)continue;
      try{
        const {data:pr}=await github.rest.pulls.get({...scope,pull_number:number});
        if(pr.state!=="open"||pr.base?.ref!=="main"||pr.base?.repo?.full_name!==scope.owner+"/"+scope.repo)continue;
        // No run is certified for this new base: a fresh data-only review
        // must not be mistaken for successful full CI.
        await handler({github,core,context:{...context,repo:scope,eventName:"pull_request_target",payload:{pull_request:pr}}});
      }catch(e){failures.push(number);core.info("Could not refresh PR #"+number);}
    }
    core.info("Open PR refresh examined "+open.length+" submissions.");
    if(failures.length)throw Error("Refresh failed for PRs: "+failures.join(", "));
    return;
  }
  if(!run&&!manual)return handler({github,context,core});
  if(manual&&(!/^[1-9]\d*$/.test(manual)||!Number.isSafeInteger(Number(manual))))throw Error("Enter a positive PR number.");
  if(run&&(run.event!=="pull_request"||run.name!=="catalog-validation"||!/^[a-f0-9]{40}$/i.test(run.head_sha||"")||!run.head_repository?.full_name||!run.head_branch))return;
  const candidates=manual?[Number(manual)]:(run.pull_requests||[]).map(p=>p.number);
  if(run&&!candidates.length){
    const owner=run.head_repository.full_name.split("/")[0];
    const matches=await github.paginate(github.rest.pulls.list,{...scope,state:"open",base:"main",head:owner+":"+run.head_branch,per_page:100});
    candidates.push(...matches.map(p=>p.number));
  }
  for(const number of new Set(candidates)){
    if(!Number.isSafeInteger(number)||number<1)continue;
    const {data:pr}=await github.rest.pulls.get({...scope,pull_number:number});
    if(pr.state!=="open"||pr.base?.ref!=="main"||pr.base?.repo?.full_name!==scope.owner+"/"+scope.repo)continue;
    if(run&&(pr.head?.sha!==run.head_sha||pr.head?.repo?.full_name!==run.head_repository.full_name||pr.head?.ref!==run.head_branch)){core.info("Skipping stale or unrelated PR #"+number);continue;}
    // A run result is untrusted for approval. Only use it to trigger a fresh review.
    // Never download artifacts or execute the PR's code here.
    await handler({github,core,context:{...context,repo:scope,eventName:"pull_request_target",payload:{pull_request:pr,validation_conclusion:run?.conclusion}}});
  }
};
