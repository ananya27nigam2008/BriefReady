const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

test('server contains input validation, bounded requests and private AI configuration', () => {
  const source = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
  assert.match(source, /Please enter a project request/);
  assert.match(source, /request\.length > 12000/);
  assert.match(source, /GEMINI_API_KEY/);
  assert.match(source, /AbortController/);
  assert.match(source, /rateLimit/);
});

test('browser bundle does not contain a hard-coded Gemini key', () => {
  for (const file of ['app.js', 'index.html']) {
    const source = fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
    assert.doesNotMatch(source, /AIza[0-9A-Za-z_-]{20,}/);
    assert.doesNotMatch(source, /GEMINI_API_KEY\s*=/);
  }
});
