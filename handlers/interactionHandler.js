const { MessageFlags } = require('discord.js');
const { errorEmbed } = require('../utils/embeds');
const { FriendlyError } = require('../utils/errors');

async function replyWithError(interaction, description) {
  const embeds = [errorEmbed(description)];
  if (interaction.deferred && !interaction.replied) {
    if (interaction.ephemeral) return interaction.editReply({ embeds });
    await interaction.deleteReply();
    return interaction.followUp({ embeds, flags: MessageFlags.Ephemeral });
  }
  if (interaction.replied) return interaction.followUp({ embeds, flags: MessageFlags.Ephemeral });
  return interaction.reply({ embeds, flags: MessageFlags.Ephemeral });
}

function createInteractionHandler(context) {
  return async function handleInteraction(interaction) {
    if (!interaction.isChatInputCommand()) return;
    const command = context.commands.get(interaction.commandName);
    if (!command) return;

    try {
      await command.execute(interaction, context);
    } catch (error) {
      const isFriendly = error instanceof FriendlyError;
      if (!isFriendly) context.logger.error(`Erro no comando /${interaction.commandName}`, error);
      await replyWithError(interaction, isFriendly ? error.message : 'Ocorreu um erro inesperado.')
        .catch((replyError) => context.logger.error('Não foi possível enviar o aviso de erro', replyError));
    }
  };
}

module.exports = { createInteractionHandler };
