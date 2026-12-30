const { REST, Routes } = require('discord.js');
const config = require('./config');
const logger = require('./utils/logger');
const { loadCommands } = require('./commands');

async function deployCommands() {
  const rest = new REST().setToken(config.discordToken);
  const body = [...loadCommands().values()].map((command) => command.data.toJSON());
  const route = config.guildId
    ? Routes.applicationGuildCommands(config.clientId, config.guildId)
    : Routes.applicationCommands(config.clientId);
  const registered = await rest.put(route, { body });
  logger.info(`${registered.length} comandos registrados (${config.guildId ? 'servidor de teste' : 'globais'})`);
}

deployCommands().catch((error) => {
  logger.error('Falha ao registrar comandos', error);
  process.exit(1);
});
