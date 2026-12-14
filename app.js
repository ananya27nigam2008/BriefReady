const $=id=>document.getElementById(id);
const sample='We need a responsive website for our bakery. It should help customers view our menu and contact us. Our target audience is local families and young professionals. The budget is around ₹50,000 and we would like it completed by 30 March. We need the website to look modern and be easy to use. Please include a contact form. We will provide the photos and menu content.';
const fields=[
{name:'Platform',re:/\b(website|web app|mobile app|android app|ios app|desktop app)\b/i},
{name:'Deadline',re:/\b(by|before|until|deadline|due)\b.{0,35}\b(january|february|march|april|may|june|july|august|september|october|november|december|\d{1,2}[/-]\d{1,2}|\d{4})\b|\b\d{1,2}\s+(january|february|march|april|may|june|july|august|september|october|november|december)\b/i},
{name:'Budget',re:/(?:₹|rs\.?\s?|inr\s?)\s?\d[\d,]*(?:\.\d+)?|\b(budget|cost|price)\b.{0,25}\b\d[\d,]*/i},
{name:'Audience',re:/\b(target audience|for customers|for students|for employees|families|professionals|children|businesses|users)\b/i},
{name:'Deliverables',re:/\b(website|web app|mobile app|landing page|dashboard|report|presentation|logo|prototype|contact form)\b/i},
{name:'Features',re:/\b(search|login|sign up|payment|booking|contact form|menu|cart|notifications|analytics|upload|download)\b/i},
{name:'Responsibilities',re:/\b(we will provide|client will provide|you will provide|I will provide|provide the (photos|content|copy|images|data))\b/i}
];
const vagueTerms=['modern','user-friendly','easy to use','best','fast','secure','attractive','high quality','as soon as possible','etc.','and so on','simple'];
let currentBrief='', lastAnalysis=null;
function escapeHtml(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function ruleAnalysis(input){
 const found=fields.map(f=>{const m=input.match(f.re);return {name:f.name,status:m?'Confirmed':'Missing',evidence:m?m[0]:'Not explicitly stated in the request.'};});
 const vague=vagueTerms.filter(t=>input.toLowerCase().includes(t));
 const lower=input.toLowerCase(), conflicts=[];
 if(/\b(no login|without login|do not require login)\b/.test(lower)&&/\b(login required|must log in|user authentication)\b/.test(lower)) conflicts.push({issue:'The request appears to both exclude and require login.',risk:'high'});
 if(/\b(unlimited|all features|everything)\b/.test(lower)&&/\b(\d+\s*(day|week)|tomorrow|today)\b/.test(lower)) conflicts.push({issue:'A very broad scope may conflict with the short stated timeline.',risk:'medium'});
 const questions=found.filter(x=>x.status==='Missing').map(x=>'Can you confirm the '+x.name.toLowerCase()+'?').concat(vague.map(v=>'What does “'+v+'” mean in measurable terms?'));
 if(!questions.length) questions.push('Can you confirm that these requirements are complete and approved?');
 return {found,vague,conflicts,questions,missing:found.filter(x=>x.status==='Missing').map(x=>x.name),brief:makeBrief(input,found,vague,conflicts)};
}
function makeBrief(input,found,vague,conflicts){
 return 'PROJECT BRIEF\n\nOriginal request:\n'+input+'\n\nDETECTED DETAILS (not client-approved)\n'+found.filter(x=>x.status==='Confirmed').map(x=>'- '+x.name+': “'+x.evidence+'”').join('\n')+'\n\nMISSING DETAILS\n'+(found.filter(x=>x.status==='Missing').map(x=>'- '+x.name+': not specified').join('\n')||'- None detected by the rule-based checks')+'\n\nVAGUE WORDING\n'+(vague.join(', ')||'None detected by the prototype dictionary')+'\n\nPOTENTIAL SCOPE CONFLICTS\n'+(conflicts.map(x=>'- '+x.issue).join('\n')||'None detected by the basic checks')+'\n\nNOTE: Automated analysis can miss context. Review every item with the client; detected wording is not proof of approval.';
}
function render(data,input,ai=false){
 const found=data.requirements?data.requirements.map(x=>({name:x.category,status:x.status==='stated'?'Confirmed':'Unclear',evidence:x.evidence||x.value})):data.found;
 const vague=data.vague||[], missing=data.missing||found.filter(x=>x.status==='Missing').map(x=>x.name), conflicts=data.conflicts||[];
 const unclear=found.filter(x=>x.status==='Unclear').length+vague.length;
 $('confirmedCount').textContent=found.filter(x=>x.status==='Confirmed').length;
 $('unclearCount').textContent=unclear;
 $('missingCount').textContent=missing.length;
 $('status').textContent=ai?'AI analysis complete':'Rule-based analysis complete';
 const cards=found.map(x=>'<article class="finding"><div class="finding-top"><span>'+escapeHtml(x.name)+'</span><span class="pill '+(x.status==='Missing'?'missing':x.status==='Unclear'?'unclear':'')+'">'+escapeHtml(x.status)+'</span></div><p>'+escapeHtml(x.evidence)+'</p></article>');
 if(data.requirements&&missing.length)cards.push(...missing.map(x=>'<article class="finding"><div class="finding-top"><span>'+escapeHtml(x)+'</span><span class="pill missing">Missing</span></div><p>This information was not found in the request and needs client confirmation.</p></article>'));
 if(vague.length)cards.push('<article class="finding"><div class="finding-top"><span>Vague wording</span><span class="pill unclear">Clarify</span></div><p>'+vague.map(escapeHtml).join(', ')+'</p></article>');
 if(conflicts.length)cards.push(...conflicts.map(x=>'<article class="finding"><div class="finding-top"><span>Potential conflict</span><span class="pill missing">'+escapeHtml(x.risk||'review')+'</span></div><p>'+escapeHtml(x.issue)+'</p><p>'+escapeHtml(x.evidence||'')+'</p><p>Next step: '+escapeHtml(x.suggestion||'Clarify with the client.')+'</p></article>'));
 if(data.dependencies?.length)cards.push('<article class="finding"><b>Dependencies to confirm</b><p>'+data.dependencies.map(escapeHtml).join(' · ')+'</p></article>');
 $('findings').className='findings';$('findings').innerHTML=cards.join('')||'<p>No findings returned. Review the brief manually.</p>';
 const risks=data.risks||[];
 if(risks.length)cards.push(...risks.map(x=>'<article class="finding"><div class="finding-top"><span>Scope risk</span><span class="pill '+(x.severity==='high'?'missing':'unclear')+'">'+escapeHtml(x.severity||'review')+'</span></div><p>'+escapeHtml(x.risk)+': '+escapeHtml(x.reason)+'</p></article>'));
 const questions=data.questions||[];
 $('questions').innerHTML=(questions.length?questions:['Can you confirm the requirements are complete?']).map(q=>'<li>'+escapeHtml(q)+'</li>').join('');
 currentBrief=data.brief||makeBrief(input,found,vague,conflicts);
 if(data.summary)currentBrief='SUMMARY\n'+data.summary+'\n\n'+currentBrief;
 $('briefOutput').value=currentBrief;
 lastAnalysis={input,brief:currentBrief,at:new Date().toISOString(),mode:ai?'AI':'Rule-based'};
 saveVersion(lastAnalysis);
}
async function analyse(){
 const input=$('requestInput').value.trim();
 if(!input){$('status').textContent='Add a request first';$('findings').className='findings empty';$('findings').textContent='Enter a request to start. Previous results are cleared.';$('confirmedCount').textContent=$('unclearCount').textContent=$('missingCount').textContent='0';$('briefOutput').value='';$('questions').innerHTML='<li>Questions will appear after analysis.</li>';return;}
 if(input.length>12000){$('status').textContent='Request is too long';return;}
 $('analyzeBtn').disabled=true;$('analyzeBtn').textContent='Analysing…';$('status').textContent='Checking request…';
 try{
  const response=await fetch('/api/analyze',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({request:input})});
  const body=await response.json();
  if(response.ok&&body.result){render(body.result,input,true);return;}
  if(response.status!==503)throw new Error(body.error||'AI analysis unavailable.');
  render(ruleAnalysis(input),input,false);
  $('status').textContent='Rule-based mode · AI key not configured';
 }catch(e){render(ruleAnalysis(input),input,false);$('status').textContent='Rule-based mode · AI service unavailable';}
 finally{$('analyzeBtn').disabled=false;$('analyzeBtn').innerHTML='Analyse request <span>→</span>';}
}
function saveVersion(v){try{const list=JSON.parse(localStorage.getItem('briefready_versions')||'[]');list.unshift(v);localStorage.setItem('briefready_versions',JSON.stringify(list.slice(0,10)));renderVersions();}catch{}}
function renderVersions(){const el=$('versions');if(!el)return;let list=[];try{list=JSON.parse(localStorage.getItem('briefready_versions')||'[]');}catch{}el.innerHTML=list.length?list.map((v,i)=>'<button class="version-item" data-version="'+i+'">'+new Date(v.at).toLocaleString()+' · '+escapeHtml(v.mode)+'</button>').join(''):'<p>No saved versions yet. Analysed briefs are saved in this browser.</p>';el.querySelectorAll('[data-version]').forEach(b=>b.addEventListener('click',()=>{const v=list[Number(b.dataset.version)];$('requestInput').value=v.input;$('briefOutput').value=v.brief;currentBrief=v.brief;$('status').textContent='Restored local version';}));}
function shareBrief(){const payload={request:$('requestInput').value,brief:$('briefOutput').value,approval:'Pending review'};if(!payload.brief.trim()){alert('Analyse a request before creating a share link.');return;}const encoded=btoa(unescape(encodeURIComponent(JSON.stringify(payload))));const url=location.origin+location.pathname+'#share='+encoded;navigator.clipboard.writeText(url).then(()=>$('shareBtn').textContent='Link copied').catch(()=>prompt('Copy this share link:',url));}
function loadShared(){if(!location.hash.startsWith('#share='))return;try{const p=JSON.parse(decodeURIComponent(escape(atob(location.hash.slice(7)))));$('requestInput').value=p.request||'';$('briefOutput').value=p.brief||'';$('requestInput').readOnly=true;$('briefOutput').readOnly=true;$('status').textContent='Shared read-only snapshot · '+(p.approval||'Pending review');currentBrief=p.brief||'';}catch{$('status').textContent='This share link is invalid or incomplete.';}}
$('sampleBtn').addEventListener('click',()=>$('requestInput').value=sample);
$('analyzeBtn').addEventListener('click',analyse);
$('copyBtn').addEventListener('click',async()=>{const t=$('briefOutput').value;if(!t)return;try{await navigator.clipboard.writeText(t);$('copyBtn').textContent='Copied!';}catch{$('copyBtn').textContent='Select text to copy';}});
$('downloadBtn').addEventListener('click',()=>{const t=$('briefOutput').value;if(!t)return;const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([t],{type:'text/plain'}));a.download='BriefReady-project-brief.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);});
$('shareBtn')?.addEventListener('click',shareBrief);
$('pdfBtn')?.addEventListener('click',()=>window.print());
function restoreApproval(){try{const a=JSON.parse(localStorage.getItem('briefready_approval')||'null');if(a)$('approvalState').textContent=a.status+' · '+new Date(a.at).toLocaleString()+(a.feedback?' · Feedback: '+a.feedback:'');}catch{}}
$('approveBtn')?.addEventListener('click',()=>{if(!$('briefOutput').value.trim()){alert('Create a brief first.');return;}const feedback=prompt('Optional client feedback before approval:','');if(feedback===null)return;const a={status:'Approved in this browser',at:new Date().toISOString(),feedback};try{localStorage.setItem('briefready_approval',JSON.stringify(a));}catch{}restoreApproval();});
$('requestInput').addEventListener('input',()=>{if($('requestInput').value.trim()==='')$('status').textContent='Waiting for input';});
renderVersions();restoreApproval();loadShared();
