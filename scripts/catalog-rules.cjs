"use strict";

function repositoryURL(value) {
  const m=/^https:\/\/(github\.com|gitlab\.com|codeberg\.org|bitbucket\.org)\/([A-Za-z0-9_.-]+(?:\/[A-Za-z0-9_.-]+)+)\/?$/i.exec(value.trim());
  if (!m) return null;
  const host=m[1].toLowerCase(), parts=m[2].split("/");
  if (parts.some(x=>[".","..","-"].includes(x)) || (host!=="gitlab.com"&&parts.length!==2)) return null;
  if (host==="gitlab.com"&&parts.some(x=>["blob","tree","issues","merge_requests","releases"].includes(x.toLowerCase()))) return null;
  parts[parts.length-1]=parts[parts.length-1].replace(/\.git$/i,"");
  if (!parts[parts.length-1]||[".","..","-"].includes(parts[parts.length-1])) return null;
  return {host,owner:parts[0],repo:parts[parts.length-1],key:host+"/"+parts.join("/").toLowerCase()};
}

function anchor(s){return s.toLowerCase().replace(/[^a-z0-9 -]/g,"").replace(/ /g,"-")}

function descriptionOK(s){return /^[A-Z]/.test(s)&&s.endsWith(".")&&s.length>=15&&s.length<=240}

