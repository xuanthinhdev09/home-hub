const http = require('node:http');
const fs = require('node:fs');
const sandbox = {window: {}};
require('node:vm').runInNewContext(fs.readFileSync(__dirname + '/config.js', 'utf8'), sandbox);

function floorGuide(lang) {
  const vi = lang === 'vi';
  return sandbox.window.HOUSE_CONFIG.i18n[lang].floors.map(({level, rooms}) => {
    const label = vi && /^\d+F$/.test(level) ? 'Tầng ' + level.slice(0, -1) : level;
    const entries = rooms.map(({title, type, progress, desc, url}) => {
      if (type === 'construction') {
        return title + (vi ? ' đang xây dựng' : ' under construction') + ' (' + progress + '%)';
      }
      return title + (vi ? ' đã hoàn thành. ' : ' completed. ') + desc + (url ? ' ' + url : '');
    });
    return label + ' — ' + entries.join(', ');
  }).join('\n');
}

const overview = /^(?:sơ đồ(?: tòa nhà| ngôi nhà| nhà)?|giới thiệu (?:về )?(?:các tầng(?: và (?:các )?phòng)?|tòa nhà|ngôi nhà|home hub)|(?:liệt kê|danh sách) các (?:tầng|phòng)(?: và phòng)?|(?:show me |list )?(?:the |all )?(?:floor plan|building map|floors(?: and rooms)?|rooms))[.!?]*$/iu;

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
    const guide = floorGuide(lang);
    if (overview.test(message.trim())) return send(200, guide);
    if (busy) return send(429);
    busy = true;
    try {
      if (!reserve()) return send(429);
      const response = await request('https://integrate.api.nvidia.com/v1/chat/completions', {
        method: 'POST', redirect: 'error', signal: AbortSignal.timeout(90000),
        headers: {'Content-Type': 'application/json', Authorization:'Bearer '+key},
        body: JSON.stringify({
          model: 'nvidia/nemotron-3.5-lightning-30b-a3b', stream: false,
          max_tokens: 512, chat_template_kwargs: {enable_thinking:false},
          messages: [
            {role: 'system', content: 'You are Hermes, the friendly Home Hub concierge. Answer briefly in plain ' +
              (lang === 'vi' ? 'Vietnamese' : 'English') +
              '. Only guide visitors around these public rooms. Use only listed links. You cannot administer systems, execute actions or see live status. Never request secrets. Use this directory as the sole source of truth. ' +
              'Room numbers are not floor numbers. Correct incorrect premises. For a tour include every level, including the basement, and each room with its construction status. Never offer access to unfinished rooms.\n' + guide},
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
