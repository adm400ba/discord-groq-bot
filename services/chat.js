const { FriendlyError } = require('../utils/errors');

function conversationKey(scope, userId) {
  return `${scope}:${userId}`;
}

function buildPrompt(text, referencedText, history) {
  const alreadyKnown = !referencedText || history.some((entry) => entry.role === 'assistant' && entry.content.includes(referencedText));
  if (alreadyKnown) return text;
  const quoted = referencedText.slice(0, 2000).replace(/^/gm, '> ');
  return `Estou respondendo a esta mensagem sua:\n${quoted}\n\n${text}`;
}

function createChatService({ config, memory, limiter, groq }) {
  return {
    isBusy: (scope, userId) => limiter.isBusy(conversationKey(scope, userId)),

    async converse({ scope, userId, text, referencedText, deliver, remember = true }) {
      const cleanText = text.replaceAll('\u0000', '').trim();
      if (!cleanText) throw new FriendlyError('Escreva uma mensagem para eu responder.');
      if (cleanText.length > config.maxInputChars) throw new FriendlyError(`Sua mensagem passa de ${config.maxInputChars} caracteres.`);

      await limiter.run(conversationKey(scope, userId), userId, async () => {
        const history = memory.getHistory(scope, userId);
        const prompt = buildPrompt(cleanText, referencedText, history);
        const answer = await groq.generate(history, prompt);
        await deliver(answer);
        if (remember) memory.addExchange(scope, userId, prompt, answer);
      });
    }
  };
}

module.exports = { createChatService };
