"use strict";
// This file is run from a separate checkout of the trusted base revision.
// Read candidate files as data only. No candidate module is loaded.
const fs=require("node:fs"),path=require("node:path"),{execFileSync}=require("node:child_process");
const {catalog,submission}=require("./catalog-rules.cjs");
const trusted=path.resolve(__dirname,"..");
function evaluate(base,current,baseCategories,candidateCategories,meta){
  const errors=[];
  const old=catalog(base,baseCategories);
  const union=[...new Set([...baseCategories,...candidateCategories])];
  // Catalog validates category order separately; for detection, scan union
  // categories and compare entry keys even if their order differs.
  const candidate=catalog(current,union);
  const known=new Set(old.entries.map(e=>e.key));
  const addition=candidate.entries.some(e=>!known.has(e.key));
  if(addition||/^Add\s+/i.test(meta.title||"")){
    if(JSON.stringify(baseCategories)!==JSON.stringify(candidateCategories)){
      errors.push({code:"TRUST001",message:"Do not alter category definitions while adding a project."});
    }
    errors.push(...submission(base,current,meta,baseCategories).errors);
  }else{
    errors.push(...catalog(current,candidateCategories).errors);
    if(JSON.stringify(baseCategories)!==JSON.stringify(candidateCategories)&&!meta.changedPaths.includes(".github/categories.json"))errors.push({code:"TRUST001",message:"Category registry changed without a corresponding registry file change."});
  }
  return errors;
}
if(require.main===module){
 const event=JSON.parse(fs.readFileSync(process.env.GITHUB_EVENT_PATH,"utf8")),pr=event.pull_request;
 if(!pr)throw Error("Expected a pull request event");
 const base=pr.base.sha;if(!/^[a-f0-9]{40}$/i.test(base))throw Error("Invalid base SHA");
 const paths=execFileSync("git",["diff","--name-only","-z",base,"HEAD"],{encoding:"utf8"}).split("\0").filter(Boolean);
 const baseCategories=JSON.parse(fs.readFileSync(path.join(trusted,".github/categories.json"),"utf8"));
 const candidateCategories=JSON.parse(fs.readFileSync(".github/categories.json","utf8"));
 if(!Array.isArray(candidateCategories)||candidateCategories.some(c=>typeof c!=="string"))throw Error("Invalid category registry");
 const errors=evaluate(fs.readFileSync(path.join(trusted,"README.md"),"utf8"),fs.readFileSync("README.md","utf8"),baseCategories,candidateCategories,{title:pr.title,body:pr.body,changedPaths:paths});
 for(const e of errors)console.error("::error::"+e.code+": "+e.message);
 if(errors.length)process.exitCode=1;
 else console.log("Trusted-base submission check passed; maintainer review still required.");
}
module.exports={evaluate};
