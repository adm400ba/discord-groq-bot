const { SlashCommandBuilder, MessageFlags } = require('discord.js');
const { infoEmbed } = require('../utils/embeds');

const data = new SlashCommandBuilder().setName('model').setDescription('Mostrar o modelo utilizado');

async function execute(interaction, { config }) {
  const embed = infoEmbed('🧠 Modelo de IA', `\`${config.model}\` via Groq`).addFields(
    { name: 'Temperature', value: String(config.temperature), inline: true },
    { name: 'Top P', value: String(config.topP), inline: true },
    { name: 'Máx. tokens', value: String(config.maxTokens), inline: true },
    { name: 'Raciocínio', value: config.reasoningEffort, inline: true },
    { name: 'Histórico', value: `${config.maxHistory} mensagens`, inline: true }
  );
  await interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
}

module.exports = { data, execute };
