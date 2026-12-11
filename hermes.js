(() => {
  const $ = s => document.querySelector(s);

  // Fallback snapshot when opened directly via file:// (where fetch('./stats.json') is blocked)
  const FALLBACK_STATS = {
    updated_at: new Date().toISOString(),
    status: 'online',
    uptime_days: 42,
    cpu_percent: 14,
    mem_percent: 38,
    ping_ms: 18,
    coffees_base: 28,
    rooms: [
      { id: 'home-hub', name: 'Home Hub (Ngôi Nhà)', floor: 'ALL', status: 'online', stack: ['HTML5', 'SVG Animation', 'Vanilla JS', 'Nginx Alpine'], note: 'Trang chủ điều hướng, ~60 KB tĩnh, 0 MB RAM thêm.' },
      { id: 'study', name: 'Thư Phòng 书房', floor: '1F', status: 'online', url: '/hsk', stack: ['React 18', 'TypeScript', 'Tailwind CSS', 'TTS Audio', 'SM-2 SRS'], note: 'App học tiếng Trung HSK phong cách Thư Phòng giấy xuyến & đèn lồng.' },
      { id: 'hermes', name: 'Phòng Máy · Hermes', floor: 'B1', status: 'online', stack: ['Hermes Agent', 'VPS Manager', 'Worker Orchestrator'], note: 'Trạm điều phối VPS và chỉ huy đội robot worker xây dự án mới.' },
      { id: 'room-3', name: 'Phòng #3 (Đang thi công)', floor: '2F', status: 'building', stack: ['Đang thiết kế kiến trúc'], note: 'Dự án tiếp theo đang được đội worker của Hermes dựng khung.' }
    ],
    workers: [
      { id: 'worker-1', role: 'Thợ xây chính', color: '#f59e0b', task: 'Thi công khung sườn Phòng #3', progress: 35, state: 'active' },
      { id: 'worker-2', role: 'Kỹ sư Triển khai', color: '#34d399', task: 'Đã deploy bản nâng cấp Thư Phòng & Home Hub', progress: 100, state: 'done' },
      { id: 'worker-3', role: 'Tuần tra VPS', color: '#60a5fa', task: 'Giám sát uptime, backup snapshot & SSL', progress: 82, state: 'active' }
    ],
    changelog: [
      { date: '11/12', tag: 'B1', text: 'Mở cửa khu tham quan Phòng Máy · Hermes (Kính quan sát & Hòm thư có cánh).' },
      { date: '10/12', tag: '1F', text: 'Nâng cấp Thư Phòng (/hsk): tủ thẻ gỗ, thân trúc, mèo ngủ, cuộn thư pháp.' },
      { date: '10/12', tag: 'ALL', text: 'Khởi công Home Hub lên VPS bằng Docker & Nginx.' }
    ]
  };

  let data = FALLBACK_STATS;
  let activeRoomId = 'home-hub';

  // Render Hermes avatar & standing figure reusing art.js
  if (window.Art && window.Art.avatar) {
    $('#hermesAvatar').innerHTML = window.Art.avatar();
    $('#hermesGuard').innerHTML = `<svg viewBox="-45 -118 90 124">
      <ellipse cx="0" cy="0" rx="22" ry="4" fill="#000" opacity=".4"/>
      <path d="M-16 -70 L16 -70 L24 -18 L-24 -18 Z" fill="#2563eb"/>
      <rect x="-9" y="-30" width="6" height="27" rx="2" fill="#e0b088"/>
      <rect x="3" y="-30" width="6" height="27" rx="2" fill="#e0b088"/>
      <path d="M-15 -72 Q0 -78 15 -72 L19 -28 Q0 -22 -19 -28 Z" fill="#f3f6ff"/>
      <rect x="-17" y="-50" width="34" height="5" rx="1" fill="#f5b301"/>
      <circle cx="0" cy="-86" r="12" fill="#f1c896"/>
      <circle cx="-4" cy="-87" r="1.7" fill="#1f2937"/><circle cx="4" cy="-87" r="1.7" fill="#1f2937"/>
      <path d="M-4 -81 q4 3.5 8 0" stroke="#7a3e1d" stroke-width="1.4" fill="none"/>
      <path d="M-15 -97 q-13 -12 -22 -5 q6 0 8 4 q-6 1 -6 5 q8 -3 20 -1z" fill="#fff"/>
      <path d="M15 -97 q13 -12 22 -5 q-6 0 -8 4 q6 1 6 5 q-8 -3 -20 -1z" fill="#fff"/>
      <path d="M-16 -93 Q0 -112 16 -93 Z" fill="#f5b301"/>
      <ellipse cx="0" cy="-93" rx="19" ry="3.2" fill="#d99a00"/>
    </svg>`;
  }

  function toast(msg) {
    const el = $('#toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.remove('show'), 2800);
  }

  function renderMetrics() {
    $('#kpiUptime').textContent = `${data.uptime_days}d`;
    $('#kpiPing').textContent = `${data.ping_ms}ms`;
    $('#cpuVal').textContent = `${data.cpu_percent}%`;
    $('#memVal').textContent = `${data.mem_percent}%`;
    $('#cpuBar').style.width = `${Math.min(100, data.cpu_percent)}%`;
    $('#memBar').style.width = `${Math.min(100, data.mem_percent)}%`;

    $('#roomStatusList').innerHTML = data.rooms.map(r => `
      <div class="room-row">
        <span><i class="dot ${r.status}"></i>${r.name}</span>
        ${r.url ? `<a href="${r.url}">Mở phòng →</a>` : `<span class="mono-meta">${r.status === 'online' ? 'OK' : 'WIP'}</span>`}
      </div>
    `).join('');
  }

  function selectRoom(id) {
    activeRoomId = id;
    const room = data.rooms.find(r => r.id === id) || data.rooms[0];
    document.querySelectorAll('.rack-card').forEach(el => {
      el.classList.toggle('active', el.dataset.id === room.id);
    });
    $('#bpFloor').textContent = room.floor;
    $('#bpName').textContent = room.name;
    const st = $('#bpStatus');
    st.textContent = room.status === 'online' ? 'ONLINE' : 'ĐANG THI CÔNG';
    st.className = `bp-status ${room.status === 'online' ? '' : 'building'}`;
    $('#bpNote').textContent = room.note;
    $('#bpStack').innerHTML = (room.stack || []).map(s => `<span class="bp-chip">${s}</span>`).join('');
  }

  function renderRacks() {
    const ledPalette = ['#22c55e', '#38bdf8', '#f5b301'];
    $('#rackRow').innerHTML = data.rooms.map((r, idx) => {
      const units = [0, 1, 2, 3, 4].map(u => {
        const c1 = r.status === 'online' ? ledPalette[(idx + u) % 2] : '#f5b301';
        const c2 = ledPalette[(idx + u + 1) % 3];
        return `<div class="rack-u">
          <span class="rack-led" style="background:${c1};animation-delay:-${(u * 0.35 + idx * 0.2).toFixed(2)}s"></span>
          <span class="rack-led" style="background:${c2};animation-delay:-${(u * 0.5).toFixed(2)}s"></span>
        </div>`;
      }).join('');
      return `<button type="button" class="rack-card" data-id="${r.id}">
        <div class="rack-units">${units}</div>
        <span class="rack-label">${r.name}</span>
        <span class="rack-floor">${r.floor}</span>
      </button>`;
    }).join('');

    document.querySelectorAll('.rack-card').forEach(btn => {
      btn.addEventListener('click', () => selectRoom(btn.dataset.id));
    });
    selectRoom(activeRoomId);
  }

  function renderWorkers() {
    $('#workerList').innerHTML = data.workers.map(w => `
      <div class="worker-card">
        <div class="worker-bot">
          <svg viewBox="-16 -54 32 56" width="34" height="40">
            <rect x="-10" y="-26" width="20" height="19" rx="4" fill="${w.color}"/>
            <rect x="-8" y="-39" width="16" height="13" rx="4" fill="#e5e7eb"/>
            <rect x="-5.5" y="-35.5" width="11" height="4.5" rx="2" fill="#0f172a"/>
            <circle cx="-2.5" cy="-33.2" r="1.2" fill="#38bdf8"/>
            <circle cx="2.5" cy="-33.2" r="1.2" fill="#38bdf8"/>
            <path d="M-10 -38 Q0 -50 10 -38 Z" fill="#facc15"/>
          </svg>
        </div>
        <div class="worker-info">
          <div class="worker-top">
            <strong>${w.id}</strong>
            <span class="worker-role">${w.role} · ${w.progress}%</span>
          </div>
          <p class="worker-task">${w.task}</p>
          <div class="w-bar"><i style="width:${w.progress}%;background:${w.color}"></i></div>
        </div>
      </div>
    `).join('');
  }

  function renderChangelog() {
    $('#changelogList').innerHTML = data.changelog.map(c => `
      <li>
        <span class="tl-date">${c.date}</span>
        <span class="tl-tag">${c.tag}</span>
        <span>${c.text}</span>
      </li>
    `).join('');
  }

  /* ---------- Coffee Boost ---------- */
  const COFFEE_KEY = 'hermes-coffee-extra';
  let extraCoffee = Number(localStorage.getItem(COFFEE_KEY) || 0);
  function updateCoffeeUI() {
    $('#coffeeCount').textContent = (data.coffees_base || 0) + extraCoffee;
  }
  function giveCoffee() {
    extraCoffee += 1;
    localStorage.setItem(COFFEE_KEY, String(extraCoffee));
    updateCoffeeUI();
    $('#hermesGuard').classList.add('cheer');
    document.querySelectorAll('.worker-card').forEach(c => c.classList.add('cheer'));
    $('#workerMood').textContent = 'Đội worker vừa được tiếp cà phê! ☕⚡';
    toast('☕ Cảm ơn bạn! Đội robot worker vừa tăng tốc!');
    setTimeout(() => {
      $('#hermesGuard').classList.remove('cheer');
      document.querySelectorAll('.worker-card').forEach(c => c.classList.remove('cheer'));
      $('#workerMood').textContent = 'Đang làm việc chăm chỉ';
    }, 1800);
  }
  $('#btnCoffee').addEventListener('click', giveCoffee);

  /* ---------- Read-only Receptionist Terminal ---------- */
  const termOut = $('#termOut');
  function printLine(text, cls = '') {
    const div = document.createElement('div');
    div.className = `term-line ${cls}`;
    div.textContent = text;
    termOut.appendChild(div);
    termOut.scrollTop = termOut.scrollHeight;
  }

  function runCommand(raw) {
    const cmd = raw.trim().toLowerCase();
    if (!cmd) return;
    printLine(`guest@hermes:~$ ${raw.trim()}`, 'cmd');

    if (cmd === 'help') {
      printLine('Các lệnh an toàn (chỉ đọc):\n  whoami   — Giới thiệu về Hermes\n  ls       — Danh sách các phòng trong ngôi nhà\n  status   — Nhịp tim VPS (uptime, CPU, RAM)\n  workers  — Đội robot đang làm gì\n  coffee   — Mời cà phê đội worker ☕\n  clear    — Xóa màn hình');
    } else if (cmd === 'whoami') {
      printLine('Hermes ⚡ — Agent quản lý VPS & đốc công của ngôi nhà này. Tôi điều phối đội worker xây từng căn phòng mới cho chủ nhà.');
    } else if (cmd === 'ls' || cmd === 'ls rooms') {
      data.rooms.forEach(r => printLine(`  [${r.floor}] ${r.name} — ${r.status.toUpperCase()}`));
    } else if (cmd === 'status') {
      printLine(`VPS ONLINE · Uptime ${data.uptime_days} ngày · CPU ${data.cpu_percent}% · RAM ${data.mem_percent}% · Ping ${data.ping_ms}ms`);
    } else if (cmd === 'workers') {
      data.workers.forEach(w => printLine(`  ${w.id} (${w.role}): ${w.task} [${w.progress}%]`));
    } else if (cmd === 'coffee') {
      giveCoffee();
      printLine('☕ Đã pha 1 ly cà phê cho đội worker! Cảm ơn bạn!');
    } else if (cmd === 'clear') {
      termOut.innerHTML = '';
    } else {
      printLine(`Lệnh "${raw.trim()}" không nằm trong danh sách chỉ đọc. Gõ "help" để xem các lệnh hỗ trợ.`, 'warn');
    }
  }

  printLine('Chào mừng tới Phòng Máy B1! Gõ "help" hoặc bấm các câu hỏi phía trên.');
  $('#termForm').addEventListener('submit', e => {
    e.preventDefault();
    const input = $('#termInput');
    runCommand(input.value);
    input.value = '';
  });
  $('#faqChips').addEventListener('click', e => {
    const btn = e.target.closest('button[data-cmd]');
    if (btn) runCommand(btn.dataset.cmd);
  });

  /* ---------- Winged Mailbox (Local persistence + ready for webhook) ---------- */
  const MAIL_KEY = 'hermes-guest-mails';
  function loadMails() {
    try { return JSON.parse(localStorage.getItem(MAIL_KEY) || '[]'); } catch { return []; }
  }
  function renderMails() {
    const list = loadMails();
    const container = $('#sentList');
    if (!list.length) { container.innerHTML = ''; return; }
    container.innerHTML = list.slice(0, 4).map(m => `
      <div class="sent-item">
        <strong>${m.tag} ${m.name}</strong> · <span class="hint">${m.time}</span>
        <div>${m.body}</div>
      </div>
    `).join('');
  }
  $('#mailForm').addEventListener('submit', e => {
    e.preventDefault();
    const name = ($('#mailName').value || 'Khách ghé thăm').trim();
    const type = $('#mailType').value;
    const body = $('#mailBody').value.trim();
    if (!body) return;
    const tag = type === 'idea' ? '💡' : type === 'bug' ? '🐞' : '👋';
    const d = new Date();
    const time = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    const list = loadMails();
    list.unshift({ name, tag, body, time });
    localStorage.setItem(MAIL_KEY, JSON.stringify(list.slice(0, 10)));
    $('#mailBody').value = '';
    renderMails();
    toast('🪽 Hòm thư có cánh đã nhận lời nhắn của bạn!');
  });
  renderMails();

  /* ---------- Admin Key Modal ---------- */
  const modal = $('#adminModal');
  $('#btnAdmin').addEventListener('click', () => { modal.hidden = false; });
  $('#closeAdmin').addEventListener('click', () => { modal.hidden = true; });
  $('#closeAdminBtn').addEventListener('click', () => { modal.hidden = true; });
  modal.addEventListener('click', e => { if (e.target === modal) modal.hidden = true; });

  /* ---------- Load live stats.json (with graceful fallback) ---------- */
  async function loadStats() {
    try {
      const res = await fetch('./stats.json', { cache: 'no-store' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      data = await res.json();
      $('#syncLabel').textContent = 'stats.json · live';
    } catch {
      data = FALLBACK_STATS;
      $('#syncLabel').textContent = 'chế độ xem trước';
    }
    renderMetrics();
    renderRacks();
    renderWorkers();
    renderChangelog();
    updateCoffeeUI();
  }

  loadStats();
})();
