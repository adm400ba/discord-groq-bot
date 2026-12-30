function createMemory(database, { maxHistory, maxContextChars }) {
  const select = database.prepare('SELECT role, content FROM messages WHERE scope = ? AND user_id = ? ORDER BY id DESC LIMIT ?');
  const insert = database.prepare('INSERT INTO messages (scope, user_id, role, content) VALUES (?, ?, ?, ?)');
  const prune = database.prepare(`
    DELETE FROM messages WHERE scope = ? AND user_id = ? AND id NOT IN (
      SELECT id FROM messages WHERE scope = ? AND user_id = ? ORDER BY id DESC LIMIT ?
    )
  `);
  const remove = database.prepare('DELETE FROM messages WHERE scope = ? AND user_id = ?');

  return {
    getHistory(scope, userId) {
      const history = [];
      let size = 0;
      for (const { role, content } of select.all(scope, userId, maxHistory)) {
        size += content.length;
        if (size > maxContextChars) break;
        history.unshift({ role, content });
      }
      while (history[0]?.role === 'assistant') history.shift();
      return history;
    },

    addExchange(scope, userId, question, answer) {
      database.exec('BEGIN');
      try {
        insert.run(scope, userId, 'user', question);
        insert.run(scope, userId, 'assistant', answer);
        prune.run(scope, userId, scope, userId, maxHistory);
        database.exec('COMMIT');
      } catch (error) {
        database.exec('ROLLBACK');
        throw error;
      }
    },

    clear(scope, userId) {
      return Number(remove.run(scope, userId).changes);
    }
  };
}

module.exports = { createMemory };
