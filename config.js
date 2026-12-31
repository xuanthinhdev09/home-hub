/*
 * ===== CẤU HÌNH NGÔI NHÀ =====
 * Muốn thêm dự án: thêm 1 room vào floors của CẢ HAI ngôn ngữ. Muốn "hoàn thiện"
 * 1 phòng đang xây: đổi type từ "construction" sang "study" / "server" (hoặc loại
 * mới) và gắn url.
 * floors xếp từ TRÊN xuống DƯỚI. underground: true = tầng hầm.
 * `lang` là ngôn ngữ mặc định; lựa chọn của khách được lưu trong localStorage.
 */
window.HOUSE_CONFIG = {
  lang: "en",

  i18n: {
    vi: {
      owner: "Nhà của Tôi",
      tagline: "Một ngôi nhà không bao giờ xây xong — Hermes và đội thợ vẫn đang làm việc.",

      floors: [
        {
          level: "3F",
          rooms: [
            { type: "construction", id: "room-3", title: "Phòng #3", desc: "Dự án tiếp theo — đội worker của Hermes đang thi công.", progress: 35 },
            { type: "construction", id: "room-4", title: "Phòng #4", desc: "Mới đổ móng. Chưa ai biết sẽ là gì…", progress: 8 }
          ]
        },
        {
          level: "2F",
          rooms: [
            { type: "toeic", id: "toeic", title: "ASTRA TOEIC 800", desc: "Cùng luyện nghe và đọc tiếng Anh để chinh phục TOEIC 800!", cta: "Start Learning →", url: "/toeic/" }
          ]
        },
        {
          level: "1F",
          rooms: [
            { type: "study", id: "study", title: "Thư Phòng 书房", desc: "Học tiếng Trung — mỗi lần ghé thăm là một chữ mới.", url: "/hsk" }
          ]
        },
        {
          level: "B1",
          underground: true,
          rooms: [
            { type: "server", id: "hermes", title: "Phòng Máy · Hermes", desc: "Agent quản lý VPS và chỉ huy đội worker xây các dự án.", url: "hermes.html" }
          ]
        }
      ],

      // Hermes sẽ lần lượt nói những câu này
      messages: [
        "Tôi là Hermes, quản gia của ngôi nhà này. Mời bạn chọn một phòng.",
        "Tầng 3 đang xây phòng #3 và #4 🔨",
        "Thư phòng ở tầng 1 vừa treo một chữ Hán mới, ghé xem nhé.",
        "Psst… thử gõ tên tôi trên bàn phím xem 😉",
        "Nút ☀️/🌙 ở góc phải để đổi ngày đêm."
      ],

      ui: {
        chat: {
          open: "Hỏi", close: "Đóng", send: "Gửi", input: "Bạn muốn tìm phòng nào?",
          hint: "Khi bấm Gửi, câu hỏi được chuyển tới NVIDIA NIM để Nemotron trả lời. Đừng gửi thông tin nhạy cảm.",
          wait: "Hermes đang tìm câu trả lời…", busy: "Hermes đang bận. Bạn thử lại sau nhé.",
          error: "Chat chưa sẵn sàng. Bạn vẫn có thể bấm vào từng phòng để khám phá."
        },
        hermesRole: "quản gia",
        toggleTimeTitle: "Đổi ngày / đêm",
        toggleTimeAria: "Đổi ngày đêm",
        langSwitchTitle: "Đổi ngôn ngữ",
        langSwitchAria: "Đổi ngôn ngữ",
        cta: "Vào phòng →",
        backHome: "Về nhà",
        statusOnline: "ONLINE",
        signConstruction: "ĐANG THI CÔNG",
        hint3d: "Kéo để xoay · Cuộn để phóng to · Bấm vào phòng để vào",
        toastUnderConstruction: [
          "🚧 Khu vực đang thi công — đội robot vẫy chào bạn!",
          "🔨 Phòng này chưa xong, quay lại sau nhé!",
          "👷 Hermes: “Đừng vào, gạch rơi đấy!”"
        ],
        toastNoLink: "Phòng này chưa gắn link — sửa url trong config.js nhé",
        sayWelcome: "Mời bạn vào! 🚪",
        sayServerHover: "Đây là phòng máy của tôi — mọi VPS và worker đều chạy qua đây ⚡",
        sayStudyHoverPrefix: "Thư phòng! Chữ hôm nay là “",
        sayStudyHoverSuffix: "” — nghĩa là “",
        sayConstructionHoverPrefix: ": đội thợ đang làm, tiến độ ",
        sayConstructionHoverSuffix: "% 🔨",
        partySay: "Bạn gọi tôi à? Cả đội, NHẢY THÔI! 🎉",
        greetMorning: "Chào buổi sáng! ☀️",
        greetNoon: "Chào buổi trưa!",
        greetAfternoon: "Chào buổi chiều!",
        greetEvening: "Chào buổi tối! Đội worker vẫn đang làm ca đêm 🌙",
        logTemplates: [
          "worker-{n} ▸ build #{n} ✓",
          "hermes ▸ giao task → worker-{n}",
          "cpu {n}% · mem {n}% · ok",
          "deploy chinese-app → 200 OK",
          "ping vps-01 {n}ms",
          "backup snapshot ✓",
          "nginx reload ✓",
          "worker-{n} ▸ test {n}/{n} pass"
        ]
      }
    },

    en: {
      owner: "My House",
      tagline: "A house never finished — Hermes and the crew are still building.",

      floors: [
        {
          level: "3F",
          rooms: [
            { type: "construction", id: "room-3", title: "Room #3", desc: "Next project — Hermes' workers are constructing it.", progress: 35 },
            { type: "construction", id: "room-4", title: "Room #4", desc: "Just laid foundation. No one knows what it'll be…", progress: 8 }
          ]
        },
        {
          level: "2F",
          rooms: [
            { type: "toeic", id: "toeic", title: "ASTRA TOEIC 800", desc: "Practice listening and reading on your way to TOEIC 800!", cta: "Start Learning →", url: "/toeic/" }
          ]
        },
        {
          level: "1F",
          rooms: [
            { type: "study", id: "study", title: "Study 书房", desc: "Learn Chinese — every visit brings a new character.", url: "/hsk" }
          ]
        },
        {
          level: "B1",
          underground: true,
          rooms: [
            { type: "server", id: "hermes", title: "Server Room · Hermes", desc: "Agent managing VPS and commanding the worker fleet building new projects.", url: "hermes.html" }
          ]
        }
      ],

      messages: [
        "I'm Hermes, steward of this house. Pick a room to enter.",
        "Rooms #3 and #4 are under construction on 3F 🔨",
        "The study just got a new Hanzi character, check it out.",
        "Psst… try typing my name on the keyboard 😉",
        "The ☀️/🌙 button at top right toggles day/night."
      ],

      ui: {
        chat: {
          open: "Ask", close: "Close", send: "Send", input: "Which room are you looking for?",
          hint: "Sending a question shares it with NVIDIA NIM for a Nemotron response. Please keep sensitive details private.",
          wait: "Hermes is thinking…", busy: "Hermes is busy. Please try again later.",
          error: "Chat is unavailable. You can still select any room to explore."
        },
        hermesRole: "steward",
        toggleTimeTitle: "Toggle day / night",
        toggleTimeAria: "Toggle day night",
        langSwitchTitle: "Switch language",
        langSwitchAria: "Switch language",
        cta: "Enter room →",
        backHome: "Back home",
        statusOnline: "ONLINE",
        signConstruction: "UNDER CONSTRUCTION",
        hint3d: "Drag to orbit · Scroll to zoom · Click a room to enter",
        toastUnderConstruction: [
          "🚧 Under construction — the robot crew waves hello!",
          "🔨 This room isn't ready yet, come back later!",
          "👷 Hermes: “Stay out, falling bricks!”"
        ],
        toastNoLink: "This room has no link — fix url in config.js",
        sayWelcome: "Welcome in! 🚪",
        sayServerHover: "This is my server room — every VPS and worker runs through here ⚡",
        sayStudyHoverPrefix: "The study! Today's character is “",
        sayStudyHoverSuffix: "” — meaning “",
        sayConstructionHoverPrefix: ": crew at work, progress ",
        sayConstructionHoverSuffix: "% 🔨",
        partySay: "You called me? Everyone, DANCE! 🎉",
        greetMorning: "Good morning! ☀️",
        greetNoon: "Good noon!",
        greetAfternoon: "Good afternoon!",
        greetEvening: "Good evening! The workers are still on the night shift 🌙",
        logTemplates: [
          "worker-{n} ▸ build #{n} ✓",
          "hermes ▸ assign task → worker-{n}",
          "cpu {n}% · mem {n}% · ok",
          "deploy chinese-app → 200 OK",
          "ping vps-01 {n}ms",
          "backup snapshot ✓",
          "nginx reload ✓",
          "worker-{n} ▸ test {n}/{n} pass"
        ]
      }
    }
  }
};

// Danh mục Phòng Máy. Tầng, tên và trạng thái luôn lấy từ sơ đồ trang chủ.
const roomStacks = {
  study: ['React 18', 'TypeScript', 'Tailwind CSS', 'TTS Audio', 'SM-2 SRS'],
  hermes: ['Hermes Agent', 'VPS Manager', 'Worker Orchestrator'],
  'room-3': ['Đang thiết kế kiến trúc']
};
window.HOUSE_ROOMS = [
  { id: 'home-hub', name: 'Home Hub (Ngôi Nhà)', floor: 'ALL', status: 'online',
    stack: ['HTML5', 'SVG Animation', 'Vanilla JS', 'Nginx Alpine'],
    note: 'Trang chủ điều hướng, ~60 KB tĩnh, 0 MB RAM thêm.' },
  ...window.HOUSE_CONFIG.i18n.vi.floors.flatMap(({level, rooms}) =>
    rooms.map(({id, title, type, desc, url, progress}) => ({
      id, name: title, floor: level,
      status: type === 'construction' ? 'building' : 'online',
      ...(url && type !== 'server' ? {url} : {}),
      stack: roomStacks[id] || [],
      note: type === 'construction' ? desc + ' Tiến độ ' + progress + '%.' : desc
    })))
];
