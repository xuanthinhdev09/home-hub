/* Toàn bộ hình vẽ SVG của ngôi nhà */
window.Art = (() => {
  const r = (a, b) => a + Math.random() * (b - a);
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const f = n => +n.toFixed(1);

  /* ---------- Robot thợ xây ---------- */
  function bot({ color = '#f59e0b', carry = false, hammer = false } = {}) {
    return `<g class="bot">
      <ellipse cx="0" cy="0" rx="12" ry="2.5" fill="#000" opacity=".25"/>
      <rect class="leg leg-a" x="-7" y="-9" width="5" height="9" rx="1.5" fill="#374151"/>
      <rect class="leg leg-b" x="2" y="-9" width="5" height="9" rx="1.5" fill="#374151"/>
      <rect x="-11" y="-29" width="22" height="21" rx="5" fill="${color}"/>
      <rect x="-6" y="-24" width="12" height="8" rx="2" fill="#0000001f"/>
      <circle class="blink" cx="0" cy="-20" r="1.6" fill="#22c55e"/>
      <rect x="-9" y="-43" width="18" height="15" rx="5" fill="#e5e7eb"/>
      <rect x="-6.5" y="-39" width="13" height="5.5" rx="2.5" fill="#0f172a"/>
      <circle class="eye" cx="-3" cy="-36.2" r="1.3" fill="#38bdf8"/>
      <circle class="eye" cx="3" cy="-36.2" r="1.3" fill="#38bdf8"/>
      <path d="M-11 -42 Q0 -55 11 -42 Z" fill="#facc15"/>
      <rect x="-13" y="-43.5" width="26" height="3" rx="1.5" fill="#eab308"/>
      ${carry ? `<path d="M6 -20 L12 -22" stroke="#9ca3af" stroke-width="3" stroke-linecap="round"/>
        <rect x="9" y="-28" width="14" height="7" rx="1" fill="#c2410c" stroke="#7c2d12" stroke-width="1"/>` : ''}
      ${hammer ? `<g class="hammer-arm">
        <path d="M9 -22 L19 -29" stroke="#9ca3af" stroke-width="3.5" stroke-linecap="round"/>
        <path d="M19 -29 L23 -39" stroke="#92400e" stroke-width="2.5" stroke-linecap="round"/>
        <rect x="18" y="-44" width="11" height="5" rx="1" fill="#6b7280"/></g>` : ''}
    </g>`;
  }
  const sparks = (x, y) => [[7, -8], [11, 2], [3, -13], [13, -5]].map(([sx, sy], k) =>
    `<circle class="spark" cx="${x}" cy="${y}" r="1.5" fill="${k % 2 ? '#fde047' : '#fb923c'}" style="--sx:${sx}px;--sy:${sy}px"/>`).join('');

  /* ---------- Hermes ---------- */
  function hermesHead() {
    return `<rect x="-4" y="-76" width="8" height="6" fill="#e0b088"/>
      <circle cx="0" cy="-86" r="12" fill="#f1c896"/>
      <circle cx="-11" cy="-84" r="3.5" fill="#6b3e1f"/><circle cx="11" cy="-84" r="3.5" fill="#6b3e1f"/>
      <circle class="eye" cx="-4" cy="-87" r="1.7" fill="#1f2937"/>
      <circle class="eye" cx="4" cy="-87" r="1.7" fill="#1f2937"/>
      <circle cx="-7" cy="-82" r="2" fill="#f9a8a8" opacity=".7"/><circle cx="7" cy="-82" r="2" fill="#f9a8a8" opacity=".7"/>
      <path d="M-4 -81 q4 3.5 8 0" stroke="#7a3e1d" stroke-width="1.4" fill="none" stroke-linecap="round"/>
      <path class="wing-l" d="M-15 -97 q-13 -12 -22 -5 q6 0 8 4 q-6 1 -6 5 q8 -3 20 -1z" fill="#fff" stroke="#cbd5e1" stroke-width=".8"/>
      <path class="wing-r" d="M15 -97 q13 -12 22 -5 q-6 0 -8 4 q6 1 6 5 q-8 -3 -20 -1z" fill="#fff" stroke="#cbd5e1" stroke-width=".8"/>
      <path d="M-16 -93 Q0 -112 16 -93 Z" fill="#f5b301"/>
      <ellipse cx="0" cy="-93" rx="19" ry="3.2" fill="#d99a00"/>`;
  }
  function hermes() {
    return `<g class="hermes-bob">
      <ellipse cx="0" cy="0" rx="22" ry="4" fill="#000" opacity=".35"/>
      <path d="M-16 -70 L16 -70 L25 -20 L-25 -20 Z" fill="#2563eb"/>
      <rect x="-9" y="-31" width="6" height="28" rx="2" fill="#e0b088"/>
      <rect x="3" y="-31" width="6" height="28" rx="2" fill="#e0b088"/>
      <rect x="-11" y="-4" width="10" height="4" rx="1.5" fill="#b7791f"/>
      <rect x="1" y="-4" width="10" height="4" rx="1.5" fill="#b7791f"/>
      <path class="wing-l" d="M-10 -9 q-9 -7 -14 0 q6 -1 14 2z" fill="#fff" stroke="#cbd5e1" stroke-width=".6"/>
      <path class="wing-r" d="M10 -9 q9 -7 14 0 q-6 -1 -14 2z" fill="#fff" stroke="#cbd5e1" stroke-width=".6"/>
      <path d="M-15 -72 Q0 -78 15 -72 L19 -28 Q0 -22 -19 -28 Z" fill="#f3f6ff"/>
      <path d="M-15 -72 L15 -72 L0 -60 Z" fill="#dbe4ff"/>
      <rect x="-17" y="-50" width="34" height="5" rx="1" fill="#f5b301"/>
      <path d="M-14 -66 L-27 -46" stroke="#e0b088" stroke-width="6" stroke-linecap="round"/>
      <line x1="-29" y1="-100" x2="-29" y2="-6" stroke="#f5b301" stroke-width="3" stroke-linecap="round"/>
      <circle cx="-29" cy="-102" r="4" fill="#fcd34d"/>
      <path d="M-29 -96 q-8 -6 -12 -2 q5 1 12 5z M-29 -96 q8 -6 12 -2 q-5 1 -12 5z" fill="#fff"/>
      <path d="M-29 -88 q7 4 0 9 q-7 5 0 10 q7 5 0 10" stroke="#22c55e" stroke-width="2" fill="none"/>
      <path d="M-29 -88 q-7 4 0 9 q7 5 0 10 q-7 5 0 10" stroke="#16a34a" stroke-width="2" fill="none"/>
      <circle cx="-27" cy="-46" r="3.5" fill="#e0b088"/>
      <g class="arm-wave"><path d="M14 -66 L26 -46" stroke="#e0b088" stroke-width="6" stroke-linecap="round"/><circle cx="26" cy="-46" r="3.5" fill="#e0b088"/></g>
      ${hermesHead()}
    </g>`;
  }
  const avatar = () => `<svg viewBox="-40 -116 80 52">${hermesHead()}</svg>`;

  /* ---------- Phòng máy (Hermes) ---------- */
  function rack(x, y = 38, w = 55, h = 147) {
    let s = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="#0b0f17" stroke="#334155" stroke-width="2"/>`;
    for (let i = 0; i < 10; i++) {
      const uy = f(y + 7 + i * 13.8);
      s += `<rect x="${x + 5}" y="${uy}" width="${w - 10}" height="10" rx="1.5" fill="#111827" stroke="#1f2937"/>
            <rect x="${x + 26}" y="${f(uy + 3.5)}" width="${w - 36}" height="3" fill="#1f2937"/>`;
      for (let j = 0; j < 3; j++) {
        const c = pick(['#22c55e', '#22c55e', '#22c55e', '#38bdf8', '#38bdf8', '#f59e0b', '#ef4444']);
        s += `<circle class="led" cx="${x + 10 + j * 5}" cy="${f(uy + 5)}" r="1.6" fill="${c}" style="animation-duration:${f(r(.6, 2.4))}s;animation-delay:-${f(r(0, 2))}s"/>`;
      }
    }
    return s;
  }
  function server() {
    let grid = '', floor = '', logs = '';
    for (let x = 50; x < 600; x += 50) grid += `<line x1="${x}" y1="10" x2="${x}" y2="185"/>`;
    for (let k = -6; k <= 6; k++) floor += `<line x1="${300 + k * 50}" y1="185" x2="${300 + k * 90}" y2="220"/>`;
    for (let i = 0; i < 6; i++) logs += `<text class="log-line" x="174" y="${57 + i * 9.5}"></text>`;
    return `<svg class="art" viewBox="0 0 600 220" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="srvWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1c2538"/><stop offset="1" stop-color="#0f1522"/></linearGradient>
        <linearGradient id="srvBeam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7dd3fc" stop-opacity=".22"/><stop offset="1" stop-color="#7dd3fc" stop-opacity="0"/></linearGradient>
        <radialGradient id="srvScreen"><stop offset="0" stop-color="#22c55e" stop-opacity=".22"/><stop offset="1" stop-color="#22c55e" stop-opacity="0"/></radialGradient>
      </defs>
      <rect width="600" height="220" fill="url(#srvWall)"/>
      <g stroke="#ffffff0b">${grid}</g>
      <rect y="185" width="600" height="35" fill="#0a0f19"/>
      <g stroke="#1e293b">${floor}<line x1="0" y1="198" x2="600" y2="198"/><line x1="0" y1="211" x2="600" y2="211"/></g>
      <rect width="600" height="10" fill="#070b12"/>
      <path class="ceil-light" d="M170 13 L430 13 L520 185 L80 185 Z" fill="url(#srvBeam)"/>
      <rect x="170" y="10" width="260" height="3" rx="1.5" fill="#7dd3fc"/>
      ${rack(18)}${rack(80)}${rack(465)}${rack(527)}
      <path d="M135 175 C 150 196, 180 194, 200 186" stroke="#0ea5e9" stroke-width="2" fill="none" opacity=".55"/>
      <path d="M465 172 C 450 194, 430 194, 420 187" stroke="#a855f7" stroke-width="2" fill="none" opacity=".55"/>
      <ellipse cx="250" cy="70" rx="115" ry="62" fill="url(#srvScreen)"/>
      <rect x="165" y="30" width="170" height="82" rx="4" fill="#0f172a" stroke="#475569" stroke-width="2"/>
      <rect x="170" y="35" width="160" height="72" rx="2" fill="#020617"/>
      <text class="log-head" x="174" y="45">hermes@vps:~$ tail -f ops.log</text>
      ${logs}
      <rect x="245" y="112" width="10" height="28" fill="#334155"/>
      <rect x="155" y="140" width="190" height="6" rx="2" fill="#334155"/>
      <rect x="163" y="146" width="5" height="39" fill="#1e293b"/><rect x="332" y="146" width="5" height="39" fill="#1e293b"/>
      <rect x="215" y="134" width="62" height="6" rx="1.5" fill="#1e293b" stroke="#475569" stroke-width=".8"/>
      <rect x="305" y="127" width="11" height="13" rx="2" fill="#e11d48"/>
      <path d="M316 130 q5 0 5 4 q0 4 -5 4" stroke="#e11d48" stroke-width="2" fill="none"/>
      <path class="steam" d="M309 124 q-3 -5 0 -10 q3 -5 0 -10" stroke="#cbd5e1" stroke-width="1.3" fill="none"/>
      <path class="steam" style="animation-delay:-1.5s" d="M313 124 q-3 -5 0 -10 q3 -5 0 -10" stroke="#cbd5e1" stroke-width="1.3" fill="none"/>
      <g transform="translate(110,24)"><g class="drone">
        <line x1="-10" y1="-3" x2="10" y2="-3" stroke="#64748b" stroke-width="1.5"/>
        <rect class="prop" x="-14" y="-5" width="8" height="1.5" fill="#cbd5e1"/>
        <rect class="prop" x="6" y="-5" width="8" height="1.5" fill="#cbd5e1"/>
        <rect x="-6" y="-3" width="12" height="6" rx="2" fill="#94a3b8"/>
        <circle class="blink" cx="0" cy="0" r="1.3" fill="#22d3ee"/>
        <line x1="0" y1="3" x2="0" y2="7" stroke="#64748b"/>
        <rect x="-4" y="7" width="8" height="6" rx="1" fill="#f59e0b"/>
      </g></g>
      <g transform="translate(400,185)">${hermes()}</g>
    </svg>`;
  }

  /* ---------- Thư phòng (học tiếng Trung) ---------- */
  function lantern(x, len, delay) {
    const cy = 10 + len + 18;
    return `<g class="lantern" style="animation-delay:${delay}s">
      <line x1="${x}" y1="10" x2="${x}" y2="${10 + len}" stroke="#3d1e0f" stroke-width="1.5"/>
      <circle class="lantern-glow" cx="${x}" cy="${cy}" r="42" fill="url(#lanternGlow)"/>
      <rect x="${x - 8}" y="${10 + len}" width="16" height="4" rx="1" fill="#f5b301"/>
      <ellipse cx="${x}" cy="${cy}" rx="16" ry="15" fill="#d62828"/>
      <ellipse cx="${x}" cy="${cy}" rx="8" ry="15" fill="none" stroke="#9b1c1c" stroke-width="1.2"/>
      <line x1="${x}" y1="${cy - 15}" x2="${x}" y2="${cy + 15}" stroke="#9b1c1c" stroke-width="1.2"/>
      <rect x="${x - 8}" y="${cy + 13}" width="16" height="4" rx="1" fill="#f5b301"/>
      <path d="M${x - 3} ${cy + 17} v12 M${x} ${cy + 17} v14 M${x + 3} ${cy + 17} v12" stroke="#f5b301" stroke-width="1.2"/>
    </g>`;
  }
  function study() {
    const palette = ['#b91c1c', '#1e3a8a', '#065f46', '#a16207', '#7c2d12', '#334155', '#9d174d'];
    let books = '';
    [[44, 75], [79, 110], [114, 145], [149, 183]].forEach(([top, bot]) => {
      let x = 26;
      while (x < 106) {
        if (Math.random() < .1) { x += 5; continue; }
        const bw = r(5, 9), bh = r(16, bot - top - 3);
        if (x + bw > 109) break;
        books += `<rect x="${f(x)}" y="${f(bot - bh)}" width="${f(bw)}" height="${f(bh)}" fill="${pick(palette)}"/>`;
        x += bw + .8;
      }
    });
    return `<svg class="art" viewBox="0 0 600 220" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="stWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6e3c3"/><stop offset="1" stop-color="#e8c897"/></linearGradient>
        <radialGradient id="lanternGlow"><stop offset="0" stop-color="#ffb347" stop-opacity=".9"/><stop offset="1" stop-color="#ff7b00" stop-opacity="0"/></radialGradient>
        <clipPath id="moonClip"><circle cx="490" cy="88" r="50"/></clipPath>
      </defs>
      <rect width="600" height="220" fill="url(#stWall)"/>
      <rect y="150" width="600" height="35" fill="#8b4a2b"/>
      <rect y="148" width="600" height="4" fill="#5a2d17"/>
      <rect y="185" width="600" height="35" fill="#6b3a22"/>
      <g stroke="#5a2d17" stroke-width="1.5"><line x1="0" y1="197" x2="600" y2="197"/><line x1="0" y1="209" x2="600" y2="209"/>
        <line x1="80" y1="185" x2="80" y2="197"/><line x1="230" y1="185" x2="230" y2="197"/><line x1="400" y1="185" x2="400" y2="197"/>
        <line x1="150" y1="197" x2="150" y2="209"/><line x1="330" y1="197" x2="330" y2="209"/><line x1="520" y1="197" x2="520" y2="209"/></g>
      <rect width="600" height="10" fill="#5a2d17"/>
      <rect x="20" y="40" width="95" height="145" fill="#5a2d17"/>
      <rect x="25" y="44" width="85" height="139" fill="#3d1e0f"/>
      ${books}
      <g fill="#5a2d17"><rect x="20" y="75" width="95" height="4"/><rect x="20" y="110" width="95" height="4"/><rect x="20" y="145" width="95" height="4"/></g>
      <path d="M260 12 L214 24 M260 12 L306 24" stroke="#3d1e0f" stroke-width="1"/>
      <circle cx="260" cy="12" r="2" fill="#3d1e0f"/>
      <rect x="208" y="22" width="104" height="6" rx="3" fill="#5a2d17"/>
      <rect x="215" y="28" width="90" height="120" fill="#f8f1de" stroke="#e2d3ad"/>
      <g class="scrolltext">
        <text class="hanzi" x="260" y="96" text-anchor="middle">家</text>
        <text class="pinyin reveal" x="260" y="118" text-anchor="middle">jiā</text>
        <text class="meaning reveal" x="260" y="133" text-anchor="middle">nhà</text>
      </g>
      <rect x="289" y="134" width="9" height="9" fill="#c1121f" opacity=".85"/>
      <rect x="210" y="146" width="100" height="7" rx="3" fill="#5a2d17"/>
      ${lantern(160, 26, 0)}${lantern(368, 30, -1.7)}
      <circle class="win-sky" cx="490" cy="88" r="50"/>
      <g clip-path="url(#moonClip)">
        <circle class="win-moon" cx="515" cy="62" r="11" fill="#fef3c7"/>
        <path class="win-mtn" d="M436 140 L468 102 L488 120 L514 92 L548 140Z"/>
        <rect x="452" y="30" width="5" height="120" fill="#3f7d3a"/><rect x="451" y="62" width="7" height="2" fill="#2f5e2b"/><rect x="451" y="98" width="7" height="2" fill="#2f5e2b"/>
        <rect x="467" y="40" width="4" height="110" fill="#4d8f46"/><rect x="466" y="80" width="6" height="2" fill="#2f5e2b"/>
        <path d="M457 62 q14 -7 24 -2 q-12 5 -24 2z M457 98 q14 -7 22 -1 q-12 4 -22 1z M452 80 q-10 -6 -18 -1 q9 3 18 1z" fill="#4d9a47"/>
      </g>
      <g stroke="#5a2d17" stroke-width="3" clip-path="url(#moonClip)">
        <line x1="465" y1="30" x2="465" y2="140"/><line x1="490" y1="30" x2="490" y2="140"/><line x1="515" y1="30" x2="515" y2="140"/>
        <line x1="430" y1="63" x2="550" y2="63"/><line x1="430" y1="88" x2="550" y2="88"/><line x1="430" y1="113" x2="550" y2="113"/>
      </g>
      <circle cx="490" cy="88" r="50" fill="none" stroke="#5a2d17" stroke-width="8"/>
      <circle cx="490" cy="88" r="56" fill="none" stroke="#3d1e0f" stroke-width="2"/>
      <rect x="330" y="158" width="110" height="7" rx="2" fill="#7c2d12"/>
      <rect x="338" y="165" width="6" height="20" fill="#5a2d17"/><rect x="426" y="165" width="6" height="20" fill="#5a2d17"/>
      <path d="M351 141 q-10 2 -8 10 q2 5 8 3" stroke="#6aa58b" stroke-width="3" fill="none"/>
      <path d="M378 146 q10 -2 12 -12 l3 1 q-2 14 -13 16z" fill="#7fb69e"/>
      <ellipse cx="365" cy="147" rx="15" ry="11" fill="#7fb69e"/>
      <ellipse cx="365" cy="136" rx="8" ry="3" fill="#6aa58b"/><circle cx="365" cy="132" r="2.5" fill="#6aa58b"/>
      <rect x="398" y="150" width="9" height="8" rx="2" fill="#f8fafc"/><rect x="412" y="150" width="9" height="8" rx="2" fill="#f8fafc"/>
      <path class="steam" d="M391 129 q-3 -5 0 -10 q3 -5 0 -10" stroke="#fff" stroke-width="1.5" fill="none"/>
      <path class="steam" style="animation-delay:-1.2s" d="M402 147 q-3 -5 0 -10 q3 -5 0 -10" stroke="#fff" stroke-width="1.3" fill="none"/>
      <path class="steam" style="animation-delay:-2.2s" d="M395 128 q-3 -5 0 -10 q3 -5 0 -10" stroke="#fff" stroke-width="1.3" fill="none"/>
      <path class="cat-tail" d="M491 181 q15 0 14 -14" stroke="#f59e0b" stroke-width="5" fill="none" stroke-linecap="round"/>
      <ellipse cx="470" cy="178" rx="22" ry="8.5" fill="#f59e0b"/>
      <path d="M465 170 q2 8 0 16 M474 170 q2 8 0 16" stroke="#d97706" stroke-width="2" fill="none"/>
      <path d="M444 170 l2 -8 l5 6z M452 168 l4 -7 l3 8z" fill="#f59e0b"/>
      <circle cx="450" cy="176" r="8.5" fill="#f59e0b"/>
      <path d="M445 176 q2 1.5 4 0 M452 176 q2 1.5 4 0" stroke="#7c2d12" stroke-width="1.1" fill="none"/>
      <text class="zzz" x="438" y="162">z</text><text class="zzz" style="animation-delay:-1.5s" x="432" y="160">z</text>
      <rect x="545" y="170" width="40" height="15" rx="2" fill="#1e3a8a"/><rect x="541" y="167" width="48" height="5" rx="1" fill="#1e40af"/>
      <path d="M565 167 q-3 -20 8 -35 q-12 8 -16 -6" stroke="#5a2d17" stroke-width="4" fill="none" stroke-linecap="round"/>
      <g fill="#2f6b3a"><ellipse cx="575" cy="130" rx="18" ry="9"/><ellipse cx="553" cy="124" rx="13" ry="7"/><ellipse cx="566" cy="117" rx="12" ry="6" fill="#3d8a4a"/></g>
    </svg>`;
  }

  /* ---------- Astra TOEIC ---------- */
  function toeic() {
    const colors = ['#e67852', '#108780', '#edb640', '#305377', '#83c9ad'];
    const shelves = [77, 146, 181].map((y, row) => {
      const books = Array.from({ length: 10 }, (_, j) => {
        const h = 20 + (j * 7 + row * 3) % 12;
        return `<g transform="translate(${37 + j * 9} ${-h})">
          <rect width="8" height="${h}" rx="1" fill="${colors[(j + row) % 5]}"/>
          <path d="M1 4h6M1 ${h - 4}h6" stroke="#fff1bc"/></g>`;
      }).join('');
      return `<g transform="translate(0 ${y})">${books}<path d="M28 0h108" stroke="#d89553" stroke-width="5"/></g>`;
    }).join('');
    const bars = [10, 19, 29, 17, 32, 24, 14, 26, 12].map((h, j) =>
      `<rect class="toeic-bar" x="${210 + j * 7}" y="${80 - h / 2}" width="4" height="${h}" rx="2" style="animation-delay:-${j * .13}s"/>`).join('');
    const words = ['journey', 'airport', 'ticket', 'luggage', 'boarding', 'arrival'];
    const vocabulary = words.map((word, i) =>
      `<text class="toeic-word" x="490" y="77" style="animation-delay:${i * 10}s">${word}</text>`).join('');
    const cards = [['arrive', 'depart'], ['early', 'late']].map(([front, back], i) =>
      `<g transform="translate(${451 + i * 78} 100) rotate(${i ? 5 : -5})">
        <rect x="-34" y="-11" width="68" height="28" rx="4" fill="#073839"/>
        <g class="toeic-card" style="--delay:${-i * 2}s">
          <rect x="-34" y="-14" width="68" height="28" rx="4" fill="${i ? '#bff8e4' : '#ffe696'}"/>
          <text y="6">${front}</text><text y="6">${back}</text>
        </g>
        <circle cy="-12" r="3.5" fill="#ef7045"/>
      </g>`).join('');
    const notes = [155, 181, 167].map((x, i) =>
      `<g transform="translate(${x} 76)">
        <path class="toeic-note" style="animation-delay:${-i * .8}s" fill="${i === 1 ? '#fff6a5' : '#105764'}"
          d="M0 0v-17l10 4v5l-6-3V0a6 5 0 1 1-4-4z"/>
      </g>`).join('');
    return `<svg class="art" viewBox="0 0 600 220" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="toeicWall" x2="0" y2="1"><stop stop-color="#65c8bb"/><stop offset="1" stop-color="#e1f4cd"/></linearGradient>
        <linearGradient id="toeicLight" x2="0" y2="1"><stop stop-color="#fff5a2"/><stop offset="1" stop-color="#fffac6" stop-opacity=".2"/></linearGradient>
        <radialGradient id="toeicGlow"><stop stop-color="#fffdd5"/><stop offset="1" stop-color="#ffdf68" stop-opacity="0"/></radialGradient>
        <pattern id="toeicPanels" width="24" height="40" patternUnits="userSpaceOnUse">
          <path stroke="#093e42" stroke-width="2" d="M1 0v40"/><path stroke="#327f72" d="M3 0v40"/>
        </pattern>
      </defs>
      <rect width="600" height="220" fill="url(#toeicWall)"/>
      <path fill="#146460" d="M0 0h600v10H0zM0 144h600v41H0z"/>
      <rect y="148" width="600" height="37" fill="url(#toeicPanels)"/>
      <path stroke="#093e42" stroke-width="4" d="M0 145h600M0 183h600"/>
      <path stroke="#ffc867" stroke-width="2" d="M0 10h600M0 148h600"/>
      <path fill="#98603e" d="M0 185h600v35H0z"/>
      <path stroke="#65402e" stroke-width="2" d="M0 197h600M0 210h600M75 185v12m95 0v13m160-25v12m96 0v13m90-25v12"/>
      <ellipse cx="288" cy="193" rx="150" ry="15" fill="#17837a" stroke="#ffce69" stroke-width="3"/>
      <ellipse cx="288" cy="193" rx="138" ry="10" fill="none" stroke="#81d3ae" stroke-dasharray="6 4"/>
      <path fill="#113837" opacity=".23" d="M31 40h111v148H31zM407 26h177v106H407zM154 148h263v20H154z"/>
      <ellipse cx="85" cy="186" rx="67" ry="5" fill="#462918" opacity=".45"/>
      <rect x="22" y="26" width="120" height="9" rx="3" fill="#86452a"/>
      <path stroke="#f8ae55" stroke-width="3" d="M23 27h118"/>
      <rect x="31" y="35" width="102" height="147" rx="3" fill="#493432" stroke="#865135" stroke-width="8"/>
      ${shelves}
      <g text-anchor="middle" font-weight="800" font-size="12">
        <rect x="37" y="82" width="86" height="15" rx="3" fill="#ffce65"/>
        <text x="80" y="94" fill="#493432">ENGLISH</text>
        <rect x="43" y="98" width="84" height="15" rx="3" fill="#248783"/>
        <text x="85" y="110" fill="white">GRAMMAR</text>
        <rect x="405" y="22" width="170" height="101" rx="6" fill="#104e4b" stroke="#95552e" stroke-width="9"/>
        <rect x="405" y="22" width="170" height="101" rx="5" fill="none" stroke="#ffce76" stroke-width="2"/>
        <text x="490" y="43" fill="#ffdc79" font-size="16">VOCABULARY</text>
        <path stroke="#83c9ad" d="M422 49h136"/>
        <g fill="#fffce2" font-size="27" font-style="italic">${vocabulary}</g>
        <g fill="#143d40" font-size="15">${cards}</g>
      </g>
      <path stroke="#945531" stroke-width="6" stroke-linecap="round" d="M420 127h145"/>
      <path stroke="ivory" stroke-width="4" d="M535 122h17"/>
      <path d="M161 145v42h14v-26h222v26h14v-42" fill="#72402d"/>
      <rect x="148" y="139" width="276" height="12" rx="4" fill="#b46939"/>
      <rect x="148" y="137" width="276" height="6" rx="3" fill="#ffbc66"/>
      <!-- Reading light -->
      <path d="M378 136l-13-56-35-8" fill="none" stroke="#174649" stroke-width="7" stroke-linejoin="round"/>
      <circle cx="365" cy="80" r="5" fill="#ffc756"/>
      <path fill="#175558" d="M357 137q2-14 40 0z"/>
      <path fill="url(#toeicLight)" d="M295 83l38 14-8 40h-111z"/>
      <ellipse class="toeic-glow" cx="301" cy="100" rx="70" ry="53" fill="url(#toeicGlow)"/>
      <g transform="rotate(24 316 86)">
        <circle cx="316" cy="90" r="9" fill="#fffac1"/>
        <path d="M293 91q4-26 23-26t23 26z" fill="#f3a528" stroke="#ac602a" stroke-width="2"/>
        <path stroke="#ffe081" stroke-width="4" d="M292 91h48"/>
      </g>
      <!-- Open book -->
      <path fill="#166366" d="M221 126h113l6 13H215z"/>
      <path fill="#fff8d8" d="M277 136q-23-8-58-2l10-20q28-6 48 3 21-9 48-3l10 20q-35-6-58 2"/>
      <path stroke="#c3a97b" fill="none" stroke-width="2" d="M277 118v17m-42-16h32m-35 5h30m25-5h32m-32 5h25"/>
      <path class="toeic-page" fill="#fffef0" stroke="#e8cb93" d="M277 135v-18q22-10 48-7l9 23q-35-7-57 2"/>
      <!-- Listening station -->
      <rect x="200" y="58" width="80" height="46" rx="10" fill="#093e42" stroke="#f9ce79" stroke-width="3"/>
      <g fill="#ffdb70">${bars}</g>
      ${notes}
      <ellipse cx="179" cy="137" rx="31" ry="4" fill="#683e28" opacity=".55"/>
      <g class="toeic-headphones">
      <path d="M156 121v-12a23 23 0 0 1 46 0v12" fill="none" stroke="#193747" stroke-width="9"/>
      <path d="M156 111a23 23 0 0 1 46 0" fill="none" stroke="#ffbb42" stroke-width="4"/>
      <g fill="#ffbb42" stroke="#203c45" stroke-width="4">
        <rect x="149" y="111" width="17" height="24" rx="7"/><rect x="192" y="111" width="17" height="24" rx="7"/>
      </g>
      <path stroke="#fff1a7" stroke-width="3" d="M155 118v9m43-9v9"/>
      </g>
      <!-- Owl perched on a stack of dictionaries -->
      <ellipse cx="472" cy="185" rx="51" ry="5" fill="#412920" opacity=".5"/>
      <rect x="431" y="174" width="83" height="11" rx="3" fill="#df7148"/>
      <path stroke="#fff0bd" stroke-width="5" d="M437 179h74"/>
      <g transform="translate(472 151)">
        <path fill="#083f49" d="M-23-23l12 6q11-4 22 0l12-6-2 16q9 31-21 31T-21-7z"/>
        <ellipse cy="10" rx="16" ry="12" fill="#ffefb5"/>
        <path d="M-9 10l3 3 3-3m6 0 3 3 3-3M-3 15l3 3 3-3" stroke="#d7973e" stroke-width="2" fill="none"/>
        ${[-1, 1].map(side => `<g transform="scale(${side} 1)">
          <path class="toeic-wing" fill="#209e94" stroke="#083f49" stroke-width="2" d="M18 1q14-3 13 19-16-3-13-19"/>
          <circle cx="10" cy="-4" r="11" fill="#fffbee" stroke="#ffbd40" stroke-width="3"/>
          <g class="toeic-eye"><circle cx="10" cy="-4" r="6" fill="#142d39"/><circle cx="8" cy="-6" r="2" fill="white"/></g>
          <ellipse cx="10" cy="22" rx="6" ry="3" fill="#ffbd40"/>
        </g>`).join('')}
        <path fill="#ffad25" d="M-5 3l5-3 5 3-5 6z"/>
      </g>
      <g transform="translate(168 36) scale(.8)">
      <path fill="#167364" d="M480 153q-38-2-36-25 23-3 36 25-16-30 4-36 12 13 0 34 9-27 30-23-3 20-34 25"/>
      <path fill="#ffbd56" d="M461 150h42l-6 35h-30z"/>
      <rect x="458" y="148" width="48" height="8" rx="3" fill="#ffdc88"/>
      </g>
    </svg>`;
  }

  /* ---------- Phòng đang thi công ---------- */
  function construction(w, i) {
    const v = i % 2, id = 'c' + i;
    const brick = `M0 185 V${70 + v * 20} H${w * .12} V${82 + v * 20} H${w * .24} V${94 + v * 15} H${w * .36} V${108 + v * 10} H${w * .48} V130 H${w * .6} V185 Z`;
    const dist = Math.max(60, w - 170);
    const walkerY = v === 0 ? 185 : 118;
    const hb = v === 0 ? [Math.round(w * .42), 118] : [90, 185];
    const bx = w * .62;
    return `<svg class="art" viewBox="0 0 ${w} 220" preserveAspectRatio="xMidYMid slice">
      <defs>
        <pattern id="brick${id}" width="24" height="12" patternUnits="userSpaceOnUse"><rect width="24" height="12" fill="#b5543a"/><path d="M0 0H24M0 6H24M12 0V6M0 6V12M24 6V12" stroke="#8a3b26" stroke-width="1"/></pattern>
        <pattern id="stripe${id}" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="8" height="8" fill="#facc15"/><rect width="4" height="8" fill="#111"/></pattern>
        <radialGradient id="bulb${id}"><stop offset="0" stop-color="#fde68a" stop-opacity=".8"/><stop offset="1" stop-color="#fde68a" stop-opacity="0"/></radialGradient>
      </defs>
      <rect width="${w}" height="220" fill="#a8b0b9"/>
      <g fill="#00000012"><circle cx="${w * .7}" cy="60" r="2"/><circle cx="${w * .8}" cy="120" r="3"/><circle cx="${w * .3}" cy="40" r="2.5"/><circle cx="${w * .9}" cy="90" r="1.5"/></g>
      <path d="${brick}" fill="url(#brick${id})"/>
      <rect x="${w - 82}" y="34" width="50" height="36" fill="#1d4ed8" transform="rotate(${v ? 3 : -3} ${w - 57} 52)"/>
      <path d="M${w - 72} 62 v-14 l15 -9 l15 9 v14 z M${w - 62} 62 v-8 h8 v8" stroke="#bfdbfe" stroke-width="1.2" fill="none" transform="rotate(${v ? 3 : -3} ${w - 57} 52)"/>
      <circle cx="${w - 57}" cy="35" r="2" fill="#ef4444"/>
      <rect y="185" width="${w}" height="35" fill="#78716c"/>
      <rect y="185" width="${w}" height="3" fill="#57534e"/>
      <rect width="${w}" height="10" fill="#6b7280"/>
      <g stroke="#9ca3af" stroke-width="4"><line x1="14" y1="10" x2="14" y2="185"/><line x1="${w - 14}" y1="10" x2="${w - 14}" y2="185"/></g>
      <g stroke="#9ca3af" stroke-width="2" opacity=".55"><line x1="14" y1="124" x2="${w - 14}" y2="185"/><line x1="${w - 14}" y1="124" x2="14" y2="185"/></g>
      <rect x="6" y="118" width="${w - 12}" height="6" fill="#c08a4b" stroke="#8a5a2b"/>
      <g fill="#c2410c" stroke="#7c2d12" stroke-width=".8">
        <rect x="22" y="178" width="14" height="7"/><rect x="37" y="178" width="14" height="7"/><rect x="29" y="171" width="14" height="7"/>
      </g>
      <g class="swing" style="animation-delay:-${i}s">
        <line x1="${bx}" y1="10" x2="${bx}" y2="${38 + v * 8}" stroke="#1f2937"/>
        <circle class="bulb-glow" cx="${bx}" cy="${43 + v * 8}" r="30" fill="url(#bulb${id})"/>
        <circle cx="${bx}" cy="${43 + v * 8}" r="5" fill="#fde68a"/>
      </g>
      <g transform="translate(${w - 98},132)">
        <line x1="8" y1="28" x2="2" y2="53" stroke="#78350f" stroke-width="3"/><line x1="60" y1="28" x2="66" y2="53" stroke="#78350f" stroke-width="3"/>
        <rect width="68" height="30" rx="3" fill="#facc15" stroke="#1f2937" stroke-width="1.5"/>
        <rect x="2" y="2" width="64" height="5" fill="url(#stripe${id})"/>
        <text x="34" y="21" text-anchor="middle" class="sign-t">ĐANG THI CÔNG</text>
        <circle class="flash" cx="34" cy="-4" r="4" fill="#f97316"/>
      </g>
      <g transform="translate(40,${walkerY})"><g class="walker" style="--dist:${dist}px;--t:${8 + v * 2}s"><g class="flipper">${bot({ carry: true, color: v ? '#60a5fa' : '#f59e0b' })}</g></g></g>
      <g transform="translate(${hb[0]},${hb[1]})">${bot({ hammer: true, color: v ? '#f472b6' : '#34d399' })}${sparks(31, -33)}</g>
    </svg>`;
  }

  /* ---------- Mái nhà đang lợp dở ---------- */
  function roof() {
    const puffs = [0, 1, 2].map(k => `<circle class="puff" cx="111" cy="28" r="7" fill="#e5e7eb" style="animation-delay:-${k * 1.33}s"/>`).join('');
    const stepPath = 'M0 160 V0 H322 V38 H340 V70 H356 V104 H370 V160 Z';
    return `<svg class="art-roof" viewBox="0 -40 640 200">
      <defs>
        <pattern id="tiles" width="26" height="13" patternUnits="userSpaceOnUse"><rect width="26" height="13" fill="#b4432b"/><path d="M0 13 Q6.5 4 13 13 Q19.5 4 26 13" fill="none" stroke="#8a2f1c" stroke-width="1.5"/></pattern>
        <clipPath id="roofClip"><polygon points="10,152 320,10 630,152"/></clipPath>
        <linearGradient id="roofShade" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".12"/><stop offset="1" stop-color="#000" stop-opacity=".2"/></linearGradient>
      </defs>
      <rect x="96" y="40" width="30" height="80" fill="#9a3b26"/>
      <path d="M96 52 H126 M96 64 H126 M96 76 H126 M111 40 V52 M104 52 V64 M118 52 V64 M111 64 V76" stroke="#6b2a1b" stroke-width="1"/>
      <rect x="91" y="34" width="40" height="9" rx="1" fill="#6b2a1b"/>
      ${puffs}
      <g stroke="#c08a4b" stroke-width="5" stroke-linecap="round" fill="none">
        <line x1="320" y1="150" x2="630" y2="150"/>
        <line x1="400" y1="47" x2="400" y2="150"/><line x1="480" y1="83" x2="480" y2="150"/><line x1="560" y1="120" x2="560" y2="150"/>
        <line x1="320" y1="150" x2="400" y2="47"/><line x1="400" y1="150" x2="480" y2="83"/><line x1="480" y1="150" x2="560" y2="120"/>
        <line x1="320" y1="10" x2="630" y2="152"/>
      </g>
      <g clip-path="url(#roofClip)"><path d="${stepPath}" fill="url(#tiles)"/><path d="${stepPath}" fill="url(#roofShade)"/></g>
      <line x1="10" y1="152" x2="320" y2="10" stroke="#7c3a24" stroke-width="5" stroke-linecap="round"/>
      <circle class="attic-light" cx="200" cy="105" r="15"/>
      <circle cx="200" cy="105" r="15" fill="none" stroke="#5a2d17" stroke-width="4"/>
      <path d="M185 105 H215 M200 90 V120" stroke="#5a2d17" stroke-width="2.5"/>
      <g fill="#b4432b" stroke="#8a2f1c" stroke-width=".8"><rect x="512" y="141" width="20" height="5"/><rect x="514" y="136" width="20" height="5"/><rect x="511" y="131" width="20" height="5"/></g>
      <rect x="0" y="150" width="640" height="10" rx="2" fill="#6b3a22"/>
      <line x1="320" y1="10" x2="320" y2="-34" stroke="#374151" stroke-width="2.5"/>
      <g class="flag"><path d="M321 -34 h32 l-7 8 l7 8 h-32z" fill="#2563eb"/><text x="331" y="-22.5" font-size="9" fill="#fbbf24" font-weight="800">H</text></g>
      <g transform="translate(468,78) rotate(24.6)">${bot({ hammer: true, color: '#a78bfa' })}</g>
    </svg>`;
  }

  /* ---------- Cần cẩu ---------- */
  function crane() {
    const H = 920, tx1 = 240, tx2 = 270, top = 60, base = 890;
    let zig = `M${tx1} ${top}`, y = top, left = true;
    while (y < base) { y += 26; left = !left; zig += ` L${left ? tx1 : tx2} ${Math.min(y, base)}`; }
    let jz = 'M0 56';
    for (let x = 0; x < 300; x += 16) jz += ` L${x + 8} 40 L${x + 16} 56`;
    return `<svg class="art-crane" viewBox="0 0 300 ${H}">
      <g stroke="#f5b301" fill="none" stroke-linejoin="round">
        <path d="${zig}" stroke-width="2"/>
        <line x1="${tx1}" y1="${top}" x2="${tx1}" y2="${base}" stroke-width="4"/>
        <line x1="${tx2}" y1="${top}" x2="${tx2}" y2="${base}" stroke-width="4"/>
        <path d="${jz}" stroke-width="1.8"/>
        <line x1="0" y1="40" x2="300" y2="40" stroke-width="3.5"/>
        <line x1="0" y1="56" x2="300" y2="56" stroke-width="3.5"/>
        <path d="M245 40 L255 6 L265 40" stroke-width="3"/>
      </g>
      <path d="M255 6 L20 40 M255 6 L298 40" stroke="#94a3b8" stroke-width="1"/>
      <rect x="280" y="56" width="20" height="24" fill="#4b5563"/>
      <rect x="230" y="58" width="50" height="26" rx="3" fill="#f5b301"/>
      <rect class="cab-window" x="236" y="63" width="20" height="13" rx="2"/>
      <circle class="beacon" cx="255" cy="5" r="3.5" fill="#ef4444"/>
      <rect x="215" y="${base}" width="80" height="${H - base}" fill="#6b7280"/>
      <g class="trolley">
        <rect x="30" y="55" width="22" height="7" rx="1.5" fill="#374151"/>
        <g class="hook">
          <line x1="41" y1="62" x2="41" y2="215" stroke="#1f2937" stroke-width="1.5"/>
          <path d="M41 215 v6 q0 6 -5 5" stroke="#374151" stroke-width="2.5" fill="none"/>
          <path d="M41 221 L24 234 M41 221 L58 234" stroke="#1f2937" stroke-width="1"/>
          <rect x="21" y="234" width="40" height="28" rx="2" fill="#c27c2c" stroke="#7c4a1a" stroke-width="1.5"/>
          <rect x="27" y="241" width="28" height="14" rx="2" fill="#fef3c7"/>
          <text x="41" y="251.5" text-anchor="middle" class="crate-t">#5</text>
        </g>
      </g>
    </svg>`;
  }

  /* ---------- Sân trước: cây, đèn, hòm thư có cánh ---------- */
  function yard() {
    const fruits = [[60, 140], [110, 120], [125, 170], [75, 185], [95, 95], [45, 170]].map(([x, y]) =>
      `<circle cx="${x}" cy="${y}" r="4" fill="#fb923c"/>`).join('');
    return `<svg class="art-yard" viewBox="0 0 240 300">
      <defs><radialGradient id="lampGlow"><stop offset="0" stop-color="#fde68a" stop-opacity=".9"/><stop offset="1" stop-color="#fde68a" stop-opacity="0"/></radialGradient></defs>
      <circle class="lamp-glow" cx="205" cy="190" r="55" fill="url(#lampGlow)"/>
      <rect x="202" y="186" width="6" height="114" fill="#374151"/>
      <path d="M193 186 h24 l-5 -14 h-14z" fill="#1f2937"/>
      <circle class="lamp-bulb" cx="205" cy="189" r="5"/>
      <path d="M82 300 Q88 240 80 195 L98 195 Q94 245 104 300Z" fill="#7c4a2a"/>
      <path d="M88 232 Q70 215 62 200" stroke="#7c4a2a" stroke-width="6" fill="none" stroke-linecap="round"/>
      <g class="foliage">
        <circle cx="90" cy="150" r="56" fill="#3f9d4f"/><circle cx="52" cy="178" r="38" fill="#358a44"/>
        <circle cx="130" cy="176" r="40" fill="#358a44"/><circle cx="92" cy="108" r="40" fill="#4caf5c"/>
        <circle cx="72" cy="128" r="22" fill="#5cc06c" opacity=".7"/>${fruits}
      </g>
      <rect x="27" y="250" width="6" height="50" fill="#7c4a2a"/>
      <g transform="translate(30,240)">
        <path class="wing-l" d="M-18 -4 q-12 -10 -18 -2 q6 0 7 3 q-5 1 -5 4 q8 -3 16 -3z" fill="#fff" stroke="#cbd5e1"/>
        <path class="wing-r" d="M18 -4 q12 -10 18 -2 q-6 0 -7 3 q5 1 5 4 q-8 -3 -16 -3z" fill="#fff" stroke="#cbd5e1"/>
        <path d="M14 -12 v-10 h8 v5 h-8" fill="#ef4444"/>
        <rect x="-18" y="-12" width="36" height="22" rx="9" fill="#2563eb"/>
        <rect x="-10" y="-6" width="20" height="3" rx="1" fill="#1e3a8a"/>
        <text x="0" y="6" text-anchor="middle" font-size="6" fill="#fde68a" font-weight="800">HERMES</text>
      </g>
      <g fill="#2f7d3d"><ellipse cx="140" cy="296" rx="30" ry="14"/><ellipse cx="18" cy="298" rx="22" ry="10"/><ellipse cx="232" cy="298" rx="18" ry="9"/></g>
    </svg>`;
  }

  function hills() {
    return `<svg viewBox="0 0 1000 100" preserveAspectRatio="none">
      <path class="hill-back" d="M0 100 V60 Q60 30 130 52 T260 48 T400 40 T540 55 T680 38 T820 50 T1000 45 V100Z"/>
      <path class="hill-front" d="M0 100 V78 Q90 55 180 75 T360 72 T540 70 T720 76 T900 66 T1000 74 V100Z"/>
    </svg>`;
  }

  return { server, study, toeic, construction, roof, crane, yard, hills, avatar };
})();
