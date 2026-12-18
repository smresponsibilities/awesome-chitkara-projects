"use strict";
const assert=require("node:assert/strict");
const triage=require("./triage.cjs");
const {makeCatalog,append,entry}=require("./test-fixtures.cjs");
const categories=require("../.github/categories.json");
const config=require("../.github/labels.json");
const category="Web Apps";
const body=[
"### Project name","Example Project","### Project repository","https://github.com/example/project",
"### Category",category,"### Chitkara affiliation","Student; creator attestation.",
"### Setup or demo evidence","README setup section.","### Why it is useful","Demonstrates web architecture.",
"### One-line description","A documented example web application.","### Original contribution and verification","Checked the room creation test and verified the join flow.","### AI assistance","No AI assistance","### Confirmation","- [x] I confirm consent, originality and privacy."
].join("\n\n");
function fixture(){
  const labels=new Map([["help wanted",{name:"help wanted"}]]),applied=new Set(["help wanted"]),comments=[];
  let metadata={private:false,archived:false,size:100,fork:false,license:{spdx_id:"MIT"}},failure=null,readmeFailure=null;
  const err=status=>Object.assign(new Error("mock API failure"),{status});
  const issues={
    listLabelsForRepo:async()=>[...labels.values()],
    createLabel:async({name,color,description})=>{labels.set(name,{name,color,description})},
    updateLabel:async({name,color,description})=>{labels.set(name,{name,color,description})},
    getLabel:async({name})=>({data:labels.get(name)}),
    listLabelsOnIssue:async()=>[...applied].map(name=>({name})),
    removeLabel:async({name})=>applied.delete(name),
    addLabels:async({labels:names})=>names.forEach(n=>applied.add(n)),
    listComments:async()=>comments,
    createComment:async({body})=>comments.push({id:comments.length+1,user:{login:"github-actions[bot]"},body}),
    updateComment:async({comment_id,body})=>{comments.find(x=>x.id===comment_id).body=body}
  };
  const github={paginate:async(fn,args)=>fn(args),rest:{issues,repos:{
    get:async()=>{if(failure)throw err(failure);return {data:metadata}},
    getReadme:async()=>{if(readmeFailure)throw err(readmeFailure);return {data:{encoding:"base64",content:Buffer.from("A fixture README with purpose, installation, test commands and reproduction instructions.").toString("base64")}}}
  }}};
  let catalogText=makeCatalog(categories,0);
  const invoke=async(event,content,title,extra={},validation="success")=>{
    const item={number:99,state:"open",title,body:content,...extra};
    const payload=event==="issues"?{issue:item}:event==="pull_request_target"?{pull_request:item,validation_conclusion:validation}:{};
    await triage({github,catalogText,context:{repo:{owner:"example",repo:"catalog"},eventName:event,payload},core:{info(){}}});
  };
  return {labels,applied,comments,invoke,setCatalog:x=>catalogText=x,setMetadata:x=>metadata=x,setFailure:x=>failure=x,setReadmeFailure:x=>readmeFailure=x};
}
(async()=>{
  const f=fixture();
  await f.invoke("push","","");
  assert.equal(f.labels.size,config.length+1);
  console.log("PASS managed labels sync without removing unrelated label");
  await f.invoke("issues",body.replace("README setup section.","_No response_"),"Suggest project: Example Project");
  assert.ok(f.applied.has("status: needs details"));
  assert.match(f.comments[0].body,/INT001.*Setup or demo evidence/);
  console.log("PASS incomplete suggestion gets actionable error");
  await f.invoke("issues",body,"Suggest project: Example Project");
  assert.ok(f.applied.has("status: intake complete"));
  assert.ok(!f.applied.has("status: needs details"));
  assert.ok(f.applied.has("category: Web Apps"));
  assert.ok(f.applied.has("help wanted"));
  assert.equal(f.comments.length,1);
  assert.match(f.comments[0].body,/Human review is still required/);
  console.log("PASS correcting suggestion updates status and existing comment");
  await f.invoke("issues",body,"Suggest project: Example Project");
  assert.equal(f.comments.length,1);
  console.log("PASS repeated intake does not duplicate comments");
  await f.invoke("issues",body.replace("Web Apps","Mobile Apps"),"Suggest project: Example Project");
  assert.ok(f.applied.has("category: Mobile Apps"));
  assert.ok(!f.applied.has("category: Web Apps"));
  console.log("PASS category edits reconcile labels");
  await f.invoke("issues",body.replace("github.com","codeberg.org"),"Suggest project: Example Project");
  assert.ok(f.applied.has("status: manual review"));
  assert.match(f.comments[0].body,/Non-GitHub/);
  console.log("PASS non-GitHub source requires manual review");
  f.setFailure(404);
  await f.invoke("issues",body,"Suggest project: Example Project");
  assert.ok(f.applied.has("status: needs details"));
  assert.match(f.comments[0].body,/not publicly accessible/);
  console.log("PASS missing repository produces corrective feedback");
  f.setFailure(503);
  await f.invoke("issues",body,"Suggest project: Example Project");
  assert.ok(f.applied.has("status: manual review"));
  console.log("PASS transient API failure does not imply rejection");
  for(const status of [401,403,429,500,503]){
    f.setFailure(status);
    await f.invoke("issues",body,"Suggest project: Example Project");
    assert.ok(f.applied.has("status: manual review"));
    assert.ok(!f.applied.has("status: intake complete"));
    assert.ok(!f.applied.has("status: needs details"));
    assert.doesNotMatch(f.comments[0].body,/not publicly accessible/);
    if(status===403||status===429)assert.match(f.comments[0].body,/rate-limited or forbidden/);
    if(status===401)assert.match(f.comments[0].body,/unauthorized/);
    assert.equal(f.comments.length,1);
  }
  f.setFailure(null);f.setReadmeFailure(429);
  await f.invoke("issues",body,"Suggest project: Example Project");
  assert.ok(f.applied.has("status: manual review"));
  assert.match(f.comments[0].body,/rate-limited or forbidden/);
  f.setReadmeFailure(null);
  await f.invoke("issues",body,"Suggest project: Example Project");
  assert.ok(f.applied.has("status: intake complete"));
  assert.doesNotMatch(f.comments[0].body,/rate-limited or forbidden/);
  assert.equal(f.comments.length,1);
  console.log("PASS rate limits, authorization and transient failures remain manual review; recovery updates one comment");
  f.setFailure(null);f.setReadmeFailure(404);
  await f.invoke("pull_request_target",body,"Add Example Project");
  assert.ok(f.applied.has("submission"));
  assert.ok(f.applied.has("status: manual review"));
  assert.ok(f.applied.has("exception needed"));
  assert.match(f.comments[0].body,/No README was found/);
  console.log("PASS PR missing README receives actionable metadata feedback");
  f.setReadmeFailure(null);
  f.setMetadata({archived:true,size:20,license:null,fork:true});
  await f.invoke("issues",body.replace("Student; creator attestation.","@untrusted-user <script>test</script>"),"Suggest project: Example Project");
  assert.match(f.comments[0].body,/repository is archived/);
  assert.match(f.comments[0].body,/fork/);
  assert.doesNotMatch(f.comments[0].body,/@untrusted-user|<script>/);
  console.log("PASS untrusted input not echoed; archive and fork evidence flagged");
  f.setMetadata({size:20,license:{spdx_id:"MIT"}});
  await f.invoke("issues",body,"Suggest project: Example Project");
  assert.ok(!f.applied.has("exception needed"));
  assert.ok(f.applied.has("status: intake complete"));
  console.log("PASS exception label reconciled");
  await f.invoke("issues",body.replace("Demonstrates web architecture.","A revolutionary product."),"Suggest project: Example Project");
  assert.ok(f.applied.has("quality review"));
  assert.ok(f.applied.has("status: manual review"));
  assert.match(f.comments[0].body,/QUALITY002/);
  console.log("PASS hype triggers advisory quality review");
  await f.invoke("issues",body+"\n\n### Exception context\n\nAlternative documentation in the wiki.","Suggest project: Example Project");
  assert.ok(f.applied.has("exception needed"));
  assert.ok(!f.applied.has("quality review"));
  console.log("PASS explicit exception request");
  const g=fixture();
  await g.invoke("issues","","Fix entry: Example Project");
  assert.ok(g.applied.has("maintenance"));assert.equal(g.comments.length,0);
  console.log("PASS maintenance routing does not require project intake");
  const h=fixture();
  h.setCatalog(append(makeCatalog(categories,1),category,entry("Existing project","https://github.com/example/project")));
  await h.invoke("issues",body,"Suggest project: Example Project");
  assert.ok(h.applied.has("status: needs details"));
  assert.match(h.comments[0].body,/CAT004/);
  console.log("PASS existing catalog duplicate suggestion blocked");
  h.setCatalog(makeCatalog(categories,1));
  await h.invoke("issues",body,"Suggest project: Example Project");
  assert.ok(h.applied.has("status: intake complete"));
  console.log("PASS duplicate status clears when no longer listed");
  await h.invoke("pull_request_target",body,"Add Example Project",{},"failure");
  assert.ok(h.applied.has("status: needs details"));
  assert.match(h.comments[0].body,/PR009/);
  console.log("PASS failed PR validation cannot receive complete intake label");
  await h.invoke("pull_request_target",body,"Add Example Project",{},"cancelled");
  assert.ok(h.applied.has("status: manual review"));
  console.log("PASS cancelled validation requires review");
  await h.invoke("pull_request_target",body,"Add Example Project",{},"success");
  assert.ok(h.applied.has("status: intake complete"));
  assert.doesNotMatch(h.comments[0].body,/PR009/);
  assert.equal(h.comments.length,1);
  console.log("PASS corrected PR status reconciles without duplicate comment");
  await h.invoke("pull_request_target",body,"Add Example Project",{mergeable:false},"success");
  assert.ok(h.applied.has("status: needs details"));
  assert.match(h.comments[0].body,/PR010/);
  assert.match(h.comments[0].body,/Update branch/);
  await h.invoke("pull_request_target",body,"Add Example Project",{mergeable:true},"success");
  assert.doesNotMatch(h.comments[0].body,/PR010/);
  assert.ok(h.applied.has("status: intake complete"));
  console.log("20 baseline intake integration tests plus 7 API-failure and recovery scenarios passed");
})().catch(e=>{console.error(e);process.exitCode=1});
