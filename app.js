const $ = id => document.getElementById(id);
const sample = 'We need a responsive website for our bakery. It should help customers view our menu and contact us. Our target audience is local families and young professionals. The budget is around ₹50,000 and we would like it completed by 30 March. We need the website to look modern and be easy to use. Please include a contact form. We will provide the photos and menu content.';
const fields = [
  { name: 'Platform', re: /\b(website|web app|mobile app|android app|ios app|desktop app)\b/i },
  { name: 'Deadline', re: /\b(by|before|until|deadline|due)\b.{0,35}\b(january|february|march|april|may|june|july|august|september|october|november|december|\d{1,2}[/-]\d{1,2}|\d{4}|tomorrow|today|next week)\b|\b\d{1,2}\s+(january|february|march|april|may|june|july|august|september|october|november|december)\b/i },
  { name: 'Budget', re: /(?:₹|rs\.?\s?|inr\s?)\s?\d[\d,]*(?:\.\d+)?|\b(budget|cost|price)\b.{0,25}\b\d[\d,]*/i },
  { name: 'Audience', re: /\b(target audience|for customers|for students|for employees|families|professionals|children|businesses|users)\b/i },
  { name: 'Deliverables', re: /\b(website|web app|mobile app|landing page|dashboard|report|presentation|logo|prototype|contact form)\b/i },
  { name: 'Features', re: /\b(search|login|sign up|payment|booking|contact form|menu|cart|notifications|analytics|upload|download)\b/i },
  { name: 'Responsibilities', re: /\b(we will provide|client will provide|you will provide|I will provide|provide the (photos|content|copy|images|data))\b/i }
];
const vagueTerms = ['modern','user-friendly','easy to use','best','fast','secure','attractive','high quality','as soon as possible','etc.','and so on','simple'];
let currentBrief = '';
let lastAnalysis = null;
let sharedReadOnly = false;

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
}
function makeBrief(input, found, vague, conflicts, missing, dependencies, risks) {
  const stated = found.filter(item => item.status === 'Confirmed');
  const unclear = found.filter(item => item.status === 'Unclear');
  return [
    'PROJECT BRIEF',
    '',
    'ORIGINAL CLIENT REQUEST',
    input,
    '',
    'STATED REQUIREMENTS (evidence detected; not client-approved)',
    stated.length ? stated.map(item => '- ' + item.name + ': "' + item.evidence + '"').join('\n') : '- No explicit requirements detected.',
    '',
    'UNCLEAR / VAGUE WORDING',
    [...unclear.map(item => item.name + ': ' + item.evidence), ...vague].join('\n') || '- None detected by current checks.',
    '',
    'MISSING INFORMATION',
    missing.length ? missing.map(item => '- ' + item).join('\n') : '- No missing fields detected by current checks; review manually.',
    '',
    'POTENTIAL CONFLICTS',
    conflicts.length ? conflicts.map(item => '- ' + item.issue + (item.evidence ? ' Evidence: ' + item.evidence : '') + (item.suggestion ? ' Next step: ' + item.suggestion : '')).join('\n') : '- No conflicts detected by current checks.',
    '',
    'DEPENDENCIES',
    dependencies.length ? dependencies.map(item => '- ' + item).join('\n') : '- None detected.',
    '',
    'SCOPE RISKS',
    risks.length ? risks.map(item => '- ' + item.risk + ': ' + item.reason).join('\n') : '- No scope risks detected by current checks.',
    '',
    'IMPORTANT: Automated analysis can miss context. Validate every item with the client. Detection is not proof of truth or approval.'
  ].join('\n');
}
function ruleAnalysis(input) {
  const found = fields.map(field => {
    const match = input.match(field.re);
    return { name: field.name, status: match ? 'Confirmed' : 'Missing', evidence: match ? match[0] : 'Not explicitly stated in the request.' };
  });
  const lower = input.toLowerCase();
  const vague = vagueTerms.filter(term => lower.includes(term));
  const conflicts = [];
  const saysNoLogin = /\b(no login|without login|do not require login|must not have (a )?login|must not include (a )?login|login is not required)\b/i.test(input);
  const saysLogin = /\b(login required|must log in|must login|user authentication required|every user must log in)\b/i.test(input);
  if (saysNoLogin && saysLogin) conflicts.push({
    issue: 'The request both excludes a login system and requires users to log in.',
    risk: 'high',
    evidence: 'The request contains both a no-login instruction and a login requirement.',
    suggestion: 'Ask the client to choose whether authentication is required and define which pages need it.'
  });
  const broadScope = /\b(unlimited|all features|everything|all advanced features|full functionality)\b/i.test(input);
  const shortDeadline = /\b(tomorrow|today|within 24 hours|in one day|by tonight)\b/i.test(input);
  if (broadScope && shortDeadline) conflicts.push({
    issue: 'The broad or unlimited scope may be incompatible with the very short deadline.',
    risk: 'high',
    evidence: 'The request combines broad scope wording with a one-day deadline.',
    suggestion: 'Prioritise a minimum viable feature list and agree on phased delivery.'
  });
  const risks = [];
  if (broadScope) risks.push({ risk: 'Unbounded scope', reason: 'Words such as unlimited or all features are not measurable.', severity: 'high' });
  if (shortDeadline) risks.push({ risk: 'Compressed timeline', reason: 'A one-day deadline may not allow discovery, implementation and review.', severity: 'high' });
  const budgetMatch = input.match(/(?:₹|rs\.?\s?|inr\s?)\s?([\d,]+)/i);
  if (budgetMatch && broadScope) risks.push({ risk: 'Budget-scope mismatch to validate', reason: 'A numeric budget is paired with broad scope language; feasibility needs estimation.', severity: 'medium' });
  const missing = found.filter(item => item.status === 'Missing').map(item => item.name);
  const questions = missing.map(name => 'Can you confirm the ' + name.toLowerCase() + '?')
    .concat(vague.map(term => 'What does "' + term + '" mean in measurable terms?'))
    .concat(conflicts.map(item => item.suggestion));
  if (!questions.length) questions.push('Can you confirm that the requirements are complete and approved?');
  const dependencies = [];
  if (/\b(we will provide|client will provide|provide the (photos|content|copy|images|data))\b/i.test(input)) dependencies.push('Client-provided content/assets must be received before the related work can be completed.');
  return { found, vague, conflicts, questions, missing, dependencies, risks, brief: makeBrief(input, found, vague, conflicts, missing, dependencies, risks) };
}
function render(data, input, ai = false) {
  const found = Array.isArray(data.requirements)
    ? data.requirements.map(item => ({ name: item.category, status: item.status === 'stated' ? 'Confirmed' : 'Unclear', evidence: item.evidence || item.value }))
    : (data.found || []);
  const vague = Array.isArray(data.vague) ? data.vague : [];
  const missing = Array.isArray(data.missing) ? data.missing : found.filter(item => item.status === 'Missing').map(item => item.name);
  const conflicts = Array.isArray(data.conflicts) ? data.conflicts : [];
  const dependencies = Array.isArray(data.dependencies) ? data.dependencies : [];
  const risks = Array.isArray(data.risks) ? data.risks : [];
  const questions = Array.isArray(data.questions) ? data.questions : [];
  const cards = found.map(item => findingCard(item.name, item.status, item.evidence));
  if (data.requirements && missing.length) {
    missing.forEach(name => cards.push(findingCard(name, 'Missing', 'This information was not found and needs client confirmation.')));
  }
  if (vague.length) cards.push(findingCard('Vague wording', 'Unclear', vague.join(', ')));
  conflicts.forEach(item => cards.push(findingCard('Potential conflict', item.risk || 'Review', [item.issue, item.evidence, item.suggestion ? 'Next step: ' + item.suggestion : ''].filter(Boolean).join(' '))));
  dependencies.forEach(item => cards.push(findingCard('Dependency to confirm', 'Unclear', item)));
  risks.forEach(item => cards.push(findingCard('Scope risk · ' + (item.severity || 'review'), 'Unclear', (item.risk || 'Risk') + ': ' + (item.reason || 'Review feasibility.'))));
  $('confirmedCount').textContent = found.filter(item => item.status === 'Confirmed').length;
  $('unclearCount').textContent = found.filter(item => item.status === 'Unclear').length + vague.length + risks.length;
  $('missingCount').textContent = missing.length;
  $('status').textContent = ai ? 'AI analysis complete' : 'Rule-based analysis complete';
  $('findings').className = 'findings';
  $('findings').innerHTML = cards.join('') || '<p>No findings returned. Review the brief manually.</p>';
  $('questions').innerHTML = (questions.length ? questions : ['Can you confirm the requirements are complete?']).map(question => '<li>' + escapeHtml(question) + '</li>').join('');
  currentBrief = data.brief || makeBrief(input, found, vague, conflicts, missing, dependencies, risks);
  if (data.summary) currentBrief = 'SUMMARY\n' + data.summary + '\n\n' + currentBrief;
  $('briefOutput').value = currentBrief;
  lastAnalysis = { input, brief: currentBrief, at: new Date().toISOString(), mode: ai ? 'AI' : 'Rule-based' };
  saveVersion(lastAnalysis);
}
function findingCard(title, status, detail) {
  const klass = status === 'Missing' || status === 'high' ? 'missing' : status === 'Unclear' || status === 'medium' || status === 'low' ? 'unclear' : '';
  return '<article class="finding"><div class="finding-top"><span>' + escapeHtml(title) + '</span><span class="pill ' + klass + '">' + escapeHtml(status) + '</span></div><p>' + escapeHtml(detail) + '</p></article>';
}
function clearResults(message) {
  $('status').textContent = message;
  $('findings').className = 'findings empty';
  $('findings').textContent = message;
  $('confirmedCount').textContent = $('unclearCount').textContent = $('missingCount').textContent = '0';
  $('briefOutput').value = '';
  $('questions').innerHTML = '<li>Questions will appear after analysis.</li>';
  currentBrief = '';
  lastAnalysis = null;
}
async function analyse() {
  if (sharedReadOnly) return;
  const input = $('requestInput').value.trim();
  if (!input) { clearResults('Enter a project request. Previous results have been cleared.'); return; }
  if (input.length > 12000) { clearResults('The request must be 12,000 characters or fewer.'); return; }
  $('analyzeBtn').disabled = true;
  $('analyzeBtn').textContent = 'Analysing…';
  $('status').textContent = 'Checking request…';
  try {
    const response = await fetch('/api/analyze', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ request: input })
    });
    const body = await response.json().catch(() => ({}));
    if (response.ok && body.result) { render(body.result, input, true); return; }
    if (response.status === 503) {
      render(ruleAnalysis(input), input, false);
      $('status').textContent = 'Rule-based mode · AI key not configured';
      return;
    }
    if (response.status === 429) throw new Error('Too many requests. Please wait one minute and try again.');
    if (response.status === 413) throw new Error('Request is too large. Please shorten it.');
    throw new Error(body.error || 'AI analysis unavailable.');
  } catch (error) {
    render(ruleAnalysis(input), input, false);
    $('status').textContent = error.message && !/Failed to fetch/i.test(error.message)
      ? 'Rule-based fallback · ' + error.message
      : 'Rule-based fallback · AI service unavailable';
  } finally {
    $('analyzeBtn').disabled = sharedReadOnly;
    $('analyzeBtn').innerHTML = 'Analyse request <span>→</span>';
  }
}
function saveVersion(version) {
  try {
    const list = JSON.parse(localStorage.getItem('briefready_versions') || '[]');
    list.unshift(version);
    localStorage.setItem('briefready_versions', JSON.stringify(list.slice(0, 10)));
    renderVersions();
  } catch { /* Storage may be unavailable or full. */ }
}
function renderVersions() {
  const element = $('versions');
  if (!element) return;
  let list = [];
  try { list = JSON.parse(localStorage.getItem('briefready_versions') || '[]'); } catch {}
  element.innerHTML = list.length
    ? list.map((version, index) => '<button class="version-item" data-version="' + index + '">' + escapeHtml(new Date(version.at).toLocaleString()) + ' · ' + escapeHtml(version.mode) + '</button>').join('')
    : '<p>No saved versions yet. Analysed briefs are saved in this browser.</p>';
  element.querySelectorAll('[data-version]').forEach(button => button.addEventListener('click', () => {
    const version = list[Number(button.dataset.version)];
    if (!version || sharedReadOnly) return;
    $('requestInput').value = version.input;
    $('briefOutput').value = version.brief;
    currentBrief = version.brief;
    $('status').textContent = 'Restored local version';
  }));
}
function shareBrief() {
  const payload = { request: $('requestInput').value, brief: $('briefOutput').value, approval: 'Pending review' };
  if (!payload.brief.trim()) { alert('Analyse a request before creating a share link.'); return; }
  const encoded = btoa(unescape(encodeURIComponent(JSON.stringify(payload))));
  const url = location.origin + location.pathname + '#share=' + encoded;
  if (url.length > 7000) { alert('This brief is too large to share as a link. Use Download .txt or Export PDF instead.'); return; }
  const button = $('shareBtn');
  navigator.clipboard.writeText(url).then(() => {
    button.textContent = 'Link copied';
    setTimeout(() => { button.textContent = 'Create share link'; }, 2500);
  }).catch(() => prompt('Copy this share link:', url));
}
function loadShared() {
  if (!location.hash.startsWith('#share=')) return;
  try {
    const payload = JSON.parse(decodeURIComponent(escape(atob(location.hash.slice(7)))));
    $('requestInput').value = payload.request || '';
    $('briefOutput').value = payload.brief || '';
    $('requestInput').readOnly = true;
    $('briefOutput').readOnly = true;
    $('analyzeBtn').disabled = true;
    $('shareBtn').disabled = true;
    $('approveBtn').disabled = true;
    $('status').textContent = 'Shared read-only snapshot · ' + (payload.approval || 'Pending review');
    $('findings').className = 'findings empty';
    $('findings').textContent = 'This is a read-only shared brief snapshot. It does not sync edits or approvals.';
    $('questions').innerHTML = '<li>Questions are included in the shared brief text, if available.</li>';
    sharedReadOnly = true;
    currentBrief = payload.brief || '';
  } catch {
    $('status').textContent = 'This share link is invalid or incomplete.';
    $('findings').className = 'findings empty';
    $('findings').textContent = 'The shared brief could not be opened. Ask the sender for a new link.';
  }
}
function restoreApproval() {
  try {
    const approval = JSON.parse(localStorage.getItem('briefready_approval') || 'null');
    if (approval) $('approvalState').textContent = approval.status + ' · ' + new Date(approval.at).toLocaleString() + (approval.feedback ? ' · Feedback: ' + approval.feedback : '');
  } catch {}
}

