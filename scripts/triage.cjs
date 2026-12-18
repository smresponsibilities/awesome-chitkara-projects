"use strict";
const {catalog,intake,metadataAdvice,qualityAdvice}=require("./catalog-rules.cjs");
const fs=require("node:fs");
const {feedback,currentDiagnostics}=require("./intake-feedback.cjs");
const categories=require("../.github/categories.json");
const labelConfig=require("../.github/labels.json");
module.exports=async function({github,context,core,catalogText}){
  const {owner,repo}=context.repo,scope={owner,repo};
  const desired=new Map(labelConfig.map(x=>[x.name,x]));
  async function ensure(names){
    const existing=new Map((await github.paginate(github.rest.issues.listLabelsForRepo,{...scope,per_page:100})).map(x=>[x.name,x]));
    for(const name of names){
      const d=desired.get(name);
      if(!d)continue;
      const e=existing.get(name);
      if(!e){
        try{await github.rest.issues.createLabel({...scope,...d})}
        catch(err){if(err.status!==422)throw err;await github.rest.issues.getLabel({...scope,name})}
      }else if(e.color!==d.color||e.description!==d.description){
        await github.rest.issues.updateLabel({...scope,name,color:d.color,description:d.description});
      }
    }
  }
  if(context.eventName==="push"||context.eventName==="workflow_dispatch"){
    await ensure([...desired.keys()]);
    core.info("Synced "+desired.size+" managed labels.");
    return;
  }
  const pr=context.payload.pull_request,item=pr||context.payload.issue;
  if(!item||item.state!=="open")return;
  const title=item.title||"";
  const formBody=item.body||"";
  const hasProjectForm=/^### Project repository\s*$/m.test(formBody);
  const kind=pr?(/^Add\s+/i.test(title)||hasProjectForm?"pr":null):(/^Suggest project:/i.test(title)||item.labels?.some(l=>l.name==="suggestion")?"suggestion":null);
  if(!kind){
    const labels=pr?[]:/^Fix entry:|^Remove or correct:/i.test(title)?["maintenance"]:/^Category:/i.test(title)?["category request"]:/^Help:/i.test(title)?["contribution help"]:[];
    if(labels.length){await ensure(labels);await github.rest.issues.addLabels({...scope,issue_number:item.number,labels})}
    return;
  }
  const result=intake(item.body,categories,kind),errors=result.errors.map(x=>x.code+": "+x.message),warnings=qualityAdvice(result.fields),exceptions=[];
  // Use only trusted main checkout, never a PR artifact or contributor code.
  if(kind==="suggestion"&&result.url){
    try{
      const index=catalog(catalogText??fs.readFileSync("README.md","utf8"),categories);
      if(index.errors.length)warnings.push("The current directory could not be validated. A maintainer must check for duplicates.");
      else if(index.entries.some(e=>e.key===result.url.key))errors.push("CAT004: This repository is already listed. Request a correction instead of adding a duplicate.");
    }catch(e){warnings.push("The current directory could not be checked. A maintainer must check for duplicates.")}
  }
  const diagnostics=pr?await currentDiagnostics(github,scope,pr,categories):{status:"not-applicable",errors:[]};
  // Recompute exact current errors from trusted rules, not untrusted run logs.
  for(const e of diagnostics.errors){
    if(!errors.includes(e.message))errors.push(e.message);
  }
  if(pr&&pr.mergeable===false)errors.push("PR010: The current branch has merge conflicts with main. Update your branch and resolve conflicts before review.");
  const validation=context.payload.validation_conclusion;
  if(pr&&validation!=="success"){
    if(validation==="failure"&&(!diagnostics.errors.length||diagnostics.status!=="verified"))errors.push("PR009: The read-only catalog validation failed. Open the Checks tab for the exact error and fix it before review.");
    else if(validation==="failure")warnings.push("The recorded catalog validation failed; address the current errors and re-run the checks.");
    else warnings.push("No successful catalog validation was supplied to this intake. Check the current PR checks before review.");
  }
  const request=(result.fields["Exception context"]||"").trim();
  if(request&&!/^(?:_?no response_?|none|n\/a)$/i.test(request))exceptions.push("EX005: An exception was requested. A maintainer must review its evidence.");
  if(result.url&&result.url.host==="github.com"){
    const target={owner:result.url.owner,repo:result.url.repo};
    try{
      const {data}=await github.rest.repos.get(target);
      if(kind==="suggestion"&&data.full_name){
        const canonical="github.com/"+data.full_name.toLowerCase();
        if(canonical!==result.url.key){
          try{
            const index=catalog(catalogText??fs.readFileSync("README.md","utf8"),categories);
            if(!index.errors.length&&index.entries.some(e=>e.key===canonical))errors.push("CAT004: This repository resolves to a project already listed. Request a correction rather than adding a duplicate.");
            else warnings.push("The repository URL resolves to a different canonical name. Use the current repository homepage.");
          }catch(e){warnings.push("The canonical repository URL needs manual duplicate review.")}
        }
      }
      let status=200,readmeText;
      try{
        const {data:doc}=await github.rest.repos.getReadme(target);
        if(doc?.encoding==="base64"&&typeof doc.content==="string"&&doc.content.length<2000000)readmeText=Buffer.from(doc.content,"base64").toString("utf8");
      }catch(e){if(e.status===404)status=404;else throw e}
      if(status===200&&readmeText===undefined)warnings.push("README content could not be inspected. A maintainer must check the documentation.");
      const evidence=metadataAdvice(data,status,{readmeText});
      errors.push(...evidence.errors);warnings.push(...evidence.warnings);exceptions.push(...evidence.exceptions);
    }catch(e){
      if(e.status===404)errors.push("The repository is not publicly accessible. Check the URL and visibility.");
      else if(e.status===429||e.status===403)warnings.push("Repository metadata lookup was rate-limited or forbidden. Retry later or request maintainer review; access and eligibility remain unverified.");
      else if(e.status===401)warnings.push("Repository metadata lookup was unauthorized. A maintainer must check the integration; do not provide credentials.");
      else warnings.push("Repository metadata could not be verified automatically. A maintainer must review it.");
    }
  }else if(result.url){exceptions.push("EX006: Non-GitHub repository evidence requires human review because the GitHub API cannot verify this host.")}
  const status=errors.length?"status: needs details":(warnings.length||exceptions.length)?"status: manual review":"status: intake complete";
  const labels=[kind==="pr"?"submission":"suggestion",status];
  if(result.category)labels.push("category: "+result.category);
  if(exceptions.length)labels.push("exception needed");
  if(warnings.some(x=>x.startsWith("QUALITY")))labels.push("quality review");
  await ensure(labels);
  const scopeItem={...scope,issue_number:item.number};
  // Reconcile only labels owned by this intake automation; preserve unrelated labels.
  const existing=await github.paginate(github.rest.issues.listLabelsOnIssue,{...scopeItem,per_page:100});
  for(const l of existing){
    if((l.name.startsWith("status: ")||l.name.startsWith("category: ")||l.name==="exception needed"||l.name==="quality review")&&desired.has(l.name)&&!labels.includes(l.name)){
      try{await github.rest.issues.removeLabel({...scopeItem,name:l.name})}catch(e){if(e.status!==404)throw e}
    }
  }
  await github.rest.issues.addLabels({...scopeItem,labels});
  const marker="<!-- awesome-intake:v1 -->";
  const message=[marker,"### Submission intake",errors.length?"Thanks for sharing! A few things need fixing before we can review your project.":exceptions.length?"Thanks for sharing! This one needs an exception review.":"Thanks for sharing! The intake fields are complete. Human review is still required.",...feedback(errors,exceptions,warnings,kind,result.fields,diagnostics.entry,diagnostics.status),"","[Contribution guide](https://github.com/"+owner+"/"+repo+"/blob/main/CONTRIBUTING.md) · [Submission help](https://github.com/"+owner+"/"+repo+"/issues/new?template=contribution-help.yml)","These checks cannot establish affiliation, originality, safety, AI authorship or whether the project actually runs. An exception label is not approval. Edit this submission to refresh the report."].join("\n");
  const comments=await github.paginate(github.rest.issues.listComments,{...scopeItem,per_page:100});
  const previous=comments.find(x=>x.user?.login==="github-actions[bot]"&&x.body?.startsWith(marker));
  if(!previous)await github.rest.issues.createComment({...scopeItem,body:message});
  else if(previous.body!==message)await github.rest.issues.updateComment({...scope,comment_id:previous.id,body:message});
};
