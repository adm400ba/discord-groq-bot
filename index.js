const { Client, Events, GatewayIntentBits, Partials } = require('discord.js');
const config = require('./config');
const logger = require('./utils/logger');
const { openDatabase } = require('./database/database');
const { createMemory } = require('./services/memory');
const { createLimiter } = require('./services/limiter');
const { createGroqService } = require('./services/groq');
const { createChatService } = require('./services/chat');
const { loadCommands } = require('./commands');
const { createMessageHandler } = require('./handlers/messageHandler');
const { createInteractionHandler } = require('./handlers/interactionHandler');

const database = openDatabase(config.databasePath);
const memory = createMemory(database, config);
const chat = createChatService({
  config,
  memory,
  limiter: createLimiter(config),
  groq: createGroqService(config, logger)
});

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.DirectMessages,
    GatewayIntentBits.MessageContent
  ],
  partials: [Partials.Channel],
  allowedMentions: { parse: [], repliedUser: true }
});

const context = { config, logger, memory, chat, commands: loadCommands() };

client.once(Events.ClientReady, async (readyClient) => {
  logger.info(`Conectado como ${readyClient.user.tag} | modelo ${config.model} | banco ${config.databasePath}`);
  try {
    const body = [...context.commands.values()].map((command) => command.data.toJSON());
    const registered = await readyClient.application.commands.set(body, config.guildId || undefined);
    logger.info(`${registered.size} comandos registrados (${config.guildId ? 'servidor de teste' : 'globais'}) no app ${readyClient.application.id}`);
  } catch (error) {
    logger.error('Falha ao registrar comandos', error);
  }
});
client.on(Events.MessageCreate, createMessageHandler(context));
client.on(Events.InteractionCreate, createInteractionHandler(context));
client.on(Events.Error, (error) => logger.error('Erro no cliente Discord', error));
client.on(Events.Warn, (message) => logger.warn(message));
client.on(Events.ShardDisconnect, (event) => logger.warn(`Gateway desconectado (código ${event.code})`));
client.on(Events.ShardResume, () => logger.info('Gateway reconectado'));
client.rest.on('rateLimited', (info) => logger.warn(`Rate limit do Discord em ${info.route}: ${info.timeToReset} ms`));

let shuttingDown = false;
async function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  logger.info(`Encerrando (${signal})`);
  await client.destroy();
  database.close();
  process.exit(0);
}

process.once('SIGINT', () => shutdown('SIGINT'));
process.once('SIGTERM', () => shutdown('SIGTERM'));
process.on('unhandledRejection', (error) => logger.error('Promise rejeitada sem tratamento', error));
process.on('uncaughtException', (error) => {
  logger.error('Exceção não capturada', error);
  process.exit(1);
});

client.login(config.discordToken).catch((error) => {
  logger.error('Falha no login do Discord', error);
  process.exit(1);
});
