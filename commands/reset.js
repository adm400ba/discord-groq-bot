const { SlashCommandBuilder, MessageFlags, PermissionFlagsBits } = require('discord.js');
const { infoEmbed } = require('../utils/embeds');
const { FriendlyError } = require('../utils/errors');

const data = new SlashCommandBuilder()
  .setName('reset')
  .setDescription('Apagar o histórico da conversa')
  .addUserOption((option) => option.setName('usuario').setDescription('Outro usuário (requer Gerenciar Servidor)'));

async function execute(interaction, { chat, memory }) {
  const target = interaction.options.getUser('usuario') ?? interaction.user;
  const isOtherUser = target.id !== interaction.user.id;
  if (isOtherUser && !(interaction.inGuild() && interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild))) {
    throw new FriendlyError('Você precisa da permissão **Gerenciar Servidor** para limpar o histórico de outra pessoa.');
  }

  const scope = interaction.guildId ?? 'dm';
  if (chat.isBusy(scope, target.id)) throw new FriendlyError('Há uma resposta em andamento. Tente novamente em instantes.');

  const removed = memory.clear(scope, target.id);
  const description = removed ? `${removed} mensagens removidas.` : 'Não havia histórico para apagar.';
  await interaction.reply({ embeds: [infoEmbed('🧹 Histórico limpo', description)], flags: MessageFlags.Ephemeral });
}

module.exports = { data, execute };
