const test = require('node:test');
const assert = require('node:assert');
const { handle } = require('../src/server');

test('unknown path is 404', () => {
  const res = { statusCode: 200, end(body) { this.body = body; } };
  handle({ url: '/nope' }, res);
  assert.equal(res.statusCode, 404);
});
