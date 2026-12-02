// A stand-in database so the demo runs without one.
const users = {
  async query(sql, params = []) {
    return [{ sql, params }];
  },
};

module.exports = { users };
