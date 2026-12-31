(() => {
  const C = window.HOUSE_CONFIG;
  const $ = s => document.querySelector(s);
  const pick = a => a[Math.floor(Math.random() * a.length)];

  /* ---------- i18n ---------- */
  const LANG_KEY = 'homehub-lang';
  let lang = C.lang || 'vi';
  try { lang = localStorage.getItem(LANG_KEY) || lang; } catch {}
  if (!C.i18n[lang]) lang = C.lang || 'vi';
  const L = () => C.i18n[lang];
  const ui = () => L().ui;
  const listeners = [];
  const emit = ev => listeners.forEach(fn => { try { fn(ev); } catch (e) { console.error(e); } });

  /* ---------- Ngày / đêm ---------- */
  const setNight = on => { document.body.classList.toggle('night', on); $('#toggleTime').textContent = on ? '☀️' : '🌙'; };
  const hour = new Date().getHours();
  setNight(hour < 6 || hour >= 18);
  $('#toggleTime').onclick = () => setNight(!document.body.classList.contains('night'));

  let starsBuilt = false;
  function buildStars() {
    if (starsBuilt) return;
    starsBuilt = true;
    const stars = $('.stars');
    for (let i = 0; i < 140; i++) {
      const s = document.createElement('span');
      const z = Math.random() * 2 + 1;
      s.className = 'star';
      s.style.cssText = `left:${Math.random() * 100}%;top:${Math.random() * 65}%;width:${z}px;height:${z}px;animation-delay:-${Math.random() * 3}s;animation-duration:${2 + Math.random() * 3}s`;
      stars.appendChild(s);
    }
  }
  const is3dMode = () => document.documentElement.classList.contains('three-boot') || document.body.classList.contains('three');
  if (!is3dMode()) buildStars();
  setInterval(() => {
    if (is3dMode() || !document.body.classList.contains('night')) return;
    const s = document.createElement('div');
    s.className = 'shooting';
    s.style.left = 30 + Math.random() * 70 + 'vw';
    s.style.top = Math.random() * 30 + 'vh';
    $('#sky').appendChild(s);
    setTimeout(() => s.remove(), 1200);
  }, 6000);

  /* ---------- Hermes nói chuyện ---------- */
  let typing, idle;
  function say(text) {
    clearInterval(typing);
    const el = $('#bubbleText');
    let i = 0;
    el.textContent = '';
    typing = setInterval(() => { el.textContent = text.slice(0, ++i); if (i >= text.length) clearInterval(typing); }, 24);
  }
  const greetText = () =>
    hour >= 5 && hour < 11 ? ui().greetMorning : hour >= 11 && hour < 13 ? ui().greetNoon :
    hour >= 13 && hour < 18 ? ui().greetAfternoon : ui().greetEvening;
  let msgIdx = -1;
  function nextMsg() { msgIdx = (msgIdx + 1) % L().messages.length; say(L().messages[msgIdx]); }
  function scheduleIdle() { clearInterval(idle); idle = setInterval(nextMsg, 8000); }
  scheduleIdle();


  /* ---------- Chữ Hán trong thư phòng ---------- */
  // [chữ, pinyin, nghĩa tiếng Việt, nghĩa tiếng Anh]
  const HANZI = [['家', 'jiā', 'nhà', 'home'], ['门', 'mén', 'cửa', 'door'], ['学', 'xué', 'học', 'study'], ['梦', 'mèng', 'giấc mơ', 'dream'], ['龙', 'lóng', 'rồng', 'dragon'],
    ['福', 'fú', 'phúc', 'fortune'], ['爱', 'ài', 'yêu', 'love'], ['茶', 'chá', 'trà', 'tea'], ['书', 'shū', 'sách', 'book'], ['月', 'yuè', 'trăng', 'moon'], ['光', 'guāng', 'ánh sáng', 'light'],
    ['心', 'xīn', 'trái tim', 'heart'], ['友', 'yǒu', 'bạn bè', 'friend'], ['山', 'shān', 'núi', 'mountain'], ['水', 'shuǐ', 'nước', 'water'], ['风', 'fēng', 'gió', 'wind'], ['云', 'yún', 'mây', 'cloud'],
    ['路', 'lù', 'con đường', 'road'], ['星', 'xīng', 'ngôi sao', 'star'], ['和', 'hé', 'hòa hợp', 'harmony'], ['永', 'yǒng', 'vĩnh cửu', 'eternity'], ['春', 'chūn', 'mùa xuân', 'spring']];
  let curHanzi = HANZI[0];
  let scrollG = null;
  const hanziMeaning = h => h[lang === 'vi' ? 2 : 3];
  function drawHanzi() {
    if (!scrollG) return;
    scrollG.querySelector('.hanzi').textContent = curHanzi[0];
    scrollG.querySelector('.pinyin').textContent = curHanzi[1];
    scrollG.querySelector('.meaning').textContent = hanziMeaning(curHanzi);
    scrollG.classList.remove('draw');
    scrollG.getBoundingClientRect();
    scrollG.classList.add('draw');
  }
  function setHanzi() {
    let h; do { h = pick(HANZI); } while (h === curHanzi);
    curHanzi = h;
    drawHanzi();
    emit('hanzi');
  }
  setInterval(setHanzi, 10000);

  /* ---------- Log của phòng máy ---------- */
  let logEls = [];
  const buf = [];
  const rn = (a, b) => Math.floor(a + Math.random() * (b - a));
  // Khoảng random cho từng {n} trong ui.logTemplates (theo thứ tự xuất hiện)
  const LOG_RANGES = [
    [[1, 6], [100, 999]],
    [[1, 6]],
    [[3, 28], [30, 55]],
    [],
    [[8, 40]],
    [],
    [],
    [[1, 6], [20, 99], [99, 120]]
  ];
  function logTick() {
    const tpls = ui().logTemplates;
    const i = Math.floor(Math.random() * tpls.length);
    let k = 0;
    const line = tpls[i].replace(/\{n\}/g, () => {
      const r = (LOG_RANGES[i] || [])[k++] || [1, 99];
      return rn(r[0], r[1]);
    });
    const d = new Date();
    const t = [d.getHours(), d.getMinutes(), d.getSeconds()].map(x => String(x).padStart(2, '0')).join(':');
    const maxLines = logEls.length || 6;
    buf.push(`${t} ${line}`);
    if (buf.length > maxLines) buf.shift();
    logEls.forEach((el, idx) => el.textContent = buf[idx] || '');
  }
  setInterval(logTick, 1300);

  /* ---------- Tương tác với phòng ---------- */
  const toast = (msg) => {
    const t = $('#toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 2600);
  };
  const scene = $('#scene');
  function zoomInto(el, url) {
    const sr = scene.getBoundingClientRect(), rr = el.getBoundingClientRect();
    const s = Math.min(innerWidth / rr.width, innerHeight / rr.height) * .95;
    const cx = rr.left - sr.left + rr.width / 2, cy = rr.top - sr.top + rr.height / 2;
    scene.style.transformOrigin = '0 0';
    scene.style.transform = `translate(${innerWidth / 2 - sr.left - s * cx}px, ${innerHeight / 2 - sr.top - s * cy}px) scale(${s})`;
    say(ui().sayWelcome);
    setTimeout(() => go(url), 950);
  }
  // Chuyển trang kèm theme/lang; url trống → báo rồi gọi back()
  function go(url, back = resetZoom) {
    if (!url || url === '#') {
      toast(ui().toastNoLink);
      setTimeout(back, 1200);
      return;
    }
    $('#fade').classList.add('on');
    setTimeout(() => {
      let dest = url;
      try {
        const u = new URL(url, location.href);
        u.searchParams.set('theme', document.body.classList.contains('night') ? 'night' : 'day');
        u.searchParams.set('lang', lang);
        dest = u.toString();
      } catch {}
      location.href = dest;
    }, 450);
  }
  function roomSay(r) {
    if (r.type === 'server') say(ui().sayServerHover);
    else if (r.type === 'toeic') say(r.desc);
    else if (r.type === 'study') say(`${ui().sayStudyHoverPrefix}${curHanzi[0]} (${curHanzi[1]})${ui().sayStudyHoverSuffix}${hanziMeaning(curHanzi)}”.`);
    else say(`${r.title}${ui().sayConstructionHoverPrefix}${r.progress || 0}${ui().sayConstructionHoverSuffix}`);
  }
  function resetZoom() { scene.style.transform = ''; $('#fade').classList.remove('on'); }
  addEventListener('pageshow', e => { if (e.persisted) resetZoom(); });

  let lastHover;
  function bindRooms() {
    document.querySelectorAll('.room').forEach(el => {
      const r = el._room;
      el.addEventListener('mouseenter', () => {
        if (lastHover === el) return;
        lastHover = el;
        scheduleIdle();
        roomSay(r);
      });
      const activate = (e) => {
        if (e && (e.ctrlKey || e.metaKey || e.shiftKey || e.button === 1)) return;
        e && e.preventDefault();
        if (r.type === 'construction') {
          el.classList.remove('shake', 'cheer'); el.getBoundingClientRect();
          el.classList.add('shake', 'cheer');
          setTimeout(() => el.classList.remove('cheer'), 1600);
          toast(pick(ui().toastUnderConstruction));
          return;
        }
        zoomInto(el, r.url);
      };
      el.addEventListener('click', activate);
      el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') activate(e); });
    });
  }

  /* ---------- Dựng nhà ---------- */
  const house = $('#house');
  let wip = 0;

  function makeRoom(r, f, n) {
    const live = r.type !== 'construction';
    const el = document.createElement(live ? 'a' : 'div');
    el.className = `room room-${r.type}`;
    if (live) el.href = r.url || '#';
    else { el.tabIndex = 0; el.setAttribute('role', 'button'); }
    const art = r.type === 'server' ? Art.server() : r.type === 'study' ? Art.study() :
      r.type === 'toeic' ? Art.toeic() : Art.construction(600 / n, wip++);
    el.innerHTML = art + `<div class="plaque"><span class="lvl">${f.level}</span><b>${r.title}</b><p>${r.desc || ''}</p>
      ${live ? '' : `<div class="progress"><i style="width:${r.progress || 0}%"></i></div>`}</div>
      ${live ? `<span class="cta">${r.cta || ui().cta}</span>` : ''}
      ${r.type === 'server' ? `<span class="status"><i></i>${ui().statusOnline}</span>` : ''}`;
    el._room = r;
    return el;
  }

  function buildHouse() {
    house.innerHTML = '';
    wip = 0;
    const above = document.createElement('div');
    above.className = 'above';
    above.innerHTML = `<div class="hills">${Art.hills()}</div><div class="yard">${Art.yard()}</div>
      <div class="crane">${Art.crane()}</div><div class="roof">${Art.roof()}</div>`;
    const wallsUp = document.createElement('div'); wallsUp.className = 'walls';
    const below = document.createElement('div'); below.className = 'below';
    below.innerHTML = `<div class="grass"></div><div class="fiber l"></div><div class="fiber r"></div>
      <div class="rock" style="left:-30%;top:65%;width:46px;height:26px"></div>
      <div class="rock" style="left:118%;top:30%;width:30px;height:18px"></div>
      <div class="rock" style="left:-14%;top:20%;width:22px;height:14px"></div>`;
    const wallsDown = document.createElement('div'); wallsDown.className = 'walls underground';

    L().floors.forEach(f => {
      const floor = document.createElement('div');
      floor.className = 'floor';
      f.rooms.forEach(r => floor.appendChild(makeRoom(r, f, f.rooms.length)));
      (f.underground ? wallsDown : wallsUp).appendChild(floor);
    });
    above.appendChild(wallsUp);
    if (wallsDown.children.length) below.appendChild(wallsDown);
    house.append(above, below);

    scrollG = document.querySelector('.scrolltext');
    drawHanzi();
    logEls = [...document.querySelectorAll('.log-line')];
    buf.length = 0;
    for (let i = 0; i < logEls.length; i++) logTick();
    lastHover = undefined;
    bindRooms();
  }

  const chat = $('#chat');
  const question = $('#question');
  const log = $('#chatLog');
  const bubble = $('#bubble');
  const canChat = location.protocol !== 'file:' && typeof chat.showModal === 'function';
  if (canChat) {
    bubble.setAttribute('aria-haspopup', 'dialog');
    bubble.setAttribute('aria-controls', 'chat');
  }
  bubble.onclick = () => {
    if (!canChat) { nextMsg(); scheduleIdle(); return; }
    if (!chat.open) chat.showModal();
    question.focus();
  };
  function renderReply(line, text) {
    // Keep model output as text except for explicit web links and room paths.
    const room = /^(?:https?:\/\/|\/(?![\\/])|hermes\.html(?:[?#]|$))/i;
    const links = /\[([^\]\n]+)\]\(([^()\s]+)\)|(?<![\w/\\:])(?:https?:\/\/|\/(?![\\/])|hermes\.html\b)[^\s<>"'\x60*\[\]{}，。！？；：]*/giu;
    line.replaceChildren();
    let end = 0;
    for (const match of text.matchAll(links)) {
      let raw = match[2] || match[0].replace(/[.,!?;:]+$/, '');
      while (!match[2] && raw.endsWith(')') &&
             raw.split(')').length > raw.split('(').length) raw = raw.slice(0, -1);
      if (!room.test(raw) || raw.includes('\\') || raw === '/' && !match[2]) continue;
      let url;
      try { url = new URL(raw, location.origin + '/'); } catch { continue; }
      if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) continue;
      const link = document.createElement('a');
      link.href = url.href;
      link.textContent = match[1] || raw;
      if (url.origin !== location.origin) {
        link.rel = 'noreferrer noopener';
        link.textContent += match[1] ? ' (' + url.host + ')' : '';
      }
      line.append(text.slice(end, match.index), link);
      end = match.index + (match[2] ? match[0].length : raw.length);
    }
    line.append(text.slice(end));
  }
  function addLine(text, author) {
    const line = document.createElement('p');
    line.className = author;
    line.textContent = text;
    log.append(line);
    if (log.children.length > 20) log.firstChild.remove();
    log.scrollTop = log.scrollHeight;
    return line;
  }
  $('#chatForm').onsubmit = async event => {
    event.preventDefault();
    const message = question.value.trim();
    if (!message || question.disabled) return;
    question.disabled = $('#chatSend').disabled = true;
    question.value = '';
    addLine(message, 'visitor');
    const line = addLine(ui().chat.wait, 'reply');
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 100000);
    try {
      const response = await fetch('/concierge/chat', {
        method: 'POST', signal: controller.signal, credentials: 'omit',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({message, lang})
      });
      if (response.status === 429) line.textContent = ui().chat.busy;
      else {
        const data = response.ok && await response.json();
        if (typeof data.reply !== 'string') throw new Error();
        renderReply(line, data.reply);
      }
    } catch {
      line.textContent = ui().chat.error;
    } finally {
      clearTimeout(timeout);
      question.disabled = $('#chatSend').disabled = false;
      log.scrollTop = log.scrollHeight;
      if (chat.open) question.focus();
    }
  };

  /* ---------- Áp dụng / đổi ngôn ngữ ---------- */
  function applyTexts() {
    document.documentElement.lang = lang;
    const labels = ui().chat;
    if (canChat) bubble.setAttribute('aria-label', labels.open + ' Hermes');
    $('#chatClose').setAttribute('aria-label', labels.close);
    $('#chatSend').textContent = labels.send;
    $('#chatHint').textContent = labels.hint;
    question.placeholder = labels.input;
    question.setAttribute('aria-label', labels.input);
    document.title = L().owner;
    $('#owner').textContent = L().owner;
    $('#tagline').textContent = L().tagline;
    const role = document.querySelector('#bubble .who span');
    if (role) role.textContent = ui().hermesRole;
    const tt = $('#toggleTime');
    tt.title = ui().toggleTimeTitle;
    tt.setAttribute('aria-label', ui().toggleTimeAria);
    const tl = $('#toggleLang');
    if (tl) {
      tl.textContent = lang.toUpperCase();
      tl.title = ui().langSwitchTitle;
      tl.setAttribute('aria-label', ui().langSwitchAria);
    }
    if (!is3dMode()) buildHouse();
    else if (!buf.length) { for (let i = 0; i < 6; i++) logTick(); }
    emit('lang');
  }

  function setLang(l) {
    if (!C.i18n[l] || l === lang) return;
    lang = l;
    try { localStorage.setItem(LANG_KEY, l); } catch {}
    applyTexts();
    say(msgIdx < 0 ? greetText() : L().messages[msgIdx]);
  }
  const toggleLang = $('#toggleLang');
  if (toggleLang) toggleLang.onclick = () => setLang(lang === 'vi' ? 'en' : 'vi');

  /* ---------- Easter egg: gõ "hermes" ---------- */
  let keys = '';
  addEventListener('keydown', e => {
    if (chat.open || e.key.length !== 1) return;
    keys = (keys + e.key.toLowerCase()).slice(-6);
    if (keys === 'hermes') party();
  });
  function party() {
    document.body.classList.add('party');
    say(ui().partySay);
    const colors = ['#facc15', '#f472b6', '#60a5fa', '#34d399', '#f97316', '#a78bfa'];
    for (let i = 0; i < 90; i++) {
      const c = document.createElement('div');
      c.className = 'confetti';
      c.style.cssText = `left:${Math.random() * 100}vw;background:${pick(colors)};animation-duration:${2 + Math.random() * 2.5}s;animation-delay:${Math.random() * .8}s;border-radius:${Math.random() < .5 ? '50%' : '2px'}`;
      document.body.appendChild(c);
      setTimeout(() => c.remove(), 5500);
    }
    setTimeout(() => document.body.classList.remove('party'), 6000);
  }

  /* ---------- API cho house3d.js ---------- */
  window.HomeHub = {
    get lang() { return lang; },
    L, ui, say, toast, pick, go, roomSay, scheduleIdle,
    hanzi: () => [curHanzi[0], curHanzi[1], hanziMeaning(curHanzi)],
    logs: () => buf.slice(),
    ensure2d: () => { buildStars(); buildHouse(); },
    on: fn => listeners.push(fn)
  };

  /* ---------- Khởi động ---------- */
  applyTexts();
  $('#avatar').innerHTML = Art.avatar();
  setTimeout(() => say(greetText()), 900);
  setHanzi();
})();
