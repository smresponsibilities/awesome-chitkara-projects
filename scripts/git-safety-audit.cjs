"use strict";
const fs=require("node:fs"),os=require("node:os"),path=require("node:path"),assert=require("node:assert/strict"),{spawnSync}=require("node:child_process");
const root=fs.mkdtempSync(path.join(os.tmpdir(),"catalog-git-audit-"));
const rows=[];
function git(cwd,...args){const r=spawnSync("git",args,{cwd,encoding:"utf8",env:{...process.env,GIT_AUTHOR_NAME:"Fixture",GIT_AUTHOR_EMAIL:"fixture@example.invalid",GIT_COMMITTER_NAME:"Fixture",GIT_COMMITTER_EMAIL:"fixture@example.invalid"}});if(r.status!==0)throw Error(r.stderr);return r.stdout.trim()}
function check(name,fn){try{fn();rows.push({name,pass:true})}catch(e){rows.push({name,pass:false,error:e.message})}}
const workflow=fs.readFileSync(".github/workflows/delete-merged-branch.yml","utf8"),shell=workflow.split("        run: |\n")[1].split("\n").map(l=>l.slice(10)).join("\n");
assert.ok(shell.includes("--force-with-lease"));
const script=path.join(root,"cleanup.sh");fs.writeFileSync(script,shell);
const bin=path.join(root,"bin");fs.mkdirSync(bin);
fs.writeFileSync(path.join(bin,"gh"),[
"#!/usr/bin/env bash","set -eu",
'if [[ "$1" == auth ]]; then exit 0; fi',
'case "$*" in',
'  *default_branch*) echo "$FIX_DEFAULT";;',
'  *"state=open"*) printf "%s" "$FIX_OPEN";;',
'  *".protected"*) if [[ "$FIX_RACE" == yes ]]; then git --git-dir="$FIX_BARE" update-ref refs/heads/submission "$FIX_NEW"; fi; echo "$FIX_PROTECTED";;',
'  *) echo "Unexpected mock API request" >&2; exit 1;;',
'esac'
].join("\n")+"\n",{mode:0o755});
function scenario(label,options,expected){
 check(label,()=>{
  const dir=fs.mkdtempSync(path.join(root,"case-")),bare=path.join(dir,"remote.git"),work=path.join(dir,"work");fs.mkdirSync(work);
  git(dir,"init","--bare","-q",bare);git(work,"init","-q","-b","main");git(work,"commit","--allow-empty","-qm","base");
  const old=git(work,"rev-parse","HEAD");git(work,"commit","--allow-empty","-qm","new");const newer=git(work,"rev-parse","HEAD");
  git(work,"push","-q",bare,"HEAD:refs/heads/main");git(work,"push","-q",bare,old+":refs/heads/submission");
  if(options.tipMoved)git(dir,"--git-dir="+bare,"update-ref","refs/heads/submission",newer);
  if(options.absent)git(dir,"--git-dir="+bare,"update-ref","-d","refs/heads/submission");
  const branch=options.branch||"submission";
  const r=spawnSync("bash",[script],{cwd:work,encoding:"utf8",env:{...process.env,PATH:bin+":"+process.env.PATH,GITHUB_REPOSITORY:"fixture/catalog",GH_TOKEN:"fixture-only",HEAD_BRANCH:branch,HEAD_SHA:old,FIX_DEFAULT:options.defaultBranch||"main",FIX_OPEN:options.open?"19":"",FIX_PROTECTED:options.protected?"true":"false",FIX_RACE:options.race?"yes":"no",FIX_BARE:bare,FIX_NEW:newer,GIT_CONFIG_COUNT:"1",GIT_CONFIG_KEY_0:"url.file://"+bare+".insteadOf",GIT_CONFIG_VALUE_0:"https://github.com/fixture/catalog.git"}});
  const refs=git(dir,"--git-dir="+bare,"for-each-ref","--format=%(refname) %(objectname)","refs/heads");
  assert.ok(refs.includes("refs/heads/main "+newer),"main changed");
  if(expected==="deleted")assert.ok(!refs.includes("refs/heads/submission"),r.stderr);
  else assert.ok(refs.includes("refs/heads/submission "+((options.race||options.tipMoved)?newer:old)),r.stderr);
  assert.equal(r.status===0,!options.race,r.stderr);
 });
}
try{
 scenario("eligible deletion",{},"deleted");
 scenario("already absent",{absent:true},"deleted");
 scenario("main is preserved",{branch:"main"},"kept");
 scenario("default branch is preserved",{defaultBranch:"submission"},"kept");
 scenario("another open PR preserves branch",{open:true},"kept");
 scenario("protected branch preserved",{protected:true},"kept");
 scenario("changed tip preserved",{tipMoved:true},"kept");
 scenario("real Git race rejects stale force-with-lease",{race:true},"kept");
 const out=process.argv[2]||"audit-round2";fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,"git-safety.json"),JSON.stringify(rows,null,2)+"\n");
 for(const r of rows)console.log((r.pass?"PASS ":"FAIL ")+r.name+(r.error?": "+r.error:""));
 const fail=rows.filter(x=>!x.pass);console.log("GIT SAFETY "+(rows.length-fail.length)+"/"+rows.length+" passed");if(fail.length)process.exitCode=1;
}finally{fs.rmSync(root,{recursive:true,force:true})}
