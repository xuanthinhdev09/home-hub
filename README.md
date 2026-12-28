# 🏠 Home Hub — "Ngôi nhà không bao giờ xây xong"

Trang chủ điều hướng tới các dự án cá nhân. Mỗi dự án là **một phòng** trong ngôi nhà vẽ bằng SVG.
Hermes (agent quản lý VPS) xuất hiện trong trang với vai **quản gia kiêm đốc công**; đội worker là các robot đang xây những phòng mới.

> Tài liệu này dành cho **Hermes** tiếp nhận, triển khai và bảo trì dự án.

---

## 1. Tổng quan kỹ thuật

- **Trang tĩnh thuần**: HTML + CSS + JavaScript thuần. Không framework, không build, không dependency phía trình duyệt. Chat tùy chọn dùng Node.js và Ollama (mục 9).
- Mở trực tiếp `index.html` cũng chạy được (không dùng `fetch` hay ES module, nên vẫn chạy với `file://`).
- Toàn bộ hình vẽ là SVG do JS sinh ra, không có file ảnh nào.
- Phụ thuộc bên ngoài duy nhất: **Google Fonts** (`Baloo 2`, `Ma Shan Zheng`). Nếu không tải được font, trang tự dùng font hệ thống.

### Cấu trúc file

| File | Vai trò | Có hay sửa không |
|---|---|---|
| `config.js` | **Dữ liệu**: tên nhà, danh sách tầng/phòng, link, lời thoại của Hermes | ✅ Sửa ở đây là chính |
| `index.html` | Khung trang, bầu trời, hộp thoại Hermes, nút ngày/đêm | Hiếm khi |
| `art.js` | Các hàm vẽ SVG: `server`, `study`, `construction`, `roof`, `crane`, `yard`, `hills`, `avatar` | Khi thêm loại phòng mới |
| `main.js` | Dựng nhà từ config, ngày/đêm, lời thoại, chữ Hán, log giả, zoom khi bấm, easter egg | Khi thêm tính năng |
| `style.css` | Bố cục + toàn bộ animation | Khi chỉnh giao diện |

Thứ tự nạp script bắt buộc: `config.js` → `art.js` → `main.js`.

---

## 2. Cấu hình (`config.js`)

Mọi text đều nằm trong `i18n` theo từng ngôn ngữ (`vi` / `en`). Nút **VI/EN** ở góc trên phải đổi ngôn ngữ, lựa chọn được lưu vào `localStorage` (`homehub-lang`). Khi thêm phòng/messages phải khai báo cho **cả hai** ngôn ngữ.

```js
window.HOUSE_CONFIG = {
  lang: "vi",                      // ngôn ngữ mặc định
  i18n: {
    vi: {
      owner: "Nhà của Tôi",        // tiêu đề trang + tiêu đề tab
      tagline: "…",                // dòng phụ dưới tiêu đề
      floors: [                    // xếp từ TRÊN xuống DƯỚI
        { level: "2F", rooms: [ { type: "construction", title, desc, progress: 35 }, … ] },
        { level: "1F", rooms: [ { type: "study",  title, desc, url } ] },
        { level: "B1", underground: true, rooms: [ { type: "server", title, desc, url } ] }
      ],
      messages: [ "…", "…" ],      // Hermes tự nói lần lượt, 8 giây một câu
      ui: { … }                    // tooltip, toast, lời thoại hover, lời chào, mẫu log {n}
    },
    en: { /* cùng cấu trúc, nội dung tiếng Anh */ }
  }
};
```

### Các loại phòng (`type`)

| type | Hình vẽ | Hành vi khi bấm |
|---|---|---|
| `server` | Phòng máy: tủ server, màn hình log, Hermes, drone | Zoom vào phòng rồi chuyển tới `url` |
| `study` | Thư phòng Trung Hoa: thư pháp, đèn lồng, ấm trà, mèo | Zoom vào phòng rồi chuyển tới `url` |
| `construction` | Công trường: robot khuân gạch, gõ búa, biển "ĐANG THI CÔNG" | Rung phòng, robot nhảy, hiện thông báo. Không chuyển trang |

