"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const {catalog,intake,submission}=require("./catalog-rules.cjs"),{evaluate}=require("./trusted-pr-check.cjs");
const {makeCatalog,append,entry}=require("./test-fixtures.cjs"),cats=require("../.github/categories.json");
const people=require("../tests/discovery/contributor-personas.json");
const out=process.argv[2]||"audit-round2",rows=[];
const has=(errors,code)=>errors.some(e=>e.code===code);
function test(p,name,premise,inversion,fn){const id=p.id+"/"+name;try{fn();rows.push({id,pass:true,premise,inversion})}catch(e){rows.push({id,pass:false,premise,inversion,error:e.message})}}
for(const p of people){
 const base=makeCatalog(cats,1),url="https://github.com/round2-fixture/"+p.id,name="Round two "+p.id,line=entry(name,url,p.description),current=append(base,p.category,line);
 const fields={"Project repository":url,"Category":p.category,"Chitkara affiliation":"Synthetic attestation for testing only.","Setup or demo evidence":"Read the public documentation and test commands.","Why it is useful":p.description,"Original contribution and verification":"Checked the relevant fixture source and reproduction instructions.","AI assistance":"No AI assistance","Confirmation":"- [x] I confirm consent, originality and privacy."};
 const body=(change={})=>Object.entries({...fields,...change}).map(([k,v])=>"### "+k+"\n\n"+v).join("\n\n");
 const meta={title:"Add "+name,body:body(),changedPaths:["README.md"]};
 const form=(changes)=>intake(body(changes),cats,"pr").errors;
 const audit=(candidate=current,modified=meta,registry=cats)=>evaluate(base,candidate,cats,registry,modified);
 const a="Visible evidence is meaningful",b="A placeholder or invisible character can look filled";
 for(const v of ["***","___","** **","\u200b\u200b\u200b","**not applicable**","**coming soon**","..","<pending>"]){
  test(p,"placeholder-"+JSON.stringify(v),a,b,()=>assert.ok(has(form({"Chitkara affiliation":v}),"INT001")));
 }
 test(p,"invisible name",a,b,()=>assert.ok(has(catalog(append(base,p.category,entry("\u200b\u200d",url)),cats).errors,"CAT010")));
 for(const v of ["    - [x] I confirm consent, originality and privacy.","\t- [x] I confirm consent, originality and privacy.","~~~\n- [x] I confirm consent, originality and privacy.\n~~~","> - [x] I confirm consent, originality and privacy."]){
  test(p,"hidden-confirmation-"+JSON.stringify(v),"A checked box records visible consent","Consent can be embedded in code or a quotation",()=>assert.ok(has(form({Confirmation:v}),"INT006")));
 }
 test(p,"normal consent","Visible consent works","Strict checks must not reject ordinary GitHub input",()=>assert.equal(form({}).length,0));
 test(p,"fenced repo","Repository URL is direct visible text","A code snippet can impersonate the form answer",()=>assert.ok(has(form({"Project repository":"~~~\n"+url+"\n~~~"}),"INT001")));
 test(p,"fenced setup","All evidence is prose","A real contributor supplies only a command block",()=>assert.equal(form({"Setup or demo evidence":"~~~sh\nnpm test\n~~~"}).length,0));
 test(p,"trusted valid addition","Trusted rules permit good submissions","Independent code must still accept a valid project",()=>assert.equal(audit().length,0));
 test(p,"trusted changed rules","Candidate code can be trusted","A project submission edits its own validator",()=>assert.ok(has(audit(current,{...meta,changedPaths:["README.md","scripts/catalog-rules.cjs"]}),"PR003")));
 test(p,"trusted changed registry","Categories are stable","A contributor changes the registry with a project",()=>assert.ok(has(audit(current,{...meta,changedPaths:["README.md",".github/categories.json"]},[...cats,"New category"]),"TRUST001")));
 test(p,"trusted wrong title","Title identifies a project","A project is disguised as maintenance",()=>assert.ok(has(audit(current,{...meta,title:"Fix docs"}),"PR004")));
 test(p,"trusted wrong body","A title proves the source matches","The form describes a different repository",()=>assert.ok(has(audit(current,{...meta,body:body({"Project repository":"https://github.com/other/project"})}),"PR005")));
 test(p,"concurrent duplicate","Two valid submissions stay valid","An earlier submission merges before a second",()=>assert.ok(has(submission(current,append(current,p.category,line),meta,cats).errors,"CAT004")));
 test(p,"concurrent distinct","A new base necessarily invalidates another project","A distinct project can be appended after the first",()=>{const u=url+"-second",n=name+" second",next=append(current,p.category,entry(n,u,p.description));assert.equal(submission(current,next,{...meta,title:"Add "+n,body:body({"Project repository":u})},cats).errors.length,0)});
 test(p,"concurrent stale candidate","A previously valid candidate is still valid","A stale README drops the first contributor's project",()=>{const u=url+"-second",n=name+" second",next=append(base,p.category,entry(n,u,p.description));assert.ok(has(submission(current,next,{...meta,title:"Add "+n,body:body({"Project repository":u})},cats).errors,"PR002"))});
}
fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,"round2.jsonl"),rows.map(x=>JSON.stringify(x)).join("\n")+"\n");
const failed=rows.filter(x=>!x.pass);for(const e of failed.slice(0,20))console.error("FAIL "+e.id+": "+e.error);
console.log("ROUND2 "+(rows.length-failed.length)+"/"+rows.length+" passed; "+failed.length+" failed");if(failed.length)process.exitCode=1;
