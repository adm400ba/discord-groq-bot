function redact(text) {
  return [process.env.DISCORD_TOKEN, process.env.GROQ_API_KEY]
    .filter(Boolean)
    .reduce((result, secret) => result.replaceAll(secret, '[oculto]'), text);
}

function describe(error) {
  if (!error) return '';
  return [error.name, error.status, error.code, error.message].filter(Boolean).join(' | ');
}

function write(level, message, error) {
  const line = `${new Date().toISOString()} [${level}] ${message} ${describe(error)}`.trim();
  console[level === 'ERRO' ? 'error' : 'log'](redact(line));
}

module.exports = {
  info: (message) => write('INFO', message),
  warn: (message, error) => write('AVISO', message, error),
  error: (message, error) => write('ERRO', message, error)
};
