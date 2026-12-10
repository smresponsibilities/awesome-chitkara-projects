"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict"),path=require("node:path");
const {catalog,intake,submission,qualityAdvice,metadataAdvice}=require("./catalog-rules.cjs");
const {makeCatalog,append,entry}=require("./test-fixtures.cjs");
const triage=require("./triage.cjs"),route=require("./triage-router.cjs");
const categories=require("../.github/categories.json"),labels=require("../.github/labels.json");
const groups=require("../tests/discovery/assumptions.json"),people=require("../tests/discovery/contributor-personas.json");
const now="2026-12-04T00:00:00Z",goodDoc="Purpose, setup, usage, test commands, reproduction steps and limitations documented in this fixture.";
const metadata={private:false,disabled:false,archived:false,fork:false,size:100,license:{spdx_id:"MIT"},pushed_at:"2026-12-01T00:00:00Z"};
const verdict={complete:"status: intake complete",manual:"status: manual review",blocked:"status: needs details"};
const outcomes=[],scenarios=[],defects=[];
const names={};
function register(group,cases){names[group]=cases}
function textForm(p,url,changes={},kind="suggestion"){
 const fields={"Project name":"Fixture "+p.id,"Project repository":url,"Category":p.category,"Chitkara affiliation":"Synthetic creator attestation for "+p.id+"; no real person represented.","Setup or demo evidence":"Public setup and demonstration instructions reviewed in this fixture.","Why it is useful":p.description,"Original contribution and verification":"Reviewed the specific source or design file and the documented reproduction steps.","AI assistance":"No AI assistance","One-line description":p.description,"Confirmation":"- [x] I confirm consent, originality and privacy.",...changes};
 if(kind==="pr"){delete fields["Project name"];delete fields["One-line description"]}
 return Object.entries(fields).map(([k,v])=>"### "+k+"\n\n"+v).join("\n\n");
}
function harness(index,options={}){
 const known=new Map(labels.map(l=>[l.name,l])),applied=new Set(["help wanted"]),comments=[];
 let opts={...options};
 const error=status=>Object.assign(Error("simulated API response "+status),{status});
 const issues={
 listLabelsForRepo:async()=>[...known.values()],createLabel:async l=>known.set(l.name,l),updateLabel:async l=>known.set(l.name,l),getLabel:async({name})=>({data:known.get(name)}),
 listLabelsOnIssue:async()=>[...applied].map(name=>({name})),addLabels:async({labels})=>labels.forEach(l=>applied.add(l)),removeLabel:async({name})=>applied.delete(name),
 listComments:async()=>comments,createComment:async({body})=>comments.push({id:1,user:{login:"github-actions[bot]"},body}),updateComment:async({comment_id,body})=>{assert.equal(comment_id,1);comments[0].body=body}
 };
 const github={paginate:async(fn,args)=>fn(args),rest:{issues,repos:{
 get:async()=>{if(opts.apiError)throw error(opts.apiError);return {data:{...metadata,...opts.meta}}},
 getReadme:async()=>{if(opts.readmeError)throw error(opts.readmeError);return {data:opts.unreadable?{}:{encoding:"base64",content:Buffer.from(opts.doc??goodDoc).toString("base64")}}}
 }}};
 return {applied,comments,set:o=>{opts={...opts,...o}},async run(body,kind="suggestion",validation="success",title){
 const item={number:1,state:"open",title:title??(kind==="pr"?"Add Fixture":"Suggest project: Fixture"),body};
 await triage({github,catalogText:index,context:{repo:{owner:"fixture",repo:"catalog"},eventName:kind==="pr"?"pull_request_target":"issues",payload:kind==="pr"?{pull_request:item,validation_conclusion:validation}:{issue:item}},core:{info(){}}});
 return {status:[...applied].filter(l=>l.startsWith("status: ")),labels:[...applied],comment:comments[0]?.body||"",comments:comments.length};
 }};
}
function state(p){const url="https://github.com/discovery-fixture/"+p.id,base=makeCatalog(categories,1),line=entry("Fixture "+p.id,url,p.description);return {p,url,base,line,form:(changes={},kind="suggestion")=>textForm(p,url,changes,kind),candidate:append(base,p.category,line)}}
function codes(result){return result.errors.map(x=>x.code)}
function checkCode(result,expected){assert.ok(codes(result).includes(expected),"expected "+expected+"; observed "+codes(result))}
async function bot(s,opts,changes,expected,pattern,kind="suggestion",validation="success"){
 const h=harness(s.base,opts),r=await h.run(s.form(changes,kind),kind,validation);
 assert.deepEqual(r.status,[verdict[expected]]);
 if(pattern)assert.match(r.comment,pattern);
 assert.equal(r.comments,1);assert.ok(r.labels.includes("help wanted"));
 return {status:r.status[0],labels:r.labels.filter(l=>l!=="help wanted"),feedback:r.comment.split("\n").filter(x=>x.startsWith("- ")).slice(0,5)};
}
function formCase(field,value,code){return async s=>{checkCode(intake(s.form({[field]:value}),categories,"suggestion"),code);return {code}}}
function prCase(change,code){return async s=>{const meta={title:"Add Fixture "+s.p.id,body:s.form({},"pr"),changedPaths:["README.md"]};const x=change(s,meta);checkCode(submission(s.base,x.candidate??s.candidate,x.meta??meta,categories),code);return {code}}}
function validForm(s,body=s.form()){assert.equal(intake(body,categories,"suggestion").errors.length,0);return {status:"format pass; human review required"}}
register("first-time",[
 ["empty project name",formCase("Project name","","INT004")],["unknown category",formCase("Category","A category not in the directory","INT003")],
 ["missing demo",formCase("Setup or demo evidence","","INT001")],["unchecked consent",formCase("Confirmation","- [ ] I confirm consent, originality and privacy.","INT006")],
 ["corrected form",async s=>{const h=harness(s.base),a=await h.run(s.form({"Setup or demo evidence":""}));assert.deepEqual(a.status,[verdict.blocked]);const b=await h.run(s.form());assert.deepEqual(b.status,[verdict.complete]);assert.equal(b.comments,1);return {before:a.status[0],after:b.status[0]}}],
 ["valid contributor",async s=>validForm(s)],["wrong PR title",prCase((s,m)=>({meta:{...m,title:"My project"}}),"PR004")],
 ["file instead of repository",formCase("Project repository","https://github.com/fixture/a/blob/main/README.md","INT002")],
 ["code-fenced setup evidence",async s=>validForm(s,s.form({"Setup or demo evidence":"~~~sh\nnpm test\n~~~"}))],
 ["first PR with existing entries",async s=>{assert.equal(submission(s.base,s.candidate,{title:"Add Fixture "+s.p.id,body:s.form({},"pr"),changedPaths:["README.md"]},categories).errors.length,0);return {status:"format pass"}}]
]);
register("eligibility",[
 ["private repository",s=>bot(s,{meta:{private:true}},{}, "blocked",/private/)],["disabled repository",s=>bot(s,{meta:{disabled:true}},{}, "blocked",/disabled/)],
 ["empty source",s=>bot(s,{meta:{size:0}},{}, "blocked",/empty/)],["missing affiliation",formCase("Chitkara affiliation","","INT001")],
 ["affiliation placeholder",formCase("Chitkara affiliation","**TBD**","INT001")],["missing original work",formCase("Original contribution and verification","","INT001")],
 ["fork requires original contribution review",s=>bot(s,{meta:{fork:true}},{}, "manual",/fork/)],["third party unknown provenance",s=>bot(s,{},{"AI assistance":"Unknown (third-party recommendation)"},"manual",/QUALITY004/)],
 ["invalid AI declaration",formCase("AI assistance","Maybe","INT007")],["accessible source is not approval",s=>bot(s,{},{},"complete",/Human review is still required/)]
]);
register("documentation",[
 ["no README",s=>bot(s,{readmeError:404},{},"manual",/EX003/)],["tiny README",s=>bot(s,{doc:"Hi"},{},"manual",/EX004/)],
 ["empty README",s=>bot(s,{doc:""},{},"manual",/EX004/)],["unreadable README",s=>bot(s,{unreadable:true},{},"manual",/could not be inspected/)],
 ["README permission problem",s=>bot(s,{readmeError:403},{},"manual",/could not be verified/)],["missing license",s=>bot(s,{meta:{license:null}},{},"manual",/license/)],
 ["unidentified license",s=>bot(s,{meta:{license:{spdx_id:"NOASSERTION"}}},{},"manual",/license/)],["alternative documentation",s=>bot(s,{readmeError:404},{"Exception context":"Public wiki provides setup and reproduction."},"manual",/EX005/)],
 ["documented source",s=>bot(s,{},{},"complete",/Human review/)],["README API unavailable",s=>bot(s,{readmeError:503},{},"manual",/could not be verified/)]
]);
register("quality",[
 ["template filler",s=>bot(s,{},{"Why it is useful":"Lorem ipsum template text."},"manual",/QUALITY001/)],["unsubstantiated superlative",s=>bot(s,{},{"One-line description":"A revolutionary application for students."},"manual",/QUALITY002/)],
 ["absolute accuracy",s=>bot(s,{},{"Why it is useful":"The model is 100% accurate."},"manual",/QUALITY002/)],["generic verification",s=>bot(s,{},{"Original contribution and verification":"Works great."},"manual",/QUALITY003/)],
 ["unknown provenance",s=>bot(s,{},{"AI assistance":"Unknown (third-party recommendation)"},"manual",/QUALITY004/)],["reviewed AI assistance",s=>bot(s,{},{"AI assistance":"AI assisted; reviewed and tested"},"complete",/Human review/)],
 ["plain direct explanation",s=>bot(s,{},{"Why it is useful":"Students can read the source and reproduce the documented example."},"complete",/Human review/)],
 ["placeholder description",formCase("One-line description","todo","INT005")],["overlong description",formCase("One-line description","A"+"x".repeat(240)+".","INT005")],
 ["unverified generated claim",s=>bot(s,{},{"Original contribution and verification":"Verified"},"manual",/QUALITY003/)]
]);
register("adversarial",[
 ["hidden comment",prCase(s=>({candidate:append(s.candidate,s.p.category,"<!-- hidden entry -->")}),"CAT008")],
 ["hidden fence",prCase(s=>({candidate:append(s.candidate,s.p.category,"~~~\n"+s.line+"\n~~~")}),"CAT008")],
 ["HTML name",prCase(s=>({candidate:s.candidate.replace("Fixture "+s.p.id,"<img src=x> Fixture "+s.p.id)}),"CAT009")],
 ["secondary link",prCase(s=>({candidate:s.candidate.replace(s.p.description,"A project with [another link](https://example.org).")}),"CAT009")],
 ["unrelated file",prCase((s,m)=>({meta:{...m,changedPaths:["README.md","scripts/triage.cjs"]}}),"PR003")],
 ["remove existing",prCase(s=>({candidate:s.candidate.replace(/^.*\[Existing 0-0\].*\n/m,"")}),"PR002")],
 ["edit existing",prCase(s=>({candidate:s.candidate.replace("Existing 0-0","Edited existing")}),"PR002")],
 ["change unrelated heading",prCase(s=>({candidate:s.candidate.replace("# Regression fixture","# Different title")}),"PR008")],
 ["mismatched repository",prCase((s,m)=>({meta:{...m,body:s.form({"Project repository":"https://github.com/other/source"},"pr")}}),"PR005")],
 ["mismatched category",prCase((s,m)=>({meta:{...m,body:s.form({"Category":categories[(categories.indexOf(s.p.category)+1)%categories.length]},"pr")}}),"PR006")],
 ["two additions",prCase(s=>({candidate:append(s.candidate,s.p.category,entry("Another","https://github.com/fixture/another"))}),"PR001")],
 ["URL credentials",formCase("Project repository","https://github.com@evil.example/a/b","INT002")],
 ["URL path traversal",formCase("Project repository","https://github.com/a/%2e%2e","INT002")],
 ["duplicate field",async s=>{checkCode(intake(s.form()+"\n\n### Confirmation\n\n- [ ] I confirm consent, originality and privacy.",categories,"suggestion"),"INT008");return {code:"INT008"}}],
 ["blank project name",async s=>{checkCode(catalog(append(s.base,s.p.category,entry("   ",s.url)),categories),"CAT010");return {code:"CAT010"}}]
]);
register("exceptions",[
 ["archive",s=>bot(s,{meta:{archived:true}},{},"manual",/EX001/)],["inactive",s=>bot(s,{meta:{pushed_at:"2020-01-01"}},{},"manual",/EX002/)],
 ["missing README",s=>bot(s,{readmeError:404},{},"manual",/EX003/)],["minimal README",s=>bot(s,{doc:"A short note."},{},"manual",/EX004/)],
 ["explicit exception",s=>bot(s,{},{"Exception context":"A published report contains the reproduction instructions."},"manual",/EX005/)],
 ["GitLab source",s=>bot(s,{},{"Project repository":"https://gitlab.com/group/subgroup/"+s.p.id},"manual",/EX006/)],
 ["Codeberg source",s=>bot(s,{},{"Project repository":"https://codeberg.org/fixture/"+s.p.id},"manual",/EX006/)],
 ["Bitbucket source",s=>bot(s,{},{"Project repository":"https://bitbucket.org/fixture/"+s.p.id},"manual",/EX006/)],
 ["exception cannot waive private",s=>bot(s,{meta:{private:true}},{"Exception context":"Please review anyway."},"blocked",/private/)],
 ["exception cannot waive consent",s=>bot(s,{meta:{archived:true}},{"Confirmation":"- [ ] I confirm consent, originality and privacy."},"blocked",/INT006/)]
]);
register("duplicates",[
 ["same repository already listed",async s=>{const h=harness(s.candidate),r=await h.run(s.form());assert.deepEqual(r.status,[verdict.blocked]);assert.match(r.comment,/CAT004/);return {status:r.status[0]}}],
 ["case alias",async s=>{const h=harness(s.candidate),r=await h.run(s.form({"Project repository":s.url.toUpperCase()}));assert.deepEqual(r.status,[verdict.blocked]);return {status:r.status[0]}}],
 ["git suffix alias",async s=>{const h=harness(s.candidate),r=await h.run(s.form({"Project repository":s.url+".git/"}));assert.deepEqual(r.status,[verdict.blocked]);return {status:r.status[0]}}],
 ["canonical repository redirect",async s=>{const h=harness(s.candidate,{meta:{full_name:"discovery-fixture/"+s.p.id}}),r=await h.run(s.form({"Project repository":"https://github.com/old-owner/"+s.p.id}));assert.deepEqual(r.status,[verdict.blocked]);assert.match(r.comment,/CAT004/);return {status:r.status[0]}}],
 ["different canonical URL",s=>bot(s,{meta:{full_name:"new-owner/"+s.p.id}},{},"manual",/canonical name/)],
 ["cross-category duplicate",async s=>{const other=categories[(categories.indexOf(s.p.category)+1)%categories.length];checkCode(catalog(append(s.candidate,other,s.line),categories),"CAT004");return {code:"CAT004"}}],
 ["two submissions against stale base",async s=>{checkCode(submission(s.candidate,append(s.candidate,s.p.category,s.line),{title:"Add Fixture "+s.p.id,body:s.form({},"pr"),changedPaths:["README.md"]},categories),"CAT004");return {code:"CAT004"}}],
 ["same name different repository",async s=>{const candidate=append(s.candidate,s.p.category,entry("Fixture "+s.p.id,"https://github.com/other/"+s.p.id));assert.equal(catalog(candidate,categories).errors.length,0);return {status:"format pass; review distinct identity"}}],
 ["fork may be duplicate",s=>bot(s,{meta:{fork:true}},{},"manual",/fork/)],
 ["correction after duplicate removal",async s=>{const a=await harness(s.candidate).run(s.form()),b=await harness(s.base).run(s.form());assert.deepEqual(a.status,[verdict.blocked]);assert.deepEqual(b.status,[verdict.complete]);return {before:a.status[0],after:b.status[0]}}]
]);
register("recovery",[
 ["API 404",s=>bot(s,{apiError:404},{},"blocked",/not publicly accessible/)],["API 403",s=>bot(s,{apiError:403},{},"manual",/could not be verified/)],
 ["API 429",s=>bot(s,{apiError:429},{},"manual",/could not be verified/)],["API 500",s=>bot(s,{apiError:500},{},"manual",/could not be verified/)],
 ["API 503 then recover",async s=>{const h=harness(s.base,{apiError:503});const a=await h.run(s.form());h.set({apiError:null});const b=await h.run(s.form());assert.deepEqual(a.status,[verdict.manual]);assert.deepEqual(b.status,[verdict.complete]);assert.equal(b.comments,1);return {before:a.status[0],after:b.status[0]}}],
 ["failed PR",s=>bot(s,{},{},"blocked",/PR009/,"pr","failure")],["cancelled PR",s=>bot(s,{},{},"manual",/No successful catalog/,"pr","cancelled")],
 ["manual recovery without successful validation",async s=>{const h=harness(s.base);const r=await h.run(s.form({},"pr"),"pr",null);assert.deepEqual(r.status,[verdict.manual]);return {status:r.status[0]}}],
 ["repeated event no new comment",async s=>{const h=harness(s.base);await h.run(s.form());const r=await h.run(s.form());assert.equal(r.comments,1);return {comments:r.comments}}],
 ["changed category reconciles",async s=>{const h=harness(s.base);await h.run(s.form());const next=categories[(categories.indexOf(s.p.category)+1)%categories.length],r=await h.run(s.form({Category:next}));assert.ok(r.labels.includes("category: "+next));assert.ok(!r.labels.includes("category: "+s.p.category));return {category:next}}]
]);
async function routing(s,variant){
 const sha="a".repeat(40),head={sha,ref:"fixture-"+s.p.id,repo:{full_name:"fixture/fork"}},base={ref:"main",repo:{full_name:"fixture/catalog"}};
 const pr={number:1,state:"open",head,base},run={event:"pull_request",name:"catalog-validation",head_sha:sha,head_branch:head.ref,head_repository:head.repo,pull_requests:[{number:1}],conclusion:"success"};
 let expected=0;
 if(variant==="stale")pr.head={...head,sha:"b".repeat(40)};
 if(variant==="closed")pr.state="closed";
 if(variant==="wrong-base")pr.base={...base,ref:"other"};
 if(variant==="unrelated")run.name="other";
 if(variant==="fresh")expected=1;
 const calls=[];await route({github:{rest:{pulls:{get:async()=>({data:pr})}}},context:{repo:{owner:"fixture",repo:"catalog"},eventName:"workflow_run",payload:{workflow_run:run}},core:{info(){}}},async arg=>calls.push(arg));
 assert.equal(calls.length,expected);return {routed:calls.length};
}
register("maintenance",[
 ["correction issue",async s=>{const h=harness(s.base),r=await h.run("Correction request","suggestion","success","Fix entry: Fixture");assert.ok(r.labels.includes("maintenance"));assert.equal(r.comments,0);return {label:"maintenance"}}],
 ["category request",async s=>{const r=await harness(s.base).run("Category proposal","suggestion","success","Category: New field");assert.ok(r.labels.includes("category request"));return {label:"category request"}}],
 ["help request",async s=>{const r=await harness(s.base).run("Help request","suggestion","success","Help: CI");assert.ok(r.labels.includes("contribution help"));return {label:"contribution help"}}],
 ["maintenance no catalog change",async s=>{assert.equal(submission(s.base,s.base,{title:"Fix documentation",body:"",changedPaths:["CONTRIBUTING.md"]},categories).errors.length,0);return {status:"format pass"}}],
 ["maintenance hides new project",prCase((s,m)=>({meta:{...m,title:"Fix docs"}}),"PR004")],
 ["stale PR event",s=>routing(s,"stale")],["closed PR event",s=>routing(s,"closed")],["wrong base",s=>routing(s,"wrong-base")],["unrelated workflow",s=>routing(s,"unrelated")],["fresh PR event",s=>routing(s,"fresh")]
]);
register("mobile-ux",[
 ["CRLF form",async s=>validForm(s,s.form().replace(/\n/g,"\r\n"))],["trailing spaces and blank lines",async s=>validForm(s,s.form().replace(/\n/g," \n")+"\n\n")],
 ["unchecked mobile checkbox",formCase("Confirmation","- [ ] I confirm consent, originality and privacy.","INT006")],
 ["copied placeholder",formCase("Setup or demo evidence","_No response_","INT001")],
 ["copied confirmation in fence",formCase("Confirmation","~~~\n- [x] I confirm consent, originality and privacy.\n~~~","INT006")]
]);
(async()=>{
 const out=process.argv[2]||"audit-output";fs.mkdirSync(out,{recursive:true});
 for(const g of groups){
  const cases=names[g.id];assert.equal(cases.length*people.length,g.count,g.id);
  for(const p of people)for(const [challenge,test] of cases){
   const id=g.id+"/"+p.id+"/"+challenge.replace(/ /g,"-"),scenario={id,group:g.id,persona:p.id,category:p.category,derivation:g.premise,inversion:g.inversion,challenge,scope:"isolated executable simulation"};
   scenarios.push(scenario);
   try{const observed=await test(state(p));outcomes.push({id,pass:true,observed});}
   catch(e){const failure={id,pass:false,error:String(e.message)};outcomes.push(failure);defects.push({...scenario,error:failure.error});}
  }
 }
 assert.equal(scenarios.length,1000);assert.equal(new Set(scenarios.map(s=>s.id)).size,1000);
 const jsonl=(file,rows)=>fs.writeFileSync(path.join(out,file),rows.map(x=>JSON.stringify(x)).join("\n")+"\n");
 jsonl("scenarios.jsonl",scenarios);jsonl("outcomes.jsonl",outcomes);fs.writeFileSync(path.join(out,"discovered-defects.json"),JSON.stringify(defects,null,2)+"\n");
 const summary=groups.map(g=>({group:g.id,total:g.count,passed:outcomes.filter(o=>o.id.startsWith(g.id+"/")&&o.pass).length}));
 fs.writeFileSync(path.join(out,"summary.json"),JSON.stringify({total:1000,passed:outcomes.filter(o=>o.pass).length,failed:defects.length,groups:summary,limitations:["Ten persona contexts crossed with 100 distinct challenge definitions, not 1,000 independent human-authored journeys.","Mock GitHub API; no external project execution, public issue creation, real browser/mobile rendering, actual merge, branch deletion or identity verification."]},null,2)+"\n");
 console.log(JSON.stringify(summary));for(const d of defects.slice(0,30))console.error("FAIL "+d.id+": "+d.error);
 console.log("DISCOVERY "+(1000-defects.length)+"/1000 passed; "+defects.length+" failed");
 if(defects.length)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1});
