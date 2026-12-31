const http = require('node:http');
const fs = require('node:fs');
const sandbox = {window: {}};
require('node:vm').runInNewContext(fs.readFileSync(__dirname + '/config.js', 'utf8'), sandbox);

function floorGuide(lang, floors) {
  const vi = lang === 'vi';
  return floors.map(({level, rooms}) => {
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

function normalize(text) {
  return text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd')
    .replace(/\s+/g, ' ').trim();
}

function directoryReply(message, lang, floors) {
  const vi = lang === 'vi';
  const q = normalize(message.normalize('NFC').replace(/tăng|tặng/giu, '_'));
  const correction = /\b(kiem tra lai|xem lai|dinh chinh|nham roi|sai roi|toi thay|check again|double check|actually)\b/.test(q);
  const floor = q.match(/\b(?:tang|lau|floor) *(?:so |thu )?#?(\d+)\b|\b(\d+)f\b/);
  const number = q.match(/(?:\b(?:phong|room) *(?:so *)?#? *|#)(\d+)\b/);
  const location = /\b(o dau|cho nao|nam dau|vi tri|phong nao|where|location)\b/.test(q);
  const aliases = {toeic: /\btoeic\b/, study: /\b(thu phong|tieng trung|hsk|study|chinese)\b/,
    server: /\b(phong may|server room)\b/, construction: /\b(thi cong|dang xay|under construction)\b/};
  const numbered = number && floors.find(f => f.rooms.some(r => r.id === 'room-' + number[1]));
  const named = numbered || floors.find(f => f.rooms.some(r =>
    (r.id === 'hermes' && location && /\bhermes\b/.test(q)) ||
    aliases[r.type]?.test(q) || (!number && q.includes(normalize(r.title)))));
  const layout = /\b(tang (?:may|nao|ham|tren|duoi|cao|thap|noi)|(?:may|nhieu|cac|so|tung|moi|\d+) (?:tang|lau|phong)|lau (?:may|nao)|phong (?:gi|nao)|so do nha|floors?|basement|rooms|b\d+)\b/.test(q);
  const roomQuery = named && (location || correction ||
    /\b(tang|lau|phong|room|link|dia chi|duong dan|thi cong|dang xay|under construction)\b/.test(q) ||
    /^(toeic|astra toeic 800|hsk|study)[?!.]*$/.test(q));
  const recheck = /^(?:ban )?(?:kiem tra lai|xem lai|sai roi|nham roi|check again)(?: xem| di| nhe)*[?!.]*$/.test(q);
  if (!overview.test(message.trim()) && !layout && !floor && !number && !roomQuery && !recheck) {
    return null;
  }

  const basement = floors.filter(f => f.underground).length;
  const above = floors.length - basement;
  const rooms = floors.reduce((total, f) => total + f.rooms.length, 0);
  const summary = vi
    ? 'Nhà có ' + floors.length + ' tầng, gồm ' + above + ' tầng nổi và ' + basement + ' tầng hầm, với ' + rooms + ' phòng.'
    : 'The house has ' + floors.length + ' floors (' + above + ' above ground, ' + basement + ' below ground) and ' + rooms + ' rooms.';
  const lines = [];
  if (correction) lines.push(vi ? 'Mình xin đính chính theo cấu hình hiện tại.' : 'Here is the correction based on the current configuration.');
  const level = floor ? (floor[1] || floor[2]) + 'F' : q.match(/\bb\d+\b/)?.[0].toUpperCase();
  if (number && !numbered) {
    lines.push((vi ? 'Không có phòng #' : 'There is no room #') + number[1] + '.');
  }
  if (level && !floors.some(f => f.level === level)) {
    lines.push(vi ? 'Không có tầng ' + level.replace(/F$/, '') + '.' : 'There is no floor ' + level + '.');
  }
  // Lead with the requested room even if the question suggested the wrong floor.
  const requested = floors.find(f => f.level === level) ||
    (/\b(tang ham|basement)\b/.test(q) && floors.find(f => f.underground));
  const focus = named || requested;
  if (named && requested && named !== requested) {
    lines.push(vi ? 'Theo cấu hình, phòng bạn hỏi nằm ở ' + named.level + '.' :
      'The configured location is ' + named.level + '.');
  }
  const ordered = focus ? [focus, ...floors.filter(f => f !== focus)] : floors;
  return [...lines, summary, floorGuide(lang, ordered)].join('\n');
}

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
    const floors = sandbox.window.HOUSE_CONFIG.i18n[lang].floors;
    const reply = directoryReply(message, lang, floors);
    if (reply) return send(200, reply);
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
              '. Only guide visitors around these public rooms. Use only listed links. You cannot administer systems, execute actions or see live status or the interface. Never claim to have viewed the UI. Never request secrets. Use this directory as the sole source of truth. ' +
              'Room numbers are not floor numbers. Correct incorrect premises. For a tour include every level, including the basement, and each room with its construction status. Never offer access to unfinished rooms.\n' + floorGuide(lang, floors)},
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