- `url: "#"` hoặc để trống: zoom vào rồi báo "chưa gắn link" và zoom ra.
- `progress` (0–100): chỉ dùng cho `construction`, hiện thành thanh tiến độ.
- Mỗi tầng có thể chứa 1 hoặc nhiều phòng; chiều rộng được chia đều.
- `underground: true`: tầng nằm dưới mặt đất. Nên chỉ có **một** tầng hầm, đặt ở **cuối** mảng.

### Gắn link thật

Phòng `server` hiện trỏ `hermes.html`, phòng `study` trỏ `/hsk`. Khi thêm dự án mới, gắn `url` giống nhau cho cả hai ngôn ngữ (link không cần dịch).

---

## 3. Quy trình khi một dự án mới hoàn thành

1. Trong `config.js`, tìm phòng `construction` tương ứng.
2. Đổi `type` sang loại phòng phù hợp, thêm `url`, sửa `title`/`desc`, xóa `progress`.
3. Nếu chưa có hình vẽ phù hợp → tạo loại phòng mới (mục 4).
4. Muốn giữ cảm giác "nhà vẫn đang xây", thêm một tầng `construction` mới ở **đầu** mảng `floors`.
5. Có thể cập nhật `progress` của các phòng đang xây theo tiến độ thật của worker.

## 4. Thêm loại phòng mới

1. Trong `art.js`, viết hàm mới trả về chuỗi SVG theo khuôn:
   ```js
   function gallery() {
     return `<svg class="art" viewBox="0 0 600 220" preserveAspectRatio="xMidYMid slice"> … </svg>`;
   }
   ```
   - Khung chuẩn: **rộng 600 × cao 220** (nếu tầng có n phòng thì rộng = 600/n). Sàn nằm ở **y = 185**.
   - `id` trong `<defs>` (gradient, pattern, clipPath) phải **duy nhất toàn trang**; nếu phòng có thể lặp lại, thêm hậu tố theo chỉ số như hàm `construction(w, i)`.
   - Có thể dùng lại `bot({ color, carry, hammer })` để vẽ robot.
2. Thêm hàm vào `return { … }` ở cuối `art.js`.
3. Trong `main.js` → hàm `makeRoom`, thêm nhánh chọn hàm vẽ cho `type` mới.
4. (Tùy chọn) Trong `main.js` → sự kiện `mouseenter`, thêm câu Hermes nói khi khách rê chuột vào phòng mới.

### Quy ước animation
- Animation viết trong `style.css`, gắn qua class trên phần tử SVG.
- Phần tử xoay hoặc phóng to cần `transform-box: fill-box` và `transform-origin` phù hợp.
- **Không** đặt CSS `transform` lên phần tử đã có thuộc tính `transform="…"` (CSS sẽ ghi đè). Hãy bọc thêm một `<g>` bên trong.
- Có hỗ trợ `prefers-reduced-motion` (tắt animation cho người dùng yêu cầu).

---

## 5. Các tính năng hiện có

- **Ngày/đêm** theo giờ máy khách (6h–18h là ngày), có nút ☀️/🌙 để đổi tay.
- **Song ngữ VI/EN**: nút ở góc trên phải đổi toàn bộ text (tiêu đề, phòng, lời thoại, tooltip, log), lưu vào `localStorage`. Ban đêm: sao, sao băng, đèn đường, đèn lồng, cửa sổ sáng.
- **Hermes nói chuyện** ở góc dưới bên trái: chào theo buổi, đọc lần lượt `messages`, nói theo phòng khách đang rê chuột, bấm vào để sang câu tiếp.
- **Thư phòng**: chữ Hán được "viết" từng nét, đổi chữ mỗi 10 giây (danh sách `HANZI` trong `main.js`).
- **Phòng máy**: màn hình log **giả lập** (danh sách `tpl` trong `main.js`), cập nhật mỗi 1,3 giây.
- **Bấm vào phòng**: camera zoom vào phòng, màn hình mờ dần rồi chuyển trang. Ctrl/Cmd/chuột giữa vẫn mở tab mới như link bình thường.
- **Easter egg**: gõ `hermes` trên bàn phím thì robot nhảy múa và pháo giấy rơi.
- **Responsive**: dưới 760px sẽ ẩn cây và cần cẩu, nhà chiếm 94% chiều rộng.
- Đã **gỡ parallax theo chuột** theo yêu cầu của chủ nhà (nó làm mây/chim bị giật). Không thêm lại.

