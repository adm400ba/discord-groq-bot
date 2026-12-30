const { SlashCommandBuilder, MessageFlags } = require('discord.js');
const { splitMessage } = require('../utils/splitMessage');

const data = new SlashCommandBuilder()
  .setName('chat')
  .setDescription('Conversar com a IA')
  .addStringOption((option) => option.setName('mensagem').setDescription('O que você quer dizer?').setRequired(true).setMaxLength(4000))
  .addBooleanOption((option) => option.setName('privado').setDescription('Mostrar a resposta só para você'));

async function execute(interaction, { chat }) {
  const flags = interaction.options.getBoolean('privado') ? MessageFlags.Ephemeral : undefined;
  await interaction.deferReply({ flags });

  await chat.converse({
    scope: interaction.guildId ?? 'dm',
    userId: interaction.user.id,
    text: interaction.options.getString('mensagem', true),
    deliver: async (answer) => {
      const [first, ...rest] = splitMessage(answer);
      await interaction.editReply({ content: first });
      for (const chunk of rest) await interaction.followUp({ content: chunk, flags });
    }
  });
}

module.exports = { data, execute };
