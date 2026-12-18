"use strict";
const {submission}=require("./catalog-rules.cjs");

// All examples are fictional. Never manufacture contributor declarations.
const FIELDS=[
 ["Project repository","Paste one public repository root, e.g. https://github.com/example/project (not a demo, README, branch or file URL)."],
 ["Category","Copy one exact heading from Contents, e.g. Web Apps. Use the category request form if none fits."],
 ["Chitkara affiliation","State student, alumni or faculty and public evidence or creator attestation. Campus/year are optional; no IDs or private records."],
 ["Setup or demo evidence","Link the README installation section, public release or demo; state the commands or steps you actually tried and any limitations."],
 ["Why it is useful","Explain a concrete task or learning outcome. Example: Students can visualize scheduling algorithms and compare waiting times."],
 ["Original contribution and verification","Identify what you built, a source file or test, what differs from related work, and the actual verification result. State if not run."],
 ["AI assistance","Use exactly one line: No AI assistance | AI assisted; reviewed and tested | Unknown (third-party recommendation). Choose the truthful option; explain context in Original contribution."],
 ["Confirmation","Only after confirming consent, originality and privacy, use exactly: `- [x] I confirm consent, originality and privacy.` No extra text in this section."],
 ["Project name","Use the actual project name, not a slogan."],
 ["One-line description","Write 15–240 characters, start uppercase and finish with a period. Example: Interactive simulator for comparing CPU scheduling algorithms."]
];
const FIXES={
 CAT001:"Copy the matching Contents entry and heading anchor from the current README.",
 CAT002:"Use one line: `- [Project Name](https://github.com/example/project) - Objective description.`",
 CAT003:"Use the repository root; remove /blob, /tree, query, fragment and demo links.",
 CAT004:"Find the existing entry; open a correction PR instead of adding another.",
 CAT005:"Shorten to 15–240 characters, start uppercase and end with a period.",
 CAT006:"Restore all existing category headings in order; request new ones separately.",
 CAT007:"Restore Contents to match all configured categories, in order.",
 CAT008:"Remove hidden HTML containers or code fences; place the entry in visible Markdown.",
 CAT009:"Remove secondary URLs, images and markup from the project name/description.",
 CAT010:"Use a visible actual project name.",
 CAT011:"Restore one Contents heading, ordered categories and closing sections.",
 INT002:FIELDS[0][1],INT003:FIELDS[1][1],INT004:FIELDS[8][1],INT005:FIELDS[9][1],INT006:FIELDS[7][1],INT007:FIELDS[6][1],
 INT008:"Keep one heading per field; combine your answers under it.",
 INT009:"Close the unmatched HTML comment or Markdown fence.",
 PR001:"Open one PR per project. Keep only one new README entry.",
 PR002:"Restore existing entries; make corrections in a separate maintenance PR.",
 PR003:"Revert other file changes; leave README.md as the only changed file.",
 PR004:"Edit the PR title to Add followed by the exact name inside the README link.",
 PR005:"Copy the README entry's repository root into Project repository.",
 PR006:"Copy the README section heading into Category.",
 PR007:"Move the new entry to the bottom of its category.",
 PR008:"Undo unrelated README edits and retain only your new project entry.",
 PR009:"Open the failed catalog-validation job and expand the first failed step. If the branch conflicts, resolve it and push again.",
 PR010:"Use Update branch if available, or merge the latest main into your PR branch. Keep existing catalog entries and append only your own entry; resolve conflicts and push.",
 TRUST001:"Restore the trusted category registry; use a separate maintenance PR for category changes.",
 QUALITY001:"Replace template placeholders with facts about your implementation.",
 QUALITY002:"Replace promotional wording with features, measured results or limitations.",
 QUALITY003:FIELDS[5][1],
 QUALITY004:"Ask the creator to confirm consent, originality and actual AI assistance.",
 EX001:"Explain why the archived project is still reproducible and useful.",
 EX002:"Show a working reproduction or explain why the completed project remains usable.",
 EX003:"Add setup instructions to a README or link equivalent public documentation.",
 EX004:"Document purpose, setup and usage or link equivalent public documentation.",
 EX005:"Explain the exact exception, evidence and limitations; await maintainer review.",
 EX006:"Provide public source and reproduction evidence for manual review."
};
function safeName(value){
 // Never emit mentions, Markdown, URLs or arbitrary control characters in bot text.
 return typeof value==="string"&&/^[A-Za-z0-9][A-Za-z0-9 ._'()+&-]{0,79}$/.test(value)?value:null;
}
function safeLine(value){return Number.isSafeInteger(value)&&value>0?value:null;}
function guidance(message,entry){
 const code=/^([A-Z]+\d+):/.exec(message)?.[1];
 let fix=FIXES[code];
 if(code==="INT001"){
   const field=FIELDS.find(([name])=>message.includes("Complete the "+name+" field."));
   fix=field?.[1]||"Fill the named field under its existing heading.";
 }
 // Use a literal Add prefix and no untrusted Markdown.
 if(code==="PR004"&&safeName(entry?.name))fix="Set the PR title exactly to: `Add "+safeName(entry.name)+"`.";
 if(code==="PR006"&&safeName(entry?.category))fix="Set Category to exactly: `"+safeName(entry.category)+"`.";
 if(!fix){
   if(message.includes("not publicly accessible")||message.includes("repository is private"))fix="Check the repository URL and public access in a logged-out browser; do not share credentials.";
   else if(message.includes("repository appears empty"))fix="Push the actual source or design files and include reproduction steps.";
   else if(message.includes("repository is disabled"))fix="Use an accessible repository containing the actual project.";
   else if(message.includes("fork"))fix="Link a meaningful diff and explain your original contribution.";
   else if(message.includes("license"))fix="Check the license; do not imply reuse permission without one.";
   else fix="Check the contribution guide and provide the requested public evidence; ask a maintainer if unsure.";
 }
 return fix;
}
function feedback(errors,exceptions,warnings,kind,fields,entry,exactStatus){
 const lines=[];
 for(const [label,messages] of [["Required fixes",errors],["Exception review",exceptions],["Review notes",warnings]]){
   if(!messages.length)continue;
   lines.push("","#### "+label);
   for(const message of [...new Set(messages)]){
     lines.push("- "+(label==="Exception review"?"Exception: ":label==="Review notes"?"Review note: ":"")+message);
     lines.push("  - **How to fix:** "+guidance(message,entry));
   }
 }
 if(exactStatus==="unavailable")lines.push("","The current merge candidate could not be verified from the GitHub API. Resolve conflicts or retry CI; the bot has not inferred missing errors.");
 if(errors.length){
   lines.push("","#### How to answer the submission questions");
   for(const [name,tip] of FIELDS){
     if(kind==="pr"&&["Project name","One-line description"].includes(name))continue;
     const missing=errors.some(e=>e.startsWith("INT001: Complete the "+name+" field.")||({Confirmation:"INT006","AI assistance":"INT007","Project repository":"INT002",Category:"INT003","Project name":"INT004","One-line description":"INT005"}[name]&&e.startsWith(({Confirmation:"INT006","AI assistance":"INT007","Project repository":"INT002",Category:"INT003","Project name":"INT004","One-line description":"INT005"}[name])+":")));
     lines.push("- **"+name+"**"+(missing?" (needs correction)":"")+": "+tip);
   }
   lines.push("- **Exception context (optional):** Leave blank unless a specific documented exception is needed.");
   lines.push("","Edit your PR description using the pencil icon, and edit README.md on your own PR branch for entry errors. If you cannot edit a maintainer-created PR, comment with your actual answers; a maintainer can update it for you. Do not copy fictional examples as evidence.");
 }
 return lines;
}
// The write-capable workflow reads only GitHub API data and executes trusted main code.
// Never checkout a PR, download artifacts, trust candidate scripts or interpolate shell input.
async function currentDiagnostics(github,scope,pr,categories){
 const unavailable={status:"unavailable",errors:[]};
 const validSha=x=>typeof x==="string"&&/^[a-f0-9]{40}$/i.test(x);
 if(!validSha(pr?.base?.sha)||!validSha(pr?.head?.sha)||!validSha(pr?.merge_commit_sha)||!github.rest.git?.getCommit||!github.rest.repos?.getContent||!github.rest.pulls?.listFiles)return unavailable;
 try{
   const {data:commit}=await github.rest.git.getCommit({...scope,commit_sha:pr.merge_commit_sha});
   if(commit.parents?.length!==2||commit.parents[0].sha!==pr.base.sha||commit.parents[1].sha!==pr.head.sha)return unavailable;
   async function read(ref){
     const {data}=await github.rest.repos.getContent({...scope,path:"README.md",ref});
     if(data?.encoding!=="base64"||typeof data.content!=="string"||data.content.length>2000000)throw Error("unavailable README");
     return Buffer.from(data.content,"base64").toString("utf8");
   }
   const [before,after,files]=await Promise.all([read(pr.base.sha),read(pr.merge_commit_sha),github.paginate(github.rest.pulls.listFiles,{...scope,pull_number:pr.number,per_page:100})]);
   if(files.length>=3000||files.some(f=>typeof f.filename!=="string"))return unavailable;
   const result=submission(before,after,{title:pr.title,body:pr.body,changedPaths:files.map(f=>f.filename)},categories);
   const entry=result.added.length===1?result.added[0]:null;
   // catalog-rules messages are fixed trusted strings; no user-controlled file paths printed.
   const errors=result.errors.map(e=>({message:e.code+": "+e.message,line:safeLine(e.line),code:e.code}));
   return {status:"verified",errors,entry};
 }catch{return unavailable;}
}
module.exports={feedback,guidance,currentDiagnostics};