---

## 6. Triển khai lên VPS

Tài nguyên: khoảng 55 KB ổ đĩa, ~0 MB RAM thêm nếu dùng chung web server, CPU gần như 0%, khoảng 15–20 KB mỗi lượt xem khi bật gzip.

```bash
# copy mã nguồn
rsync -av --delete ./home-hub/ user@vps:/var/www/home-hub/
```

**Nginx**
```nginx
server {
    listen 80;
    server_name yourdomain.com;
    root /var/www/home-hub;
    index index.html;
    gzip on;
    gzip_types text/css application/javascript image/svg+xml;
    location ~* \.(js|css)$ { expires 7d; }
    location = /config.js { expires -1; }   # config đổi thường xuyên, không cache
}
```

**Hoặc Caddy** (tự cấp HTTPS)
```
yourdomain.com {
    root * /var/www/home-hub
    encode gzip
    file_server
}
```

Sau khi cấu hình: `nginx -t && systemctl reload nginx` (hoặc `systemctl reload caddy`), rồi mở trang kiểm tra console không có lỗi.

---

## 7. Tình trạng & lưu ý

- ⚠️ **Chưa được kiểm tra trực quan bằng công cụ tự động** (chỉ đã kiểm tra cú pháp JS). Sau khi deploy, Hermes nên chụp màn hình ở 1440×900 và 390×844, rồi kiểm tra: mái khớp với tường, cần cẩu không đè lên nhà, chữ trên các phòng đọc được.
- Lời thoại, log, tiến độ hiện đều là **dữ liệu tĩnh/giả lập**.
- Chat xử lý câu hỏi trên máy chủ nội bộ, không lưu hội thoại vào cơ sở dữ liệu.

## 8. Việc tiếp theo (đề xuất, chưa làm)

1. **Số liệu VPS thật trong phòng máy**: Hermes ghi file `/var/www/home-hub/stats.json` mỗi phút (uptime, CPU, RAM, số worker, deploy gần nhất). `main.js` đọc file này để thay log giả và lời thoại. Lưu ý: `fetch` chỉ chạy khi trang được phục vụ qua HTTP, không chạy với `file://`.
   ```json
   { "uptime_days": 41, "cpu": 12, "mem": 38, "workers_active": 3, "last_deploy": "chinese-app", "log": ["…"] }
   ```
   **Không** đưa IP, đường dẫn nội bộ, token hay tên dịch vụ nhạy cảm vào file này, vì nó công khai.

3. Tự động cập nhật `progress` của phòng đang xây theo tiến độ thật của đội worker.

## 9. Hỏi Hermes với Nemotron

Nút Hỏi/Ask trên trang chủ HTTP(S) gửi từng câu riêng tới POST `/api/chat`.
Nginx chuyển tới `chat.cjs` trong Docker. Dịch vụ chỉ đọc danh mục phòng công khai
từ config.js và gọi Ollama nội bộ, không có công cụ quản trị hay khóa API.
Hội thoại hiển thị tối đa 20 dòng và mất khi tải lại trang. Khi chạy file:// nút được ẩn.
Khi chưa bật dịch vụ, khách nhận thông báo chat chưa sẵn sàng.

Trên VPS dùng Docker rootless với user hermes, kiểm tra dung lượng trước khi bật.
[Model nemotron-3-nano:4b](https://ollama.com/library/nemotron-3-nano/tags) tải khoảng 2,9 GB
ngoài image Docker. Container Ollama giới hạn 6 GiB RAM và 2 CPU.
Dùng profile chat cho cả các lần deploy tiếp theo (hoặc đặt COMPOSE_PROFILES=chat trong môi trường triển khai).

```bash
docker compose --profile chat up -d --build
docker compose --profile chat exec -T ollama ollama pull nemotron-3-nano:4b
```

Model lưu trong volume models. Thử hỏi “Học tiếng Trung ở phòng nào?” sau khi tải.
Giới hạn 600 ký tự, 6 yêu cầu/phút/IP theo địa chỉ Nginx nhìn thấy (có thể chung IP qua proxy),
một lượt xử lý đồng thời và 90 giây mỗi lần gọi model. CPU chậm có thể gây timeout.
Kiểm thử API với Ollama giả lập bằng `node --test chat.test.cjs` trên Node 22.
