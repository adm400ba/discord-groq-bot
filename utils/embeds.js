const { EmbedBuilder } = require('discord.js');
const config = require('../config');

function infoEmbed(title, description) {
  const embed = new EmbedBuilder().setColor(config.color).setTitle(title);
  if (description) embed.setDescription(description);
  return embed;
}

function errorEmbed(description) {
  return new EmbedBuilder().setColor(config.errorColor).setTitle('⚠️ Não deu certo').setDescription(description);
}

module.exports = { infoEmbed, errorEmbed };
