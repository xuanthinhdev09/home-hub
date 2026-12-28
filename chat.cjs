const http = require('node:http');
const fs = require('node:fs');
const sandbox = {window: {}};
require('node:vm').runInNewContext(fs.readFileSync(__dirname + '/config.js', 'utf8'), sandbox);

function createChat(request = fetch) {
  let busy = false;
  return http.createServer(async (req, res) => {
    function send(status, reply) {
      res.writeHead(status, {'Content-Type': 'application/json', 'Cache-Control': 'no-store'});
      res.end(JSON.stringify({reply}));
    }
    if (req.url !== '/api/chat') return send(404);
    if (req.method !== 'POST') return send(405);
    if (req.headers['content-type']?.split(';')[0] !== 'application/json') return send(415);
    let data;
    try {
      let body = '';
      req.setEncoding('utf8');
      for await (const chunk of req) {
        body += chunk;
        if (body.length > 8192) return send(413);
      }
      data = JSON.parse(body);
    } catch { return send(400); }
    const {lang, message} = data || {};
    if (!['vi','en'].includes(lang) || typeof message !== 'string' ||
        !message.trim() || message.length > 600) return send(400);
    if (busy) return send(429);
    busy = true;
    try {
      const floors = sandbox.window.HOUSE_CONFIG.i18n[lang].floors;
      const response = await request('http://ollama:11434/api/chat', {
        method: 'POST', redirect: 'error', signal: AbortSignal.timeout(90000),
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          model: 'nemotron-3-nano:4b', stream: false, think: false,
          options: {num_ctx: 4096, num_predict: 256},
          messages: [
            {role: 'system', content: 'You are Hermes, the friendly Home Hub concierge. Answer briefly in plain ' +
              (lang === 'vi' ? 'Vietnamese' : 'English') +
              '. Only guide visitors around these public rooms. Use only listed links. You cannot administer systems, execute actions or see live status. Never request secrets. Rooms: ' + JSON.stringify(floors)},
            {role: 'user', content: message.trim()}
          ]
        })
      });
      if (!response.ok) {
        await response.body?.cancel();
        return send(503);
      }
      const answer = (await response.json()).message?.content;
      if (typeof answer !== 'string' || !answer.trim()) return send(502);
      send(200, answer.trim());
    } catch { send(502); }
    finally { busy = false; }
  });
}
module.exports = createChat;
if (require.main === module) createChat().listen(3000);
