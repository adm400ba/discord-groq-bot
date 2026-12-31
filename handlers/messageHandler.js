const { MessageType, MessageReferenceType, PermissionFlagsBits } = require('discord.js');
const { errorEmbed } = require('../utils/embeds');
const { splitMessage } = require('../utils/splitMessage');
const { ExpiringSet } = require('../utils/expiringSet');
const { FriendlyError } = require('../utils/errors');

const greetingPrompt = 'Olá!';

function canSend(message) {
  if (!message.inGuild()) return true;
  const permissions = message.channel.permissionsFor(message.client.user);
  const sendPermission = message.channel.isThread() ? PermissionFlagsBits.SendMessagesInThreads : PermissionFlagsBits.SendMessages;
  return Boolean(permissions?.has([PermissionFlagsBits.ViewChannel, sendPermission]));
}

async function fetchReplyToBot(message, botId) {
  const { reference } = message;
  if (message.type !== MessageType.Reply || !reference?.messageId) return null;
  if (reference.type === MessageReferenceType.Forward) return null;
  const original = await message.fetchReference().catch(() => null);
  return original?.author?.id === botId ? original : null;
}

function startTyping(channel) {
  const send = () => channel.sendTyping().catch(() => {});
  send();
  const interval = setInterval(send, 8000);
  return () => clearInterval(interval);
}

function createMessageHandler({ chat, logger }) {
  const processed = new ExpiringSet(10 * 60 * 1000);
  const warned = new ExpiringSet(10 * 1000);

  return async function handleMessage(message) {
    try {
      if (message.author.bot || message.system || message.webhookId) return;
      if (message.type !== MessageType.Default && message.type !== MessageType.Reply) return;

      const botId = message.client.user.id;
      const mentionPattern = new RegExp(`<@!?${botId}>`, 'g');
      const isMention = mentionPattern.test(message.content);
      const original = await fetchReplyToBot(message, botId);
      if (!isMention && !original) return;
      if (!processed.add(message.id) || !canSend(message)) return;

      const respond = (payload) => message.reply({ failIfNotExists: false, ...payload });
      let stopTyping = () => {};

      try {
        const scope = message.guildId ?? 'dm';
        const text = message.content.replace(mentionPattern, '').trim() || greetingPrompt;
        if (!chat.isBusy(scope, message.author.id)) stopTyping = startTyping(message.channel);

        await chat.converse({
          scope,
          userId: message.author.id,
          text,
          author: { id: message.author.id, username: message.author.username, displayName: message.member?.displayName ?? message.author.displayName },
          referencedText: original?.content,
          deliver: async (answer) => {
            const [first, ...rest] = splitMessage(answer);
            stopTyping();
            const allowedMentions = { parse: [], users: [message.author.id], repliedUser: true };
            await respond({ content: first, allowedMentions });
            for (const chunk of rest) await message.channel.send({ content: chunk, allowedMentions });
          }
        });
      } catch (error) {
        const isFriendly = error instanceof FriendlyError;
        if (!isFriendly) logger.error('Erro ao responder mensagem', error);
        if (error.code === 'throttle' && !warned.add(message.author.id)) return;
        await respond({ embeds: [errorEmbed(isFriendly ? error.message : 'Ocorreu um erro inesperado.')] });
      } finally {
        stopTyping();
      }
    } catch (error) {
      logger.error('Não foi possível tratar a mensagem', error);
    }
  };
}

module.exports = { createMessageHandler };
