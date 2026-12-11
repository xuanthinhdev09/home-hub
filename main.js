(() => {
  const C = window.HOUSE_CONFIG;
  const $ = s => document.querySelector(s);
  const pick = a => a[Math.floor(Math.random() * a.length)];

  document.title = C.owner;
  $('#owner').textContent = C.owner;
  $('#tagline').textContent = C.tagline;
  $('#avatar').innerHTML = Art.avatar();

  /* ---------- Dựng nhà ---------- */
  const house = $('#house');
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

  let wip = 0;
  C.floors.forEach(f => {
    const floor = document.createElement('div');
    floor.className = 'floor';
    f.rooms.forEach(r => floor.appendChild(makeRoom(r, f, f.rooms.length)));
    (f.underground ? wallsDown : wallsUp).appendChild(floor);
  });
  above.appendChild(wallsUp);
  if (wallsDown.children.length) below.appendChild(wallsDown);
  house.append(above, below);

  function makeRoom(r, f, n) {
    const live = r.type !== 'construction';
    const el = document.createElement(live ? 'a' : 'div');
    el.className = `room room-${r.type}`;
    if (live) el.href = r.url || '#';
    else { el.tabIndex = 0; el.setAttribute('role', 'button'); }
    const art = r.type === 'server' ? Art.server() : r.type === 'study' ? Art.study() : Art.construction(600 / n, wip++);
    el.innerHTML = art + `<div class="plaque"><span class="lvl">${f.level}</span><b>${r.title}</b><p>${r.desc || ''}</p>
      ${live ? '' : `<div class="progress"><i style="width:${r.progress || 0}%"></i></div>`}</div>
      ${live ? '<span class="cta">Vào phòng →</span>' : ''}
      ${r.type === 'server' ? '<span class="status"><i></i>ONLINE</span>' : ''}`;
    el._room = r;
    return el;
  }

  /* ---------- Ngày / đêm ---------- */
  const setNight = on => { document.body.classList.toggle('night', on); $('#toggleTime').textContent = on ? '☀️' : '🌙'; };
  const hour = new Date().getHours();
  setNight(hour < 6 || hour >= 18);
  $('#toggleTime').onclick = () => setNight(!document.body.classList.contains('night'));

  const stars = $('.stars');
  for (let i = 0; i < 140; i++) {
    const s = document.createElement('span');
    const z = Math.random() * 2 + 1;
    s.className = 'star';
    s.style.cssText = `left:${Math.random() * 100}%;top:${Math.random() * 65}%;width:${z}px;height:${z}px;animation-delay:-${Math.random() * 3}s;animation-duration:${2 + Math.random() * 3}s`;
    stars.appendChild(s);
  }
  setInterval(() => {
    if (!document.body.classList.contains('night')) return;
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
  const greet = hour >= 5 && hour < 11 ? 'Chào buổi sáng! ☀️' : hour < 13 && hour >= 11 ? 'Chào buổi trưa!' :
    hour >= 13 && hour < 18 ? 'Chào buổi chiều!' : 'Chào buổi tối! Đội worker vẫn đang làm ca đêm 🌙';
  let msgIdx = -1;
  function nextMsg() { msgIdx = (msgIdx + 1) % C.messages.length; say(C.messages[msgIdx]); }
  function scheduleIdle() { clearInterval(idle); idle = setInterval(nextMsg, 8000); }
  setTimeout(() => say(greet), 900);
  scheduleIdle();
  $('#bubble').onclick = () => { nextMsg(); scheduleIdle(); };

  /* ---------- Chữ Hán trong thư phòng ---------- */
  const HANZI = [['家', 'jiā', 'nhà'], ['门', 'mén', 'cửa'], ['学', 'xué', 'học'], ['梦', 'mèng', 'giấc mơ'], ['龙', 'lóng', 'rồng'],
    ['福', 'fú', 'phúc'], ['爱', 'ài', 'yêu'], ['茶', 'chá', 'trà'], ['书', 'shū', 'sách'], ['月', 'yuè', 'trăng'], ['光', 'guāng', 'ánh sáng'],
    ['心', 'xīn', 'trái tim'], ['友', 'yǒu', 'bạn bè'], ['山', 'shān', 'núi'], ['水', 'shuǐ', 'nước'], ['风', 'fēng', 'gió'], ['云', 'yún', 'mây'],
    ['路', 'lù', 'con đường'], ['星', 'xīng', 'ngôi sao'], ['和', 'hé', 'hòa hợp'], ['永', 'yǒng', 'vĩnh cửu'], ['春', 'chūn', 'mùa xuân']];
  let curHanzi = HANZI[0];
  const scrollG = document.querySelector('.scrolltext');
  function setHanzi() {
    if (!scrollG) return;
    let h; do { h = pick(HANZI); } while (h === curHanzi);
    curHanzi = h;
    scrollG.querySelector('.hanzi').textContent = h[0];
    scrollG.querySelector('.pinyin').textContent = h[1];
    scrollG.querySelector('.meaning').textContent = h[2];
    scrollG.classList.remove('draw');
    scrollG.getBoundingClientRect();
    scrollG.classList.add('draw');
  }
  setHanzi();
  setInterval(setHanzi, 10000);

  /* ---------- Log của phòng máy ---------- */
  const logEls = [...document.querySelectorAll('.log-line')];
  const buf = [];
  const rn = (a, b) => Math.floor(a + Math.random() * (b - a));
  const tpl = [
    () => `worker-${rn(1, 6)} ▸ build #${rn(100, 999)} ✓`,
    () => `hermes ▸ giao task → worker-${rn(1, 6)}`,
    () => `cpu ${rn(3, 28)}% · mem ${rn(30, 55)}% · ok`,
    () => `deploy chinese-app → 200 OK`,
    () => `ping vps-01 ${rn(8, 40)}ms`,
    () => `backup snapshot ✓`,
    () => `nginx reload ✓`,
    () => `worker-${rn(1, 6)} ▸ test ${rn(20, 99)}/${rn(99, 120)} pass`
  ];
  function logTick() {
    const d = new Date();
    const t = [d.getHours(), d.getMinutes(), d.getSeconds()].map(x => String(x).padStart(2, '0')).join(':');
    buf.push(`${t} ${pick(tpl)()}`);
    if (buf.length > logEls.length) buf.shift();
    logEls.forEach((el, i) => el.textContent = buf[i] || '');
  }
  for (let i = 0; i < logEls.length; i++) logTick();
  setInterval(logTick, 1300);

  /* ---------- Tương tác với phòng ---------- */
  const toast = (msg) => {
    const t = $('#toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 2600);
  };
  let lastHover;
  document.querySelectorAll('.room').forEach(el => {
    const r = el._room;
    el.addEventListener('mouseenter', () => {
      if (lastHover === el) return;
      lastHover = el;
      scheduleIdle();
      if (r.type === 'server') say('Đây là phòng máy của tôi — mọi VPS và worker đều chạy qua đây ⚡');
      else if (r.type === 'study') say(`Thư phòng! Chữ hôm nay là “${curHanzi[0]}” (${curHanzi[1]}) — nghĩa là “${curHanzi[2]}”.`);
      else say(`${r.title}: đội thợ đang làm, tiến độ ${r.progress || 0}% 🔨`);
    });
    const activate = (e) => {
      if (e && (e.ctrlKey || e.metaKey || e.shiftKey || e.button === 1)) return;
      e && e.preventDefault();
      if (r.type === 'construction') {
        el.classList.remove('shake', 'cheer'); el.getBoundingClientRect();
        el.classList.add('shake', 'cheer');
        setTimeout(() => el.classList.remove('cheer'), 1600);
        toast(pick(['🚧 Khu vực đang thi công — đội robot vẫy chào bạn!', '🔨 Phòng này chưa xong, quay lại sau nhé!', '👷 Hermes: “Đừng vào, gạch rơi đấy!”']));
        return;
      }
      zoomInto(el, r.url);
    };
    el.addEventListener('click', activate);
    el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') activate(e); });
  });

  const scene = $('#scene');
  function zoomInto(el, url) {
    const sr = scene.getBoundingClientRect(), rr = el.getBoundingClientRect();
    const s = Math.min(innerWidth / rr.width, innerHeight / rr.height) * .95;
    const cx = rr.left - sr.left + rr.width / 2, cy = rr.top - sr.top + rr.height / 2;
    scene.style.transformOrigin = '0 0';
    scene.style.transform = `translate(${innerWidth / 2 - sr.left - s * cx}px, ${innerHeight / 2 - sr.top - s * cy}px) scale(${s})`;
    say('Mời bạn vào! 🚪');
    setTimeout(() => {
      if (!url || url === '#') {
        toast('Phòng này chưa gắn link — sửa url trong config.js nhé');
        setTimeout(resetZoom, 1200);
        return;
      }
      $('#fade').classList.add('on');
      setTimeout(() => {
        let dest = url;
        try {
          const u = new URL(url, location.href);
          u.searchParams.set('theme', document.body.classList.contains('night') ? 'night' : 'day');
          dest = u.toString();
        } catch {}
        location.href = dest;
      }, 450);
    }, 950);
  }
  function resetZoom() { scene.style.transform = ''; $('#fade').classList.remove('on'); }
  addEventListener('pageshow', e => { if (e.persisted) resetZoom(); });

  /* ---------- Easter egg: gõ "hermes" ---------- */
  let keys = '';
  addEventListener('keydown', e => {
    if (e.key.length !== 1) return;
    keys = (keys + e.key.toLowerCase()).slice(-6);
    if (keys === 'hermes') party();
  });
  function party() {
    document.body.classList.add('party');
    say('Bạn gọi tôi à? Cả đội, NHẢY THÔI! 🎉');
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
})();
