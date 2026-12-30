const { FriendlyError } = require('../utils/errors');

function createLimiter({ cooldownMs, maxConcurrent, maxQueue }) {
  const busy = new Set();
  const cooldowns = new Map();
  const queue = [];
  let active = 0;

  async function acquireSlot() {
    if (active < maxConcurrent) {
      active += 1;
      return;
    }
    await new Promise((resolve) => queue.push(resolve));
  }

  function releaseSlot() {
    const next = queue.shift();
    if (next) next();
    else active -= 1;
  }

  return {
    isBusy: (key) => busy.has(key),

    async run(key, userId, task) {
      if (busy.has(key)) throw new FriendlyError('Ainda estou respondendo sua mensagem anterior.', 'throttle');
      const waitMs = (cooldowns.get(userId) ?? 0) - Date.now();
      if (waitMs > 0) throw new FriendlyError(`Aguarde ${Math.ceil(waitMs / 1000)} s antes de enviar outra mensagem.`, 'throttle');
      if (queue.length >= maxQueue) throw new FriendlyError('Estou com muitos pedidos agora. Tente de novo em instantes.', 'throttle');

      busy.add(key);
      cooldowns.set(userId, Date.now() + cooldownMs);
      setTimeout(() => {
        if (cooldowns.get(userId) <= Date.now()) cooldowns.delete(userId);
      }, cooldownMs + 50).unref();

      try {
        await acquireSlot();
        try {
          return await task();
        } finally {
          releaseSlot();
        }
      } finally {
        busy.delete(key);
      }
    }
  };
}

module.exports = { createLimiter };
