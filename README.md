# Bot Discord + Groq (GPT-OSS 120B)

## Estrutura

```
discord-groq-bot/
├── commands/          chat.js, reset.js, ping.js, model.js, index.js
├── handlers/          messageHandler.js, interactionHandler.js
├── services/          groq.js, memory.js, chat.js, limiter.js
├── database/          database.js
├── utils/             logger.js, errors.js, embeds.js, splitMessage.js, expiringSet.js
├── config.js
├── index.js
├── deploy-commands.js
├── package.json
├── railway.json
├── .env.example
├── .gitignore
└── .node-version
```

## 1. Portal do Discord

1. Em https://discord.com/developers/applications, crie uma aplicação.
2. Em **General Information**, copie o Application ID (`CLIENT_ID`).
3. Em **Bot**, gere o token (`DISCORD_TOKEN`) e ative **Message Content Intent**.
4. Em **OAuth2 > URL Generator**, marque os escopos `bot` e `applications.commands` e as permissões View Channels, Send Messages, Send Messages in Threads, Embed Links e Read Message History.
5. Abra a URL gerada e adicione o bot ao servidor.

Crie a chave da Groq (`GROQ_API_KEY`) em https://console.groq.com/keys.

## 2. Instalação local (opcional)

Requer Node.js 24 ou superior.

```bash
npm install
cp .env.example .env
npm run deploy
npm start
```

## 3. Comandos slash

`npm run deploy` registra os comandos. Com `GUILD_ID` preenchido, o registro vale só para esse servidor e aparece na hora (bom para testes). Vazio, o registro é global. Não use os dois ao mesmo tempo, para os comandos não aparecerem duplicados. No Railway, o `railway.json` já executa o registro antes de cada deploy.

| Comando | Função |
| --- | --- |
| `/chat mensagem [privado]` | Conversa com a IA |
| `/reset [usuario]` | Apaga seu histórico no servidor. Apagar o de outra pessoa exige Gerenciar Servidor |
| `/ping` | Latência |
| `/model` | Modelo e parâmetros |

## 4. Deploy no Railway

1. Envie o projeto para um repositório privado no GitHub. O `.env` fica de fora.
2. No Railway: **New Project > Deploy from GitHub repo**.
3. No serviço, abra **Variables > Raw Editor** e cole o conteúdo do `.env.example` preenchido. `DISCORD_TOKEN`, `CLIENT_ID` e `GROQ_API_KEY` são obrigatórias. Apague as linhas vazias que não for usar.
4. Crie um **Volume** ligado ao serviço com mount path `/data`. O bot detecta o volume e grava o banco em `/data/memory.db`. Sem volume, o histórico se perde a cada deploy.
5. Mantenha **1 réplica**. Duas instâncias com o mesmo token respondem em dobro.
6. Faça o deploy e confira nos logs a linha `Conectado como ...`.

Não é preciso gerar domínio público, pois o bot não recebe conexões HTTP. Não rode o bot local com o mesmo token enquanto o do Railway estiver ativo.

## 5. System Prompt e parâmetros

Altere as variáveis e reinicie (no Railway, aplique as mudanças para gerar um novo deploy).

| Variável | Padrão | Efeito |
| --- | --- | --- |
| `SYSTEM_PROMPT` | assistente prestativo | Personalidade. Aceita várias linhas entre aspas |
| `GROQ_MODEL` | `openai/gpt-oss-120b` | Modelo |
| `TEMPERATURE` | 0.7 | 0 a 2. Menor é mais previsível |
| `TOP_P` | 1 | 0 a 1. Ajuste este ou a temperatura |
| `MAX_TOKENS` | 2048 | Enviado como `max_completion_tokens` e inclui o raciocínio |
| `REASONING_EFFORT` | low | low, medium ou high |
| `MAX_HISTORY` | 20 | Mensagens guardadas por conversa (usuário e IA contam) |
| `MAX_CONTEXT_CHARS` | 12000 | Teto de caracteres do histórico enviado |
| `COOLDOWN_SECONDS` | 5 | Intervalo por usuário |
| `MAX_CONCURRENT` | 3 | Gerações simultâneas |
| `REQUEST_TIMEOUT_MS` | 30000 | Timeout por tentativa |
| `DATABASE_PATH` | automático | Caminho alternativo do banco |

O SDK oficial já usa `https://api.groq.com/openai/v1/chat/completions` e repete até 2 vezes em falhas temporárias e erros 429.

## Comportamento

- Responde a menção direta, Reply a mensagem do próprio bot e `/chat`. A regra vale também em DMs.
- Um Reply a outra pessoa só é respondido se o texto mencionar o bot.
- `@everyone`, menções de cargo, bots e webhooks são ignorados.
- O histórico é separado por usuário e servidor (as DMs formam um escopo próprio) e compartilhado entre os canais do mesmo servidor. Assim, algo dito em um canal privado ou no `/chat privado` pode influenciar uma resposta pública para o mesmo usuário.
- Cooldown e fila ficam em memória e zeram ao reiniciar.
- O banco usa o `node:sqlite`, nativo do Node. As operações são síncronas, mas pequenas e indexadas.

## Limites da Groq

No plano gratuito, o limite de tokens por minuto é baixo e vale para a organização inteira. Confira os seus em https://console.groq.com/settings/limits. Se aparecer limite atingido com frequência, reduza `MAX_TOKENS`, `MAX_HISTORY` e `MAX_CONTEXT_CHARS`.
