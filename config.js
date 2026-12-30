const fs = require('node:fs');
const path = require('node:path');

const envPath = path.join(__dirname, '.env');
if (fs.existsSync(envPath)) process.loadEnvFile(envPath);

function readText(name, fallback = '') {
  return process.env[name]?.trim() || fallback;
}

function readRequired(name) {
  const value = readText(name);
  if (!value) throw new Error(`Variável de ambiente obrigatória ausente: ${name}`);
  return value;
}

function readNumber(name, fallback, min, max, integer = false) {
  const value = Number(readText(name, String(fallback)));
  if (!Number.isFinite(value) || value < min || value > max || (integer && !Number.isInteger(value))) {
    throw new Error(`Valor inválido em ${name}: use ${integer ? 'um inteiro' : 'um número'} entre ${min} e ${max}`);
  }
  return value;
}

const reasoningEffort = readText('REASONING_EFFORT', 'low').toLowerCase();
if (!['low', 'medium', 'high'].includes(reasoningEffort)) {
  throw new Error('REASONING_EFFORT deve ser low, medium ou high');
}

const volumePath = readText('RAILWAY_VOLUME_MOUNT_PATH');

module.exports = Object.freeze({
  discordToken: readRequired('DISCORD_TOKEN'),
  clientId: readRequired('CLIENT_ID'),
  guildId: readText('GUILD_ID'),
  groqApiKey: readRequired('GROQ_API_KEY'),
  model: readText('GROQ_MODEL', 'openai/gpt-oss-120b'),
  systemPrompt: readText('SYSTEM_PROMPT', 'Você é um assistente prestativo, direto e simpático em um servidor do Discord.'),
  maxHistory: readNumber('MAX_HISTORY', 20, 2, 100, true),
  maxTokens: readNumber('MAX_TOKENS', 2048, 256, 32768, true),
  temperature: readNumber('TEMPERATURE', 0.7, 0, 2),
  topP: readNumber('TOP_P', 1, 0, 1),
  reasoningEffort,
  maxContextChars: readNumber('MAX_CONTEXT_CHARS', 12000, 1000, 200000, true),
  maxInputChars: 4000,
  cooldownMs: readNumber('COOLDOWN_SECONDS', 5, 0, 3600) * 1000,
  maxConcurrent: readNumber('MAX_CONCURRENT', 3, 1, 50, true),
  maxQueue: 30,
  requestTimeoutMs: readNumber('REQUEST_TIMEOUT_MS', 30000, 5000, 120000, true),
  databasePath: readText('DATABASE_PATH') || path.join(volumePath || path.join(__dirname, 'data'), 'memory.db'),
  color: 0x5865f2,
  errorColor: 0xed4245
});
