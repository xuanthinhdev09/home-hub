/*
 * ===== CẤU HÌNH NGÔI NHÀ =====
 * Muốn thêm dự án: thêm 1 room vào floors. Muốn "hoàn thiện" 1 phòng đang xây:
 * đổi type từ "construction" sang "study" / "server" (hoặc loại mới) và gắn url.
 * floors xếp từ TRÊN xuống DƯỚI. underground: true = tầng hầm.
 */
window.HOUSE_CONFIG = {
  owner: "Nhà của Tôi",
  tagline: "Một ngôi nhà không bao giờ xây xong — Hermes và đội thợ vẫn đang làm việc.",

  floors: [
    {
      level: "2F",
      rooms: [
        { type: "construction", title: "Phòng #3", desc: "Dự án tiếp theo — đội worker của Hermes đang thi công.", progress: 35 },
        { type: "construction", title: "Phòng #4", desc: "Mới đổ móng. Chưa ai biết sẽ là gì…", progress: 8 }
      ]
    },
    {
      level: "1F",
      rooms: [
        { type: "study", title: "Thư Phòng 书房", desc: "Học tiếng Trung — mỗi lần ghé thăm là một chữ mới.", url: "/hsk" }
      ]
    },
    {
      level: "B1",
      underground: true,
      rooms: [
        { type: "server", title: "Phòng Máy · Hermes", desc: "Agent quản lý VPS và chỉ huy đội worker xây các dự án.", url: "hermes.html" }
      ]
    }
  ],

  // Hermes sẽ lần lượt nói những câu này
  messages: [
    "Tôi là Hermes, quản gia của ngôi nhà này. Mời bạn chọn một phòng.",
    "Tầng trên đang thi công — sắp có phòng mới đấy 🔨",
    "Thư phòng ở tầng 1 vừa treo một chữ Hán mới, ghé xem nhé.",
    "Psst… thử gõ tên tôi trên bàn phím xem 😉",
    "Nút ☀️/🌙 ở góc phải để đổi ngày đêm."
  ]
};
