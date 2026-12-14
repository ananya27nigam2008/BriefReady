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

test('browser code renders conflicts, dependencies and scope risks before updating findings', () => {
  const source = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');
  assert.match(source, /conflicts\.forEach/);
  assert.match(source, /dependencies\.forEach/);
  assert.match(source, /risks\.forEach/);
  assert.match(source, /Previous results have been cleared|Previous results are cleared/);
  assert.match(source, /read-only shared brief snapshot/);
});

test('browser bundle does not contain a hard-coded Gemini key', () => {
  for (const file of ['app.js', 'index.html']) {
    const source = fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
    assert.doesNotMatch(source, /AIza[0-9A-Za-z_-]{20,}/);
    assert.doesNotMatch(source, /GEMINI_API_KEY\s*=/);
  }
});
