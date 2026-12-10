"use strict";
const fs=require("node:fs"),os=require("node:os"),path=require("node:path"),assert=require("node:assert/strict"),{spawnSync}=require("node:child_process");
const {makeCatalog,append,entry}=require("./test-fixtures.cjs"),{catalog,submission}=require("./catalog-rules.cjs"),{evaluate}=require("./trusted-pr-check.cjs");
const cats=require("../.github/categories.json"),people=require("../tests/discovery/contributor-personas.json");
const root=fs.mkdtempSync(path.join(os.tmpdir(),"catalog-concurrent-"));
const rows=[];
function git(cwd,args,allowFailure=false){const r=spawnSync("git",args,{cwd,encoding:"utf8",env:{...process.env,GIT_AUTHOR_NAME:"Fixture",GIT_AUTHOR_EMAIL:"fixture@example.invalid",GIT_COMMITTER_NAME:"Fixture",GIT_COMMITTER_EMAIL:"fixture@example.invalid"}});if(!allowFailure&&r.status!==0)throw Error(r.stderr||r.stdout);return r;}
function check(p,name,fn){try{fn();rows.push({id:p.id+"/"+name,pass:true})}catch(e){rows.push({id:p.id+"/"+name,pass:false,error:e.message})}}
function create(p,mode){
 const dir=fs.mkdtempSync(path.join(root,"case-")),read=()=>fs.readFileSync(path.join(dir,"README.md"),"utf8"),write=s=>fs.writeFileSync(path.join(dir,"README.md"),s);
 const g=(...args)=>git(dir,args);
 const save=message=>{g("add","README.md");g("commit","-qm",message)};
 const base=makeCatalog(cats,1),catA=p.category,catB=cats[(cats.indexOf(catA)+10)%cats.length];
 const urlA="https://github.com/concurrent-fixture/"+p.id+"-a",urlB=mode==="duplicate"?urlA:"https://github.com/concurrent-fixture/"+p.id+"-b";
 const nameA="First "+p.id,nameB="Second "+p.id,lineA=entry(nameA,urlA,p.description),lineB=entry(nameB,urlB,p.description);
 const body=(url,cat)=>Object.entries({"Project repository":url,"Category":cat,"Chitkara affiliation":"Synthetic contributor fixture only.","Setup or demo evidence":"Checked the fixture setup instructions.","Why it is useful":p.description,"Original contribution and verification":"Reviewed documented source and reproducible verification.","AI assistance":"No AI assistance","Confirmation":"- [x] I confirm consent, originality and privacy."}).map(([k,v])=>"### "+k+"\n\n"+v).join("\n\n");
 const meta=(name,url,cat)=>({title:"Add "+name,body:body(url,cat),changedPaths:["README.md"]});
 g("init","-q","-b","main");write(base);save("base");g("branch","second");g("switch","-qc","first");write(append(base,catA,lineA));save("first contribution");
 assert.equal(evaluate(base,read(),cats,cats,meta(nameA,urlA,catA)).length,0);
 g("switch","-q","second");const secondCat=mode==="same-category"?catA:catB;write(append(base,secondCat,lineB));save("second contribution");
 assert.equal(evaluate(base,read(),cats,cats,meta(nameB,urlB,secondCat)).length,0);
 g("switch","-q","main");g("merge","--ff-only","first");const updated=read();
 const merge=git(dir,["merge","--no-commit","--no-ff","second"],true);
 if(mode==="same-category"){
  assert.notEqual(merge.status,0,"Expected same-position merge conflict");
  assert.match(read(),/<<<<<<< HEAD/);
  g("merge","--abort");assert.equal(read(),updated);
  // Resolve explicitly by appending the second entry after the first.
  g("switch","-qc","resolved");write(append(updated,catA,lineB));save("resolved second contribution");
  assert.equal(evaluate(updated,read(),cats,cats,meta(nameB,urlB,catA)).length,0);
  g("switch","-q","main");g("merge","--ff-only","resolved");assert.equal(catalog(read(),cats).entries.length,cats.length+2);
 }else{
  assert.equal(merge.status,0,merge.stderr);
  const result=evaluate(updated,read(),cats,cats,meta(nameB,urlB,secondCat));
  if(mode==="duplicate"){assert.ok(result.some(e=>e.code==="CAT004"),"clean Git merge must still reject a duplicate");g("merge","--abort");assert.equal(read(),updated);}
  else{assert.equal(result.length,0,JSON.stringify(result));g("commit","-qm","merge second contribution");assert.equal(catalog(read(),cats).entries.length,cats.length+2);}
 }
}
try{
 for(const p of people){
  check(p,"distinct-cross-category-merge",()=>create(p,"distinct"));
  check(p,"duplicate-clean-merge-rejected",()=>create(p,"duplicate"));
  check(p,"same-category-conflict-and-resolution",()=>create(p,"same-category"));
 }
 const out=process.argv[2]||"audit-round2";fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,"git-concurrency.json"),JSON.stringify(rows,null,2)+"\n");
 const failed=rows.filter(x=>!x.pass);for(const x of failed)console.error("FAIL "+x.id+": "+x.error);
 console.log("GIT CONCURRENCY "+(rows.length-failed.length)+"/"+rows.length+" passed");if(failed.length)process.exitCode=1;
}finally{fs.rmSync(root,{recursive:true,force:true})}
