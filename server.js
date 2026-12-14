const express = require('express');
const path = require('path');
const app = express();
const PORT = Number(process.env.PORT) || 3000;
const MODEL = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';

app.disable('x-powered-by');
app.use(express.json({ limit: '32kb' }));
app.get('/styles.css', (_req, res) => res.sendFile(path.join(__dirname, 'styles.css')));
app.get('/app.js', (_req, res) => res.type('application/javascript').sendFile(path.join(__dirname, 'app.js')));

const rateCounts = new Map();
function rateLimit(req, res, next) {
  const key = req.ip || 'unknown';
  const now = Date.now();
  let record = rateCounts.get(key);
  if (!record || now - record.start > 60_000) record = { start: now, count: 0 };
  record.count += 1;
  rateCounts.set(key, record);
  if (record.count > 20) return res.status(429).json({ error: 'Too many requests. Please wait one minute and try again.' });
  next();
}

app.get('/api/health', (_req, res) => res.json({
  ok: true,
  aiConfigured: Boolean(process.env.GEMINI_API_KEY),
  model: process.env.GEMINI_API_KEY ? MODEL : null
}));

const schema = {
  type: 'OBJECT',
  properties: {
    summary: { type: 'STRING' },
    requirements: { type: 'ARRAY', items: { type: 'OBJECT', properties: {
      category: { type: 'STRING' }, status: { type: 'STRING', enum: ['stated', 'unclear'] },
      value: { type: 'STRING' }, evidence: { type: 'STRING' }, confidence: { type: 'STRING', enum: ['high', 'medium', 'low'] }
    }, required: ['category', 'status', 'value', 'evidence', 'confidence'] } },
    missing: { type: 'ARRAY', items: { type: 'STRING' } },
    vague: { type: 'ARRAY', items: { type: 'STRING' } },
    conflicts: { type: 'ARRAY', items: { type: 'OBJECT', properties: {
      issue: { type: 'STRING' }, risk: { type: 'STRING', enum: ['low', 'medium', 'high'] },
      evidence: { type: 'STRING' }, suggestion: { type: 'STRING' }
    }, required: ['issue', 'risk', 'evidence', 'suggestion'] } },
    dependencies: { type: 'ARRAY', items: { type: 'STRING' } },
    risks: { type: 'ARRAY', items: { type: 'OBJECT', properties: {
      risk: { type: 'STRING' }, reason: { type: 'STRING' }, severity: { type: 'STRING', enum: ['low', 'medium', 'high'] }
    }, required: ['risk', 'reason', 'severity'] } },
    questions: { type: 'ARRAY', items: { type: 'STRING' } },
    brief: { type: 'STRING' }
  },
  required: ['summary', 'requirements', 'missing', 'vague', 'conflicts', 'dependencies', 'risks', 'questions', 'brief']
};

app.post('/api/analyze', rateLimit, async (req, res) => {
  const request = typeof req.body?.request === 'string' ? req.body.request.trim() : '';
  if (!request) return res.status(400).json({ error: 'Please enter a project request.' });
  if (request.length > 12000) return res.status(413).json({ error: 'The request must be 12,000 characters or fewer.' });
  if (!process.env.GEMINI_API_KEY) return res.status(503).json({ error: 'AI is not configured. Rule-based analysis remains available.' });

  const prompt = `You are BriefReady, a careful project-scope analyst. Return JSON matching the supplied schema.
Never invent facts, dates, budgets, approvals, features or responsibilities.
A requirement is "stated" only when directly supported by an exact short quote in evidence. Use "unclear" for ambiguity. Put absent categories in missing. Do not turn assumptions into facts.
Find actual contradictions separately from risks and ambiguities. Include quoted evidence and a practical suggestion for each conflict. Identify dependencies, vague phrases, unrealistic scope/timeline/budget risks, and useful client questions.
The editable brief must separate stated requirements, missing information, assumptions to validate, risks and next steps. AI analysis is not client approval.
CLIENT REQUEST:
${request}`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 25_000);
  try {
    const endpoint = 'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(MODEL) + ':generateContent?key=' + encodeURIComponent(process.env.GEMINI_API_KEY);
    const requestBody = JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.2, responseMimeType: 'application/json', responseSchema: schema }
    });
    let response;
    let payload = {};
    // Retry temporary Gemini capacity/rate-limit errors before falling back.
    for (let attempt = 0; attempt < 3; attempt += 1) {
      response = await fetch(endpoint, {
        method: 'POST', signal: controller.signal,
        headers: { 'Content-Type': 'application/json' },
        body: requestBody
      });
      payload = await response.json().catch(() => ({}));
      if (response.ok || ![429, 500, 502, 503, 504].includes(response.status) || attempt === 2) break;
      const retryAfter = Number(response.headers.get('retry-after'));
      const waitMs = Number.isFinite(retryAfter) && retryAfter > 0
        ? Math.min(retryAfter * 1000, 6000)
        : 1200 * (attempt + 1);
      await new Promise(resolve => setTimeout(resolve, waitMs));
    }
    if (!response.ok) {
      console.error('Gemini API returned', response.status, payload?.error?.message || 'unknown error');
      return res.status(502).json({ error: 'The AI service could not complete this analysis. Try again or use rule-based mode.' });
    }
    const raw = payload?.candidates?.[0]?.content?.parts?.map(part => part.text || '').join('').trim();
    if (!raw) return res.status(502).json({ error: 'The AI returned an empty response. Please try again.' });
    let result;
    try { result = JSON.parse(raw); } catch {
      return res.status(502).json({ error: 'The AI response was not valid structured data. Please try again.' });
    }
    for (const field of ['requirements', 'missing', 'vague', 'conflicts', 'dependencies', 'risks', 'questions']) {
      if (!Array.isArray(result[field])) result[field] = [];
    }
    if (typeof result.brief !== 'string' || !result.brief.trim()) result.brief = 'PROJECT BRIEF\n\n' + (result.summary || 'Review the extracted details and open questions.');
    return res.json({ result, model: MODEL });
  } catch (error) {
    console.error('Gemini request failed:', error.name === 'AbortError' ? 'timeout' : error.message);
    return res.status(502).json({ error: error.name === 'AbortError' ? 'AI analysis timed out. Please try again.' : 'AI analysis is temporarily unavailable.' });
  } finally {
    clearTimeout(timeout);
  }
});

app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api/')) return res.status(404).json({ error: 'API endpoint not found.' });
  res.sendFile(path.join(__dirname, 'index.html'), err => { if (err) next(err); });
});

app.use((err, _req, res, _next) => {
  console.error('Request error:', err.message);
  const tooLarge = err.type === 'entity.too.large';
  res.status(tooLarge ? 413 : 400).json({ error: tooLarge ? 'Request body is too large.' : 'Invalid request.' });
});

app.listen(PORT, '0.0.0.0', () => console.log('BriefReady listening on port ' + PORT));
