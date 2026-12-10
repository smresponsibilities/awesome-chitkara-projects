"use strict";
const {catalog,repositoryURL,metadataAdvice}=require("./catalog-rules.cjs");
async function scan({readme,categories,getRepo,now=new Date(),limit=200}){
 const index=catalog(readme,categories);
 if(index.errors.length)throw Error("Catalog invalid; repair formatting before metadata review.");
 const rows=[];
 let requests=0,paused=false;
 for(const e of index.entries){
  const url=repositoryURL(e.url);
  const row={name:e.name,repository:e.url,category:e.category,findings:[]};
  if(url.host!=="github.com"){row.status="manual";row.findings.push("Non-GitHub source: manual check required.");}
  else if(paused||requests>=limit){row.status="unchecked";row.findings.push("API request budget exhausted or rate-limited; inspect manually.");}
  else{
   requests++;
   try{
    const m=await getRepo({owner:url.owner,repo:url.repo});
    if(m.private||["private","internal"].includes(m.visibility)){
      row.status="review";row.findings.push("Repository is not public.");rows.push(row);continue;
    }
    const advice=metadataAdvice(m,undefined,{now});
    row.findings.push(...advice.errors,...advice.exceptions,...advice.warnings);
    if(typeof m.full_name!=="string"||!m.full_name.includes("/"))row.findings.push("Canonical name could not be verified.");
    else if("github.com/"+m.full_name.toLowerCase()!==url.key)row.findings.push("Repository resolves to a different canonical name; verify the current URL.");
    if(!m.pushed_at||!Number.isFinite(Date.parse(m.pushed_at)))row.findings.push("Activity date unavailable.");
    row.status=row.findings.length?"review":"metadata-ok";
   }catch(e){
    if(e.status===404){row.status="review";row.findings.push("Repository unavailable (404); confirm before removing.");}
    else{row.status="unchecked";row.findings.push("API check failed; retry manually.");if([403,429].includes(e.status))paused=true;}
   }
  }
  rows.push(row);
 }
 const counts={total:rows.length,"metadata-ok":0,review:0,manual:0,unchecked:0};
 for(const row of rows)counts[row.status]++;
 return {generatedAt:new Date(now).toISOString(),counts,requests,rows,scope:"Metadata only; no README content, runtime, affiliation, license compliance or safety verification. No automatic removal."};
}
module.exports={scan};
