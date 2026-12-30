const { SlashCommandBuilder, MessageFlags } = require('discord.js');
const { infoEmbed } = require('../utils/embeds');

const data = new SlashCommandBuilder().setName('ping').setDescription('Verificar a latência');

async function execute(interaction) {
  const startedAt = Date.now();
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });
  const apiLatency = Date.now() - startedAt;
  const gatewayLatency = interaction.client.ws.ping;
  const uptimeMinutes = Math.floor(interaction.client.uptime / 60000);
  const embed = infoEmbed('🏓 Pong!').addFields(
    { name: 'API do Discord', value: `${apiLatency} ms`, inline: true },
    { name: 'Gateway', value: gatewayLatency < 0 ? 'Medindo…' : `${Math.round(gatewayLatency)} ms`, inline: true },
    { name: 'Online há', value: `${uptimeMinutes} min`, inline: true }
  );
  await interaction.editReply({ embeds: [embed] });
}

module.exports = { data, execute };
