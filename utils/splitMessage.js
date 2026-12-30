function findOpenFence(text) {
  let openFence = null;
  for (const [fence] of text.matchAll(/```[^\n`]{0,20}/g)) {
    openFence = openFence ? null : fence;
  }
  return openFence;
}

function findCut(text, room) {
  for (const separator of ['\n', ' ']) {
    const index = text.lastIndexOf(separator, room);
    if (index > room / 2) return index;
  }
  const code = text.charCodeAt(room - 1);
  return code >= 0xd800 && code <= 0xdbff ? room - 1 : room;
}

function splitMessage(text, limit = 2000) {
  const chunks = [];
  let remaining = text.trim();
  let openFence = null;

  while (remaining) {
    const prefix = openFence ? `${openFence}\n` : '';
    if (prefix.length + remaining.length <= limit) {
      chunks.push(prefix + remaining);
      break;
    }
    const cut = findCut(remaining, limit - prefix.length - 4);
    const body = prefix + remaining.slice(0, cut);
    openFence = findOpenFence(body);
    chunks.push(openFence ? `${body}\n\`\`\`` : body);
    remaining = remaining.slice(cut).replace(/^[\n ]/, '');
  }

  return chunks.filter((chunk) => chunk.trim());
}

module.exports = { splitMessage };