function catalog(text,categories){
  const errors=[],entries=[],seen=new Set(),headings=[],toc=[];
  let section="",inFence=false,comment=false;
  const allHeadings=[];
  for(const [i,line] of text.split(/\r?\n/).entries()){
    if(/^\s*<!-- (?:Awaiting community submissions\. Add an eligible project here\.|Placeholder) -->\s*$/.test(line)&&!comment&&!inFence&&categories.includes(section))continue;
    if(comment||/<!--|-->/.test(line)){
      errors.push({code:"CAT008",line:i+1,message:"Do not hide catalog content or headings inside HTML comments."});
      if(comment){if(line.includes("-->"))comment=false;}
      else if(line.includes("<!--")&&!line.slice(line.indexOf("<!--")+4).includes("-->"))comment=true;
      continue;
    }
    if(/^ {0,3}<\/?(?:details|div|table|pre|section|article|blockquote|script|style|template)(?:\s|>)/i.test(line))errors.push({code:"CAT008",line:i+1,message:"Keep catalog headings and entries outside HTML containers."});
    if(/^\s*(?:```|~~~)/.test(line)){
      if(categories.includes(section)||section==="Contents")errors.push({code:"CAT008",line:i+1,message:"Do not hide entries or contents inside a code fence; use visible Markdown list entries."});
      inFence=!inFence;continue
    }
    if(inFence)continue;
    const h=/^## (.+)$/.exec(line);
    if(h){section=h[1];allHeadings.push(section);if(!["Contents","Related Lists","Contributing","Footnotes"].includes(section))headings.push(section);continue}
    if(section==="Contents"&&line.trim()){
      const m=/^- \[([^\]]+)\]\(#([^)]+)\)$/.exec(line);
      if(!m||m[2]!==anchor(m[1]))errors.push({code:"CAT001",line:i+1,message:"Fix the Contents link: use the exact category name and its GitHub heading anchor."});
      else toc.push(m[1]);
    }
    if(!categories.includes(section)||!line.trim())continue;
    if(/^\s*<!-- (?:Awaiting community submissions\. Add an eligible project here\.|Placeholder) -->\s*$/.test(line))continue;
    if(/<!--|-->/.test(line)){errors.push({code:"CAT008",line:i+1,message:"Keep project entries visible; do not hide content in HTML comments."});continue}
    const m=/^- \[([^\[\]]+)\]\(([^()\s]+)\) - (.+)$/.exec(line);
    if(!m){errors.push({code:"CAT002",line:i+1,message:"Use exactly: - [Project Name](https://github.com/owner/repo) - Objective description."});continue}
    const url=repositoryURL(m[2]);
    if(!url){errors.push({code:"CAT003",line:i+1,message:"Use a direct HTTPS repository homepage on GitHub, GitLab, Codeberg or Bitbucket; remove file paths, queries and fragments. For another host, use the suggestion form."});continue}
    if(seen.has(url.key))errors.push({code:"CAT004",line:i+1,message:"This repository is already listed. Update or move its existing entry instead of adding a duplicate."});
    seen.add(url.key);
    if(!m[1].replace(/[\p{Cf}\p{Cc}\s]/gu,"").trim())errors.push({code:"CAT010",line:i+1,message:"Give the project a visible name."});
    if(/[<>]|\[[^\]]*\]\(|!\[|https?:\/\//i.test(m[1]+" "+m[3]))errors.push({code:"CAT009",line:i+1,message:"Use plain project names and descriptions; keep the repository link as the only link in the entry."});
    if(!descriptionOK(m[3]))errors.push({code:"CAT005",line:i+1,message:"Write an objective 15–240 character description beginning with an uppercase letter and ending with a period."});
    entries.push({name:m[1],url:m[2],key:url.key,category:section,line:i+1,raw:line});
  }
  const expected=["Contents",...categories,...["Related Lists","Contributing","Footnotes"].filter(x=>allHeadings.includes(x))];
  if(JSON.stringify(allHeadings)!==JSON.stringify(expected))errors.push({code:"CAT011",line:1,message:"Keep Contents first, followed by categories and optional closing sections, each exactly once."});
  if(comment||inFence)errors.push({code:"CAT008",line:1,message:"Close unclosed HTML comments or code blocks."});
  if(JSON.stringify(headings)!==JSON.stringify(categories))errors.push({code:"CAT006",line:1,message:"Keep all configured category headings in order. Request a new category through the category form."});
  if(JSON.stringify(toc)!==JSON.stringify(categories))errors.push({code:"CAT007",line:1,message:"Keep Contents in sync with the configured categories; do not include Related Lists, Contributing or Footnotes."});
  return {errors,entries};
}

function fields(body){
  const result=Object.create(null),duplicates=new Set();
  const stripped=(body||"").replace(/<!--[\s\S]*?-->/g,"");
  const unclosedComment=stripped.includes("<!--");
  let current="",fence=null;
  for(const line of stripped.split(/\r?\n/)){
    const boundary=/^\s{0,3}(`{3,}|~{3,})(.*)$/.exec(line);
    if(boundary){
      const char=boundary[1][0],length=boundary[1].length;
      if(!fence){fence={char,length};continue}
      if(char===fence.char&&length>=fence.length&&!boundary[2].trim()){fence=null;continue}
    }
    if(fence){if(["Setup or demo evidence","Original contribution and verification","Why it is useful"].includes(current))result[current]+=(result[current]?"\n":"")+line;continue}
    const h=/^### (.+?)\s*$/.exec(line);
    if(h){current=h[1];if(Object.hasOwn(result,current)){duplicates.add(current);result[current]+="\n"}else result[current]="";continue}
    if(current)result[current]+=(result[current]?"\n":"")+line;
  }
  return {values:Object.fromEntries(Object.entries(result).map(([k,v])=>[k,k==="Confirmation"?v.replace(/^(?:[ \t]*\r?\n)+/,"").trimEnd():v.trim()])),duplicates,unclosedComment,unclosedFence:!!fence};
}

function filled(s){
  if(!s)return false;
  const value=s.trim().replace(/^[*_`]+|[*_`]+$/g,"").replace(/\p{Cf}/gu,"").trim();
  return value.length>=3&&!/^(?:no response|n\/a|none|tbd|todo|not applicable|coming soon|\.\s*\.|\.*|<[^>]+>)$/i.test(value);
}

function intake(body,categories,kind){
  const parsed=fields(body),f=parsed.values,errors=[];
  const error=(code,message)=>errors.push({code,line:1,message});
  for(const [name,tip] of [
    ["Project repository","Paste the direct public repository homepage."],
    ["Category","Choose one of the existing category names exactly."],
    ["Chitkara affiliation","State student, alumni or faculty affiliation and a public source or creator attestation; no IDs."],
    ["Setup or demo evidence","Point to setup instructions, a release, demo or reproducible build."],
    ["Why it is useful","Explain what another student can learn or use."],
    ["Original contribution and verification","Name a feature you built or evidence you checked, and how you verified it."],
    ["AI assistance","Choose an honest disclosure; AI assistance is allowed if reviewed and tested."]]){
    if(!filled(f[name]))error("INT001","Complete the "+name+" field. "+tip);
  }
  if(filled(f["AI assistance"])&&!["No AI assistance","AI assisted; reviewed and tested","Unknown (third-party recommendation)"].includes(f["AI assistance"]))error("INT007","Select one of the three AI assistance options in the submission template.");
  const url=repositoryURL(f["Project repository"]||"");
  if(filled(f["Project repository"])&&!url)error("INT002","Provide only a direct supported HTTPS repository URL (no README, blob, query or fragment). Ask via the help form for other hosts.");
  if(filled(f.Category)&&!categories.includes(f.Category))error("INT003","Choose a category exactly as written in Contents; use the category request form for new categories.");
  if(kind==="suggestion"){
    if(!filled(f["Project name"]))error("INT004","Enter the project name.");
    if(!descriptionOK(f["One-line description"]||""))error("INT005","Provide an objective description of 15–240 characters, starting uppercase and ending with a period.");
  }
  for(const name of ["Project repository","Category","Chitkara affiliation","Setup or demo evidence","Why it is useful","Original contribution and verification","AI assistance","Project name","One-line description","Exception context","Confirmation"])if(parsed.duplicates.has(name))error("INT008","Keep exactly one "+name+" section; combine your answers into it.");
  if(parsed.unclosedComment||parsed.unclosedFence)error("INT009","Close any unfinished HTML comment or code block before submitting.");
  if(!/^ {0,3}-[ \t]+\[[xX]\][ \t]+I confirm consent, originality and privacy\.[ \t]*$/.test(f.Confirmation||""))error("INT006","Tick the confirmation checkbox to confirm consent, originality and privacy.");
  return {errors,url,category:categories.includes(f.Category)?f.Category:null,fields:f};
}

function submission(base,current,meta,categories){
  const result=catalog(current,categories),old=catalog(base,categories);
  const before=new Map(old.entries.map(x=>[x.key,x])),after=new Map(result.entries.map(x=>[x.key,x]));
  const added=result.entries.filter(x=>!before.has(x.key)),removed=old.entries.filter(x=>!after.has(x.key));
  const addTitle=/^Add\s+/i.test(meta.title||"");
  const errors=result.errors.slice(),error=(code,message,line=1)=>errors.push({code,line,message});
  if(added.length||addTitle){
    if(added.length!==1)error("PR001","Add exactly one new project per PR. Split multiple projects into separate PRs; do not open an empty Add PR.");
    if(removed.length||old.entries.some(x=>after.has(x.key)&&after.get(x.key).raw!==x.raw))error("PR002","Do not remove or edit existing entries in a project-addition PR. Open a separate maintenance PR.");
    if((meta.changedPaths||[]).some(x=>x!=="README.md"))error("PR003","For a project addition change only README.md. Request infrastructure or category changes separately.");
    const form=intake(meta.body,categories,"pr");errors.push(...form.errors);
    if(added.length===1){
      const e=added[0];
      if((meta.title||"").trim()!=="Add "+e.name)error("PR004","Set the PR title to Add followed by the exact project name from your README entry.",e.line);
      if(form.url&&form.url.key!==e.key)error("PR005","Make Project repository in the PR body match the README entry.",e.line);
      if(form.category&&form.category!==e.category)error("PR006","Make Category in the PR body match the README section.",e.line);
      const normalize=s=>s.split(/\r?\n/).filter(line=>line.trim()&&!/^\s*<!-- Awaiting community submissions\. Add an eligible project here\. -->\s*$/.test(line)).join("\n");
      const withoutEntry=current.split(/\r?\n/).filter((line,i)=>i!==e.line-1).join("\n");
      if(normalize(base)!==normalize(withoutEntry))error("PR008","Keep other README text unchanged. Add only your project line; propose unrelated changes separately.",e.line);
      const same=result.entries.filter(x=>x.category===e.category);
      if(same[same.length-1]!==e)error("PR007","Append the new entry at the bottom of its category.",e.line);
    }
  }
  return {errors,added,entries:result.entries};
}

// These are evidence checks, not AI authorship detectors.
function qualityAdvice(f){
  const warnings=[];
  const combined=[f["Why it is useful"],f["Original contribution and verification"],f["Setup or demo evidence"],f["One-line description"]].filter(Boolean).join("\n");
  if(/\b(?:lorem ipsum|as an ai language model|insert (?:project|description|link) here)\b/i.test(combined))warnings.push("QUALITY001: Remove template filler; describe the actual work.");
  if(/\b(?:revolutionary|game[- ]changing|world[- ]class|industry[- ]leading|100% (?:secure|accurate)|production[- ]ready)\b/i.test(combined))warnings.push("QUALITY002: Replace promotional or absolute claims with specific functionality or evidence.");
  const evidence=(f["Original contribution and verification"]||"").trim();
  if(evidence&&(evidence.length<20||/^(?:i (?:made|built|tested) (?:it|everything|this project)|works (?:great|perfectly)|all tested|fully functional|original project|verified)$/i.test(evidence.replace(/[.!]$/,""))))warnings.push("QUALITY003: Name a specific feature, source file, test or reproduction step you checked.");
  if(f["AI assistance"]==="Unknown (third-party recommendation)")warnings.push("QUALITY004: Obtain creator confirmation of the work and its provenance.");
  return warnings;
}

function metadataAdvice(data,readmeStatus,options={}){
  const errors=[],warnings=[],exceptions=[];
  const now=options.now?new Date(options.now):new Date();
  if(data.private||data.visibility==="private"||data.visibility==="internal")errors.push("The repository is private. Make the source public or use a public repository.");
  if(data.disabled)errors.push("The repository is disabled. Submit an accessible repository.");
  if(data.size===0)errors.push("The repository appears empty. Push the actual project source or design files first.");
  if(data.archived)exceptions.push("EX001: The repository is archived. Explain why it remains useful, reproducible and safe.");
  if(!data.archived&&data.pushed_at&&Number.isFinite(Date.parse(data.pushed_at))&&now-Date.parse(data.pushed_at)>365*86400000)exceptions.push("EX002: No push in the past 365 days. Show the project still works, or update it.");
  if(readmeStatus===404)exceptions.push("EX003: No README was found. Add a README or link equivalent public setup and reproduction documentation.");
  if(readmeStatus===200&&typeof options.readmeText==="string"&&options.readmeText.trim().length<80)exceptions.push("EX004: The README is very short. Explain purpose, setup and usage, or link equivalent public documentation.");
  if(data.fork)warnings.push("This is a fork. Explain the original contribution and provide a meaningful diff.");
  if(!data.license||data.license.spdx_id==="NOASSERTION")warnings.push("No recognized license was found. An explicit license is encouraged; public source does not automatically permit reuse.");
  return {errors,warnings,exceptions};
}

module.exports = {repositoryURL, catalog, intake, submission, metadataAdvice, qualityAdvice};
