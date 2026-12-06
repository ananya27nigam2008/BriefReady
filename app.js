const $ = id => document.getElementById(id);
const sample = 'We need a responsive website for our bakery. It should help customers view our menu and contact us. Our target audience is local families and young professionals. The budget is around ₹50,000 and we would like it completed by 30 March. We need the website to look modern and be easy to use. Please include a contact form. We will provide the photos and menu content.';
const fields = [
  {name:'Platform',re:/\b(website|web app|mobile app|android app|ios app|desktop app)\b/i},
  {name:'Deadline',re:/\b(by|before|until|deadline|due)\b.{0,35}\b(january|february|march|april|may|june|july|august|september|october|november|december|\d{1,2}[/-]\d{1,2}|\d{4})\b|\b\d{1,2}\s+(january|february|march|april|may|june|july|august|september|october|november|december)\b/i},
  {name:'Budget',re:/(?:₹|rs\.?\s?|inr\s?)\s?\d[\d,]*(?:\.\d+)?|\b(budget|cost|price)\b.{0,25}\b\d[\d,]*/i},
  {name:'Audience',re:/\b(target audience|for customers|for students|for employees|families|professionals|children|businesses|users)\b/i},
  {name:'Deliverable',re:/\b(website|web app|mobile app|landing page|dashboard|report|presentation|logo|prototype|contact form)\b/i},
  {name:'Features',re:/\b(search|login|sign up|payment|booking|contact form|menu|cart|notifications|analytics|upload|download)\b/i},
  {name:'Responsibilities',re:/\b(we will provide|client will provide|you will provide|I will provide|provide the (photos|content|copy|images|data))\b/i}
];
const vagueTerms=['modern','user-friendly','easy to use','best','fast','secure','attractive','high quality','as soon as possible','etc.','and so on','simple'];
let currentBrief='';
function analyse(){const input=$('requestInput').value.trim();if(!input){$('status').textContent='Add a request first';return;}const found=[];let confirmed=0,unclear=0,missing=0;
 for(const f of fields){const m=input.match(f.re);let evidence=m?.[0];if(f.name==='Audience'){const audienceMatch=input.match(/(?:target audience|intended audience|audience)\s+(?:is|are|:)\s*([^.!?\n]+)/i);if(audienceMatch)evidence=audienceMatch[1].trim();}if(evidence){confirmed++;found.push({name:f.name,status:'Confirmed',evidence});}else{missing++;found.push({name:f.name,status:'Missing',evidence:'Not explicitly stated in the request.'});}}
 const vague=vagueTerms.filter(t=>input.toLowerCase().includes(t));unclear=vague.length;
 $('confirmedCount').textContent=confirmed;$('unclearCount').textContent=unclear;$('missingCount').textContent=missing;$('status').textContent='Analysis complete';
 $('findings').className='findings';$('findings').innerHTML=found.map(x=>`<article class="finding"><div class="finding-top"><span>${x.name}</span><span class="pill ${x.status.toLowerCase()}">${x.status}</span></div><p>${escapeHtml(x.evidence)}</p></article>`).join('')+(vague.length?`<article class="finding"><div class="finding-top"><span>Vague wording</span><span class="pill unclear">Needs clarification</span></div><p>${vague.map(escapeHtml).join(', ')}</p></article>`:'');
 const questions=[];for(const x of found.filter(x=>x.status==='Missing'))questions.push(`Can you confirm the ${x.name.toLowerCase()}?`);vague.forEach(v=>questions.push(`What does “${v}” mean in measurable or specific terms?`));if(!questions.length)questions.push('Can you confirm that the listed requirements are complete and approved?');
 $('questions').innerHTML=questions.map(q=>`<li>${escapeHtml(q)}</li>`).join('');
 currentBrief=`PROJECT BRIEF\n\nOriginal request:\n${input}\n\nCONFIRMED DETAILS\n${found.filter(x=>x.status==='Confirmed').map(x=>`- ${x.name}: evidence “${x.evidence}”`).join('\n')||'- None identified'}\n\nMISSING DETAILS\n${found.filter(x=>x.status==='Missing').map(x=>`- ${x.name}: not specified`).join('\n')||'- None identified'}\n\nVAGUE WORDING TO CLARIFY\n${vague.map(x=>`- ${x}`).join('\n')||'- None detected by the prototype dictionary'}\n\nIMPORTANT: This prototype uses rule-based pattern matching. A detected phrase is evidence of wording, not proof that the requirement is complete or approved.`;
 $('briefOutput').value=currentBrief;
}
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
$('sampleBtn').addEventListener('click',()=>$('requestInput').value=sample);
$('analyzeBtn').addEventListener('click',analyse);
$('copyBtn').addEventListener('click',async()=>{const t=$('briefOutput').value;if(!t)return;try{await navigator.clipboard.writeText(t);$('copyBtn').textContent='Copied!';}catch{$('copyBtn').textContent='Select text to copy';}});
$('downloadBtn').addEventListener('click',()=>{const t=$('briefOutput').value;if(!t)return;const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([t],{type:'text/plain'}));a.download='BriefReady-project-brief.txt';a.click();URL.revokeObjectURL(a.href);});