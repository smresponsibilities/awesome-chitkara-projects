"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const {catalog,repositoryURL,intake,submission,metadataAdvice,qualityAdvice}=require("./catalog-rules.cjs");
const {evaluate}=require("./trusted-pr-check.cjs"),route=require("./triage-router.cjs");
const {makeCatalog,append,entry}=require("./test-fixtures.cjs"),cats=require("../.github/categories.json"),people=require("../tests/discovery/contributor-personas.json");
const rows=[],groups={structure:20,identity:25,forms:25,metadata:15,routing:15};
const premise={structure:"Visible headings and entries correspond to their parsed Markdown structure.",identity:"Repository URL normalization preserves the intended identity.",forms:"A completed form conveys visible, unambiguous answers and consent.",metadata:"Repository metadata and quality flags distinguish blocking issues from manual review.",routing:"Only fresh, well-formed workflow events are routed to intake."};
const has=(result,code)=>(result.errors||result).some(e=>e.code===code);
const now="2026-12-04T00:00:00Z";
const good={private:false,disabled:false,size:100,archived:false,fork:false,license:{spdx_id:"MIT"},pushed_at:now};
const opts={now,readmeText:"Purpose and setup instructions with documented test commands and reproduction evidence."};
async function run(p,group,name,inversion,fn){
 const id=group+"/"+p.id+"/"+name;
 try{const observed=await fn();rows.push({id,group,pass:true,premise:premise[group],inversion,observed:observed??"assertion passed"});}
 catch(e){rows.push({id,group,pass:false,premise:premise[group],inversion,error:e.message});}
}
async function main(){
 for(const p of people){
 const base=makeCatalog(cats,1),url="https://github.com/round5-fixture/"+p.id,n="Round five "+p.id,line=entry(n,url,p.description),current=append(base,p.category,line);
 const original={"Project repository":url,"Category":p.category,"Chitkara affiliation":"Synthetic fixture attestation; not a real student.","Setup or demo evidence":"Reviewed the fixture setup steps.","Why it is useful":p.description,"Original contribution and verification":"Checked the fixture source and documented test steps.","AI assistance":"No AI assistance","Confirmation":"- [x] I confirm consent, originality and privacy."};
 const body=(changes={})=>Object.entries({...original,...changes}).map(([k,v])=>"### "+k+"\n\n"+v).join("\n\n");
 const meta={title:"Add "+n,body:body(),changedPaths:["README.md"]};
 const section="## "+p.category+"\n";
 const checks=[
 ["duplicate-contents",base.replace("## Contents","## Contents\n\n## Contents"),"CAT011"],
 ["duplicate-related",base.replace("## Related Lists","## Related Lists\n\n## Related Lists"),"CAT011"],
 ["duplicate-footnotes",base+"## Footnotes\n","CAT011"],
 ["duplicate-contributing",base+"## Contributing\n","CAT011"],
 ["early-footnotes","## Footnotes\n\n"+base,"CAT011"],
 ["early-related","## Related Lists\n\n"+base.replace("## Related Lists",""),"CAT011"],
 ["early-contributing","## Contributing\n\n"+base.replace("## Contributing",""),"CAT011"],
 ["comment-wrap-contents",base.replace("## Contents","<!--\n## Contents").replace(section,"-->\n"+section),"CAT008"],
 ["comment-wrap-category",base.replace(section,"<!--\n"+section).replace("## Related Lists","-->\n## Related Lists"),"CAT008"],
 ["unclosed-intro-comment","<!--\n"+base,"CAT008"],
 ["unclosed-footer-comment",base+"<!--\n","CAT008"],
 ["unclosed-footer-fence",base+"~~~\n","CAT008"],
 ["html-details-wrap",base.replace("## Contents","<details>\n## Contents").replace("## Related Lists","</details>\n## Related Lists"),"CAT008"],
 ["html-div-wrap",base.replace(section,"<div>\n"+section),"CAT008"],
 ["html-table-wrap",base.replace(section,"<table>\n"+section),"CAT008"],
 ["html-pre-wrap",base.replace(section,"<pre>\n"+section),"CAT008"],
 ["duplicate-category",base.replace(section,section+"\n"+section),"CAT006"],
 ["missing-toc-entry",base.replace(/^- \[.*\]\(#.*\)\n/m,""),"CAT007"],
 ["swapped-category-headings",base.replace("## "+cats[0]+"\n","## "+cats[1]+"\n"),"CAT006"],
 ["malformed-maintenance-with-extra-file",base+"## Contents\n","CAT011"]
 ];
 for(const [name,input,code] of checks)await run(p,"structure",name,"A structurally misleading README may look valid to a line parser.",()=>{const x=name==="malformed-maintenance-with-extra-file"?evaluate(base,input,cats,cats,{title:"Fix docs",body:"",changedPaths:["README.md","CONTRIBUTING.md"]}):catalog(input,cats);assert.ok(has(x,code),code);return code;});
 const id="round5-"+p.id;
 const invalid=[
 ["post-normalization-dot","https://github.com/"+id+"/..git"],
 ["post-normalization-dotdot","https://github.com/"+id+"/...git"],
 ["post-normalization-dash","https://github.com/"+id+"/-.git"],
 ["post-normalization-empty","https://github.com/"+id+"/.git"],
 ["gitlab-post-normalization-dot","https://gitlab.com/"+id+"/group/..git"],
 ["codeberg-post-normalization-dotdot","https://codeberg.org/"+id+"/...git"],
 ["bitbucket-post-normalization-dash","https://bitbucket.org/"+id+"/-.git"],
 ["empty-owner","https://github.com//repo"],["empty-project","https://github.com/"+id+"/"],
 ["double-slash","https://github.com/"+id+"//repo"],["explicit-port","https://github.com:443/"+id+"/repo"],
 ["backslash","https://github.com/"+id+"\\repo"],["encoded-slash","https://github.com/"+id+"/repo%2Fextra"],
 ["encoded-dot","https://github.com/"+id+"/%2e"],["query-empty","https://github.com/"+id+"/repo?"],
 ["fragment-empty","https://github.com/"+id+"/repo#"],["git-scheme","git://github.com/"+id+"/repo"],
 ["ssh-form","git@github.com:"+id+"/repo"],["unicode-host","https://gіthub.com/"+id+"/repo"],
 ["subdomain","https://www.github.com/"+id+"/repo"],["newline","https://github.com/"+id+"/re\npo"]
 ];
 for(const [name,input] of invalid)await run(p,"identity",name,"An alternate spelling can change or invalidate the repository identity.",()=>assert.equal(repositoryURL(input),null));
 for(const [name,input,key] of [
 ["canonical-uppercase","HTTPS://GITHUB.COM/"+id.toUpperCase()+"/REPO.GIT/","github.com/"+id+"/repo"],
 ["nested-gitlab","https://gitlab.com/"+id+"/subgroup/repo.git","gitlab.com/"+id+"/subgroup/repo"],
 ["dot-in-project","https://codeberg.org/"+id+"/my.project","codeberg.org/"+id+"/my.project"],
 ["underscore-in-project","https://bitbucket.org/"+id+"/my_project","bitbucket.org/"+id+"/my_project"]
 ])await run(p,"identity",name,"Normalizing accepted URLs must preserve legitimate project names.",()=>assert.equal(repositoryURL(input)?.key,key));
 const consent=original.Confirmation;
 const formCases=[
 ["contradictory-consent",body({Confirmation:consent+"\n- [ ] I confirm consent, originality and privacy."}),"INT006"],
 ["duplicated-checked-box",body({Confirmation:consent+"\n"+consent}),"INT006"],
 ["consent-extra-prose",body({Confirmation:consent+"\nI do not agree."}),"INT006"],
 ["unclosed-comment",body()+"\n<!-- unfinished","INT009"],
 ["unclosed-tilde-fence",body()+"\n~~~","INT009"],
 ["unclosed-long-fence",body()+"\n"+String.fromCharCode(96).repeat(4),"INT009"],
 ["mismatched-fence",body()+"\n~~~\n"+String.fromCharCode(96).repeat(3),"INT009"],
 ["hidden-affiliation",body({"Chitkara affiliation":"<!-- Hidden attestation -->"}),"INT001"],
 ["fenced-affiliation",body({"Chitkara affiliation":"~~~\nSynthetic attestation\n~~~"}),"INT001"],
 ["duplicate-affiliation",body()+"\n### Chitkara affiliation\nAnother answer","INT008"],
 ["duplicate-setup",body()+"\n### Setup or demo evidence\nAnother answer","INT008"],
 ["duplicate-ai",body()+"\n### AI assistance\nNo AI assistance","INT008"],
 ["duplicate-usefulness",body()+"\n### Why it is useful\nAnother answer","INT008"],
 ["duplicate-original",body()+"\n### Original contribution and verification\nAnother answer","INT008"],
 ["duplicate-category",body()+"\n### Category\n"+p.category,"INT008"],
 ["duplicate-exception",body()+"\n### Exception context\nOne\n### Exception context\nTwo","INT008"],
 ["placeholder-three-dots-spaced",body({"Why it is useful":".  ."}),"INT001"],
 ["placeholder-mixed-decoration",body({"Setup or demo evidence":"**_TODO_**"}),"INT001"],
 ["missing-AI",body({"AI assistance":""}),"INT001"],
 ["invalid-AI-multiple",body({"AI assistance":"No AI assistance\nAI assisted; reviewed and tested"}),"INT007"],
 ["visible-capital-X",body({Confirmation:consent.replace("[x]","[X]")}),null],
 ["visible-three-space-checkbox",body({Confirmation:"   "+consent}),null],
 ["valid-CRLF",body().replace(/\n/g,"\r\n"),null],
 ["valid-comment-before-field",body().replace("### Category","<!-- Template hint -->\n### Category"),null],
 ["valid-fenced-original-evidence",body({"Original contribution and verification":"~~~text\nChecked the published reproducibility command and its result.\n~~~"}),null]
 ];
 for(const [name,input,code] of formCases)await run(p,"forms",name,"Form markup can conceal or contradict a required answer.",()=>{const x=intake(input,cats,"pr");if(code)assert.ok(has(x,code),JSON.stringify(x.errors));else assert.equal(x.errors.length,0,JSON.stringify(x.errors));return code||"valid";});
 const metadataCases=[
 ["internal-visibility",{visibility:"internal"},200,opts,"errors",/private/],
 ["explicit-private-visibility",{visibility:"private"},200,opts,"errors",/private/],
 ["disabled-archived",{disabled:true,archived:true},200,opts,"errors",/disabled/],
 ["zero-size-archived",{size:0,archived:true},200,opts,"errors",/empty/],
 ["archive-with-missing-doc",{archived:true},404,opts,"exceptions",/EX003/],
 ["archive-suppresses-inactive",{archived:true,pushed_at:"2000-01-01"},200,opts,"exceptions",/EX001/],
 ["inactivity-366-days",{pushed_at:"2025-12-03"},200,opts,"exceptions",/EX002/],
 ["readme-79-chars",{},200,{...opts,readmeText:"a".repeat(79)},"exceptions",/EX004/],
 ["readme-80-chars",{},200,{...opts,readmeText:"a".repeat(80)},"exceptions",null],
 ["whitespace-readme",{},200,{...opts,readmeText:" ".repeat(300)},"exceptions",/EX004/],
 ["fork-and-license",{fork:true,license:null},200,opts,"warnings",/fork/],
 ["exactly-365-days",{pushed_at:"2025-12-04"},200,opts,"exceptions",null]
 ];
 for(const [name,change,status,o,field,pattern] of metadataCases)await run(p,"metadata",name,"Boundary conditions and combined flags must retain the strongest review requirement.",()=>{const result=metadataAdvice({...good,...change},status,o);if(pattern)assert.ok(result[field].some(x=>pattern.test(x)),JSON.stringify(result));else assert.equal(result[field].length,0);if(name==="archive-suppresses-inactive")assert.ok(!result.exceptions.some(x=>x.startsWith("EX002")));return result;});
 for(const [name,fields,expected] of [
 ["quoted-model-filler",{"Why it is useful":"As an AI language model, I cannot demonstrate this."},"QUALITY001"],
 ["hyphenated-superlative",{"Why it is useful":"A world-class utility for all tasks."},"QUALITY002"],
 ["short-verification",{"Original contribution and verification":"All tested!"},"QUALITY003"]
 ])await run(p,"metadata",name,"A polished or short claim may still require explicit evidence.",()=>assert.ok(qualityAdvice(fields).some(x=>x.startsWith(expected))));
 const sha="a".repeat(40),head={sha,ref:"branch-"+p.id,repo:{full_name:"fixture/fork"}},pr={number:12,state:"open",head,base:{ref:"main",repo:{full_name:"fixture/catalog"}}};
 const event={event:"pull_request",name:"catalog-validation",head_sha:sha,head_branch:head.ref,head_repository:head.repo,pull_requests:[{number:12}],conclusion:"success"};
 const events=[
 ["invalid-sha",{head_sha:"not-a-sha"},pr,0],["short-sha",{head_sha:"a".repeat(39)},pr,0],
 ["nonhex-sha",{head_sha:"z".repeat(40)},pr,0],["missing-repo",{head_repository:null},pr,0],
 ["missing-branch",{head_branch:null},pr,0],["invalid-pr-number",{pull_requests:[{number:-1}]},pr,0],
 ["string-pr-number",{pull_requests:[{number:"12"}]},pr,0],["fraction-pr-number",{pull_requests:[{number:1.5}]},pr,0],
 ["duplicate-event-association",{pull_requests:[{number:12},{number:12}]},pr,1],
 ["missing-base",{}, {...pr,base:null},0],["missing-head",{}, {...pr,head:null},0],
 ["missing-head-repo",{}, {...pr,head:{...head,repo:null}},0],["missing-base-repo",{}, {...pr,base:{ref:"main"}},0],
 ["wrong-head-branch",{}, {...pr,head:{...head,ref:"other"}},0],["valid-uppercase-sha",{head_sha:sha.toUpperCase()},{...pr,head:{...head,sha:sha.toUpperCase()}},1]
 ];
 for(const [name,change,candidate,expected] of events)await run(p,"routing",name,"Malformed or ambiguous event associations must not reach write-enabled intake.",async()=>{let calls=0;await route({github:{rest:{pulls:{get:async()=>({data:candidate})}}},context:{repo:{owner:"fixture",repo:"catalog"},eventName:"workflow_run",payload:{workflow_run:{...event,...change}}},core:{info(){}}},async()=>{calls++});assert.equal(calls,expected);return {routed:calls};});
 }
 const out=process.argv[2]||"audit-round5";fs.mkdirSync(out,{recursive:true});
 assert.equal(rows.length,1000);assert.equal(new Set(rows.map(x=>x.id)).size,1000);
 for(const [g,count] of Object.entries(groups))assert.equal(rows.filter(x=>x.group===g).length,count*people.length,g);
 fs.writeFileSync(path.join(out,"round5.jsonl"),rows.map(x=>JSON.stringify(x)).join("\n")+"\n");
 const failed=rows.filter(x=>!x.pass),summary=Object.keys(groups).map(group=>({group,total:rows.filter(x=>x.group===group).length,passed:rows.filter(x=>x.group===group&&x.pass).length}));
 fs.writeFileSync(path.join(out,"summary.json"),JSON.stringify({total:rows.length,passed:rows.length-failed.length,failed:failed.length,groups:summary,limitations:"100 challenge definitions across 10 contexts. Mock routing, synthetic inputs; no live submissions."},null,2)+"\n");
 console.log(JSON.stringify(summary));for(const x of failed.slice(0,40))console.error("FAIL "+x.id+": "+x.error);
 console.log("ROUND5 "+(rows.length-failed.length)+"/"+rows.length+" passed; "+failed.length+" failed");if(failed.length)process.exitCode=1;
}
main().catch(e=>{console.error(e);process.exitCode=1});
