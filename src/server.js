// DELIBERATELY VULNERABLE demo app for testing dev.agents Secure. Do not deploy.
const http = require('node:http');
const { exec } = require('node:child_process');
const { users } = require('./db');

function handle(req, res) {
  const url = new URL(req.url, 'http://localhost');

  // Health check endpoint - returns OK status
  if (url.pathname === '/health') {
    res.statusCode = 200;
    res.end(JSON.stringify({ ok: true }));
    return;
  }

  if (url.pathname === '/ping') {
    // command injection: host goes straight into a shell string
    exec('ping -c 1 ' + url.searchParams.get('host'), (err, out) => res.end(out || String(err)));
    return;
  }

  if (url.pathname === '/user') {
    // SQL injection: id is concatenated into the query
    const sql = "SELECT * FROM users WHERE id = '" + url.searchParams.get('id') + "'";
    users.query(sql).then((rows) => res.end(JSON.stringify(rows)));
    return;
  }

  if (url.pathname === '/calc') {
    // code injection: evaluates the expression from the query string
    res.end(String(eval(url.searchParams.get('expr'))));
    return;
  }

  res.statusCode = 404;
  res.end('not found');
}

module.exports = { handle };

if (require.main === module) http.createServer(handle).listen(3000);
