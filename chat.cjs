const http = require('node:http');
const fs = require('node:fs');
const sandbox = {window: {}};
require('node:vm').runInNewContext(fs.readFileSync(__dirname + '/config.js', 'utf8'), sandbox);

function createChat(request = fetch, key = '', limit = 100, file = null) {
  let busy = false;
  let quota = file && fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {};
  function reserve() {
    const day = new Date(Date.now() + 7 * 3600000).toISOString().slice(0,10);
    if (quota.day !== day) quota = {day, count:0};
    if (quota.count >= limit) return false;
    quota.count++;
    if (file) {
      fs.writeFileSync(file+'.tmp', JSON.stringify(quota));
      fs.renameSync(file+'.tmp', file);
    }
    return true;
  }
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
      if (!reserve()) return send(429);
      const floors = sandbox.window.HOUSE_CONFIG.i18n[lang].floors;
      const response = await request('https://integrate.api.nvidia.com/v1/chat/completions', {
        method: 'POST', redirect: 'error', signal: AbortSignal.timeout(90000),
        headers: {'Content-Type': 'application/json', Authorization:'Bearer '+key},
        body: JSON.stringify({
          model: 'nvidia/nemotron-3.5-lightning-30b-a3b', stream: false,
          max_tokens: 512, chat_template_kwargs: {enable_thinking:false},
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
      const answer = (await response.json()).choices?.[0]?.message?.content;
      if (typeof answer !== 'string' || !answer.trim()) return send(502);
      send(200, answer.trim());
    } catch { send(502); }
    finally { busy = false; }
  });
}
module.exports = createChat;
if (require.main === module) {
  const key = process.env.NVIDIA_API_KEY?.split('#')[0].trim();
  if (!key) throw new Error('Missing NIM credential');
  createChat(fetch, key, 100, '/app/data/usage.json').listen(3000);
}
