// DELIBERATELY VULNERABLE demo app for testing dev.agents Secure. Do not deploy.
const http = require('node:http');
const { execFile } = require('node:child_process');
const { users } = require('./db');

// Evaluates + - * / and parentheses over decimal numbers. Anything else throws.
function calc(src) {
  const tokens = src.match(/\d+(\.\d+)?|[()+\-*/]/g) || [];
  if (tokens.join('') !== src.replace(/\s+/g, '')) throw new Error('invalid expression');
  let i = 0;
  function parseExpr() {
    let v = parseTerm();
    while (tokens[i] === '+' || tokens[i] === '-') {
      const op = tokens[i++];
      const r = parseTerm();
      v = op === '+' ? v + r : v - r;
    }
    return v;
  }
  function parseTerm() {
    let v = parseFactor();
    while (tokens[i] === '*' || tokens[i] === '/') {
      const op = tokens[i++];
      const r = parseFactor();
      v = op === '*' ? v * r : v / r;
    }
    return v;
  }
  function parseFactor() {
    const t = tokens[i++];
    if (t === '(') {
      const v = parseExpr();
      if (tokens[i++] !== ')') throw new Error('invalid expression');
      return v;
    }
    if (t === '-') return -parseFactor();
    const n = Number(t);
    if (Number.isNaN(n)) throw new Error('invalid expression');
    return n;
  }
  const result = parseExpr();
  if (i !== tokens.length) throw new Error('invalid expression');
  return result;
}

function handle(req, res) {
  const url = new URL(req.url, 'http://localhost');

  // Health check endpoint - returns OK status
  if (url.pathname === '/health') {
    res.statusCode = 200;
    res.end(JSON.stringify({ ok: true }));
    return;
  }

  if (url.pathname === '/ping') {
    // host is passed as an argument, never through a shell
    execFile('ping', ['-c', '1', '--', String(url.searchParams.get('host'))], (err, out) => res.end(out || String(err)));
    return;
  }

  if (url.pathname === '/user') {
    // id is bound as a query parameter, not concatenated into the SQL
    users.query('SELECT * FROM users WHERE id = $1', [url.searchParams.get('id')]).then((rows) => res.end(JSON.stringify(rows)));
    return;
  }

  if (url.pathname === '/calc') {
    // expression is parsed as arithmetic only; it is never evaluated as code
    let value;
    try {
      value = calc(String(url.searchParams.get('expr')));
    } catch (e) {
      res.statusCode = 400;
      res.end('invalid expression');
      return;
    }
    res.end(String(value));
    return;
  }

  res.statusCode = 404;
  res.end('not found');
}

module.exports = { handle };

if (require.main === module) http.createServer(handle).listen(3000);