$('sampleBtn').addEventListener('click', () => { if (!sharedReadOnly) $('requestInput').value = sample; });
$('analyzeBtn').addEventListener('click', analyse);
$('copyBtn').addEventListener('click', async () => {
  const text = $('briefOutput').value;
  if (!text) return;
  try { await navigator.clipboard.writeText(text); $('copyBtn').textContent = 'Copied!'; }
  catch { $('briefOutput').select(); $('copyBtn').textContent = 'Text selected'; }
});
$('downloadBtn').addEventListener('click', () => {
  const text = $('briefOutput').value;
  if (!text) return;
  const link = document.createElement('a');
  const objectUrl = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
  link.href = objectUrl;
  link.download = 'BriefReady-project-brief.txt';
  link.click();
  setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
});
$('shareBtn')?.addEventListener('click', shareBrief);
$('pdfBtn')?.addEventListener('click', () => window.print());
$('approveBtn')?.addEventListener('click', () => {
  if (sharedReadOnly) return;
  if (!$('briefOutput').value.trim()) { alert('Create a brief first.'); return; }
  const feedback = prompt('Optional feedback to record locally in this browser:', '');
  if (feedback === null) return;
  try {
    localStorage.setItem('briefready_approval', JSON.stringify({
      status: 'Approval note recorded locally (not a verified client signature)',
      at: new Date().toISOString(), feedback
    }));
    restoreApproval();
  } catch {
    $('approvalState').textContent = 'Could not save the approval note in this browser.';
  }
});
$('requestInput').addEventListener('input', () => {
  if (!$('requestInput').value.trim()) $('status').textContent = 'Waiting for input';
});
renderVersions();
restoreApproval();
loadShared();
