const fs = require('node:fs');
const path = require('node:path');
const { InteractionContextType, ApplicationIntegrationType } = require('discord.js');

function loadCommands() {
  const files = fs.readdirSync(__dirname).filter((file) => file.endsWith('.js') && file !== 'index.js');
  return new Map(files.map((file) => {
    const command = require(path.join(__dirname, file));
    command.data
      .setContexts(InteractionContextType.Guild, InteractionContextType.BotDM)
      .setIntegrationTypes(ApplicationIntegrationType.GuildInstall);
    return [command.data.name, command];
  }));
}

module.exports = { loadCommands };
