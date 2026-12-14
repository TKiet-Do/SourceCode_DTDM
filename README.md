# Hệ thống Điểm danh bằng Mã QR Động trên Cơ sở dữ liệu NoSQL

Hệ thống điểm danh trên nền web dành cho các lớp học đông sinh viên (từ 100 sinh viên trở lên), giải quyết tình trạng mất thời gian khi gọi tên thủ công và hạn chế gian lận chụp ảnh mã QR tĩnh gửi cho người vắng mặt. Ứng dụng sinh mã QR động tự thay đổi mỗi 15 giây có chữ ký xác thực `HMAC-SHA256`, kết hợp cơ chế một thiết bị một lượt, ba mức bảo mật (thiết bị, cùng mạng WiFi, thử thách chuyển động khuôn mặt trên trình duyệt), tùy chọn định vị GPS, chấm điểm rủi ro gian lận (0–100), phân quyền 3 mức (RBAC), lưu trữ trên MongoDB Atlas với hai chỉ mục `unique` chống ghi trùng và triển khai serverless trên Vercel.

## Yêu cầu

- **Node.js:** Khuyến nghị phiên bản `>= 20` (đã kiểm thử thực tế trên `Node.js v24.15.0`) kèm `npm`.
- **Cơ sở dữ liệu:** Tài khoản [MongoDB Atlas](https://cloud.mongodb.com) (hỗ trợ gói miễn phí `M0 Free`) để lấy chuỗi kết nối `MONGODB_URI`.
- **Triển khai (tùy chọn):** Tài khoản [Vercel](https://vercel.com) để chạy dạng Serverless Function (`api/index.js`, `vercel.json`).
- **Gửi email OTP (tùy chọn cho chức năng Quên mật khẩu):** Tài khoản Gmail (App Password) hoặc API key từ [Resend](https://resend.com).

## Cài đặt và chạy

1. Sao chép mã nguồn về máy và cài đặt các gói phụ thuộc:

```bash
git clone https://github.com/TKiet-Do/SourceCode_DTDM.git
cd SourceCode_DTDM
npm install
```

2. Tạo tệp cấu hình môi trường `.env` từ tệp mẫu `.env.example` và điền thông tin kết nối của bạn (xem mục **Biến môi trường** bên dưới):

```powershell
Copy-Item .env.example .env
```

3. Khởi chạy máy chủ cục bộ:

```bash
# Chạy chế độ thông thường (cổng mặc định 4000)
npm start

# Hoặc chạy chế độ phát triển tự động nạp lại khi sửa mã
npm run dev
```

4. Mở trình duyệt để sử dụng:
- **Đăng nhập / Đăng ký Giảng viên:** `http://localhost:4000/login`
- **Trang Giảng viên (tạo buổi QR, lịch sử, thống kê):** `http://localhost:4000/`
- **Trang Quản trị viên (RBAC, bảo trì, audit logs):** `http://localhost:4000/admin` (tài khoản Admin mặc định tự khởi tạo khi kết nối CSDL lần đầu theo `DEFAULT_ADMIN_EMAIL` / `DEFAULT_PASSWORD` trong `.env`)
- **Trang quét QR cho Sinh viên:** `http://localhost:4000/scan?t=<token>` (sinh viên không cần tài khoản)
- **Kiểm tra trạng thái kết nối CSDL:** `http://localhost:4000/health`

## Biến môi trường

Sao chép `.env.example` thành `.env` (không commit tệp `.env` lên Git) và cấu hình các biến sau:

| Biến môi trường | Bắt buộc | Mô tả |
| :--- | :---: | :--- |
| `PORT` | Không | Cổng chạy máy chủ cục bộ (mặc định `4000`) |
| `NODE_ENV` | Không | Môi trường thực thi (`development` hoặc `production`) |
| `APP_URL` | Không | Đường dẫn gốc của ứng dụng (mặc định `http://localhost:4000` hoặc URL Vercel) |
| `MONGODB_URI` | **Có** | Chuỗi kết nối tới cụm MongoDB Atlas |
| `JWT_SECRET` | **Có** | Khóa bí mật ký phiên đăng nhập JWT (khuyến nghị chuỗi ngẫu nhiên tối thiểu 32 ký tự) |
| `DEFAULT_ADMIN_EMAIL` | Không | Email tài khoản Quản trị viên mặc định tự khởi tạo lần đầu |
| `DEFAULT_PASSWORD` | Không | Mật khẩu khởi tạo cho tài khoản Quản trị viên mặc định |
| `ADMIN_EMAILS` | Không | Danh sách email có quyền Admin (phân cách bằng dấu phẩy) |
| `QR_INTERVAL_SECONDS` | Không | Chu kỳ đổi mã QR động tính bằng giây (mặc định `15`, giới hạn `10–30`) |
| `SUBMIT_RATE_LIMIT_WINDOW_MINUTES` | Không | Cửa sổ thời gian (phút) cho bộ giới hạn tốc độ 2 lớp khi gửi điểm danh (mặc định `5`) |
| `SUBMIT_RATE_LIMIT_IP_MAX` | Không | Ngưỡng bùng nổ tối đa theo mỗi IP trong một cửa sổ (mặc định `300`, hỗ trợ lớp đông chung WiFi NAT) |
| `SUBMIT_RATE_LIMIT_DEVICE_MAX` | Không | Ngưỡng tối đa cho mỗi cặp `(IP + deviceId)` trong một cửa sổ (mặc định `15`) |
| `DISABLE_SUBMIT_RATE_LIMIT` | Không | Chỉ cho phép đặt `true` ngoài môi trường production khi thử tải có kiểm soát (mặc định `false`) |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | Không | Cấu hình máy chủ SMTP (ví dụ Gmail App Password) để gửi mã OTP quên mật khẩu |
| `RESEND_API_KEY` | Không | Khóa API của Resend dùng thay thế SMTP khi gửi email OTP |
| `OTP_EXPIRES_MINUTES` | Không | Thời gian hiệu lực của mã OTP quên mật khẩu (mặc định `5` phút, giới hạn `1–30`) |

## Chạy test

- Chạy bộ kiểm thử tự động (`tests/run_all.js` — kiểm thử token, bộ giới hạn 2 lớp, chấm điểm rủi ro và xuất CSV):

```bash
npm test
```

- Tài liệu và minh chứng báo cáo cuối được lưu tại `KTHP/` (`BaoCao_KTHP_Nhom8_*.docx/.pdf`, `KhaoSat_DiemDanhQRDong.xlsx`, `Nhom8_Trả lời vấn đáp.docx`), tài liệu NCKH tại `NCKH/`, và tài liệu kỹ thuật/ảnh chụp tại `Docs/`:
  - Kịch bản kiểm thử: `Docs/kich-ban-kiem-thu.md`
  - Kết quả khảo sát ngẫu nhiên 318 sinh viên: `Docs/khao-sat-lop-hoc.md`
  - Ảnh minh họa kiến trúc & giao diện: `Docs/screenshots/`

## Cấu trúc thư mục

```text
SourceCode_DTDM/
├── api/
│   └── index.js                 # Điểm vào Vercel Serverless Function
├── src/
│   ├── app.js                   # Cấu hình Express 5, helmet CSP, CORS, bảo trì, gắn routes
│   ├── server.js                # Khởi chạy HTTP server cục bộ
│   ├── config/
│   │   ├── db.js                # Kết nối MongoDB Atlas (globalThis cache), 14 index, Admin mặc định
│   │   └── env.js               # Nạp và chuẩn hóa biến môi trường
│   ├── middleware/
│   │   └── auth.js              # Xác thực JWT cookie và phân quyền RBAC
│   ├── routes/
│   │   ├── adminRoutes.js       # API quản trị (tài khoản, phân quyền, bảo trì, audit, risk)
│   │   ├── attendanceRoutes.js  # API điểm danh (/info, /verify-face, /submit + rate limit)
│   │   ├── authRoutes.js        # API đăng nhập, đăng ký, hồ sơ, OTP quên mật khẩu
│   │   ├── sessionRoutes.js     # API quản lý lớp, buổi học, QR động, điểm danh thủ công, CSV
│   │   └── statsRoutes.js       # API thông tin tài khoản và thống kê 7 ngày cho giảng viên
│   └── services/
│       ├── auditService.js      # Ghi nhật ký thao tác vào audit_logs
│       ├── authService.js       # Băm mật khẩu bcrypt, JWT, chuẩn hóa email/quyền
│       ├── mailService.js       # Gửi OTP qua Resend API, SMTP hoặc Direct MX
│       ├── qrService.js         # Sinh khóa 32 byte, token QR HMAC-SHA256 và ảnh QR
│       ├── riskService.js       # Chấm điểm rủi ro gian lận (0–100)
│       └── securityService.js   # Kiểm tra IP/WiFi, GPS Haversine, khuôn mặt, scanToken/faceToken
├── public/                      # Giao diện web thuần (HTML, CSS, JS, Tailwind CDN)
│   ├── index.html               # Trang chủ & Bảng điều khiển Giảng viên
│   ├── scan.html                # Trang quét QR điểm danh cho Sinh viên
│   ├── admin.html               # Trang Quản trị hệ thống
│   ├── login.html               # Trang Đăng nhập, Đăng ký, Quên mật khẩu OTP
│   ├── change-password.html     # Trang đổi mật khẩu
│   ├── css/style.css
│   └── js/                      # dashboard.js, scan.js, admin.js, login.js
├── KTHP/                        # Báo cáo KTHP cuối, PDF, khảo sát 318 SV (.xlsx), trả lời vấn đáp
├── NCKH/                        # Tài liệu báo cáo NCKH gốc và tệp liên quan
├── tests/                       # Bộ kiểm thử tự động (run_all.js, token, rate limit, CSV) & kịch bản k6
├── Docs/                        # Slide, ảnh minh họa, kịch bản kiểm thử, tóm tắt khảo sát
├── .env.example                 # Mẫu biến môi trường
├── .gitignore
├── package.json
└── vercel.json                  # Cấu hình định tuyến Serverless trên Vercel
```

## Thành viên và phần việc

**Nhóm 8 — Học phần Điện toán đám mây (`VCNS.CQ.T101`) — Trường Đại học Thủ Dầu Một**

| STT | Họ và tên | MSSV | Lớp | Phần việc phụ trách |
| :-: | :--- | :---: | :---: | :--- |
| 1 | Huỳnh Đăng Khoa (Nhóm trưởng) | 2324802010254 | D23CNTT01 | Thiết kế kiến trúc serverless, lược đồ 7 collection trên MongoDB Atlas và chỉ mục chống trùng; xây dựng dịch vụ sinh/xác thực token QR động (`HMAC-SHA256`), các lớp bảo mật (WiFi, GPS, khuôn mặt, điểm rủi ro), phân quyền RBAC và quy trình OTP; triển khai Vercel; kiểm thử tự động/CI và tổng hợp báo cáo. |
| 2 | Đỗ Tuấn Kiệt | 2324802010265 | D23CNTT01 | Phối hợp thiết kế và kiểm thử giao diện web responsive (`/scan`, `/`, `/admin`); chuẩn bị dữ liệu và ảnh minh họa hệ thống; thiết kế kịch bản kiểm thử chức năng, thử nghiệm và khảo sát tại lớp học; viết `README.md` và hoàn thiện báo cáo. |
