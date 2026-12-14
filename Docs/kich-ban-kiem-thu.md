# Kịch bản kiểm thử chức năng, giao diện và bảo mật

Tài liệu này tổng hợp các kịch bản kiểm thử giao diện responsive và 13 kịch bản kiểm thử chức năng, bảo mật (`TC01`–`TC13`) của hệ thống điểm danh QR động, đối chiếu trực tiếp với mã nguồn trong `src/` và `public/`.

## 1. Phạm vi kiểm thử giao diện responsive

- **Trang quét QR của sinh viên (`/scan` — `public/scan.html`, `public/js/scan.js`):** kiểm tra hiển thị trên màn hình điện thoại, tự động tách MSSV 13 chữ số từ email, xin quyền GPS, mở camera kiểm tra khuôn mặt (Mức 3), nén ảnh minh chứng và thông báo trạng thái (`201`, `400`, `403`, `409`).
- **Bảng điều khiển giảng viên (`/` — `public/index.html`, `public/js/dashboard.js`):** kiểm tra 5 mục điều hướng (*Trang chủ*, *Danh sách lớp*, *Điểm danh QR*, *Thống kê*, *Thông tin cá nhân*), trình chiếu mã QR tự đổi mỗi 15 giây, đếm ngược và cập nhật danh sách điểm danh theo thời gian thực, ẩn thao tác chỉnh sửa ở tài khoản *Chỉ xem*.
- **Trang quản trị (`/admin` — `public/admin.html`, `public/js/admin.js`):** kiểm tra 4 tab (*Tổng quan hệ thống*, *Phân quyền & Tài khoản*, *Buổi điểm danh & Cảnh báo*, *Bảo trì & Nhật ký bảo mật*) trên màn hình máy tính và di động.

## 2. Kịch bản kiểm thử chức năng và bảo mật (`TC01`–`TC13`)

| Mã | Kịch bản kiểm thử | Kết quả mong đợi | Kết quả thực tế ghi nhận |
| :-: | :--- | :--- | :--- |
| `TC01` | Quét QR hợp lệ ở khe hiện tại, điền đủ thông tin | `201`, tạo 1 bản ghi | Đạt — `201`, tạo 1 bản ghi |
| `TC02` | Dùng ảnh chụp QR sau hơn 30 giây | `400`, mã hết hạn | Đạt — `400` *"Mã QR đã hết hạn"* (thử sau 32 giây), 0 bản ghi |
| `TC03` | Sửa chữ ký trong token | `400`, chữ ký không hợp lệ | Đạt — `400` *"Chữ ký mã QR không hợp lệ"*, 0 bản ghi |
| `TC04` | MSSV không đủ 13 chữ số; email sai định dạng | `400` | Đạt — `400` (MSSV 12 chữ số); `400` (email sai định dạng) |
| `TC05` | Gửi đồng thời nhiều yêu cầu cùng một MSSV từ nhiều thiết bị | Đúng 1 bản ghi; các yêu cầu còn lại `409` | Đạt — 5 vòng × 25 yêu cầu song song; mỗi vòng: 1 yêu cầu `201`, 24 yêu cầu `409`, CSDL đúng 1 bản ghi, 0 bản ghi trùng |
| `TC06` | Hai MSSV khác nhau từ cùng một thiết bị (cùng cookie `tdmu_device`) | Lần 2 trả `409` | Đạt — Lần 1: `201`; Lần 2 (cùng cookie): `409` |
| `TC07` | Mức 2: gửi từ mạng khác với giảng viên (4G) | `403` | Đạt — Khác mạng: `403`; đối chứng cùng mạng: `201` |
| `TC08` | GPS: trong và ngoài bán kính cho phép | `201` / `403` | Đạt — Cách 22 m: `201`; cách 1.112 m (bán kính 100 m): `403` |
| `TC09` | Mức 3: thiếu `faceVerifyToken`; chỉ 1 khung hình; 2 khung giống hệt | `403` / `400` / `400` | Đạt — Thiếu token: `403`; 1 khung: `400`; 2 khung giống hệt: `400`; đối chứng hợp lệ: `verify-face` `200`, `submit` `201` |
| `TC10` | Giảng viên quyền Chỉ xem gọi API tạo buổi | `403` | Đạt — `403` *"Chế độ Chỉ xem"* |
| `TC11` | Bật bảo trì rồi gọi API bằng tài khoản giảng viên | `503` | Đạt — GV: `503` (tạo buổi và xem danh sách); Admin vẫn `200`; tắt bảo trì trở lại `200` |
| `TC12` | OTP quên mật khẩu: nhập sai; nhập sau 5 phút | Từ chối | Đạt — Nhập sai: `400` *"còn 4 lần thử"*; nhập đúng: `200`; quá 5 phút: `400` *"hết hạn"* |
| `TC13` | Quét khi buổi đã đóng hoặc quá giờ | `400` | Đạt — Buổi đã đóng: `400` (`info` và `submit`); quá giờ: `400` (`info` và `submit`), 0 bản ghi |

## 3. Lưu ý kỹ thuật khi tái lập kịch bản

- **`TC02` (Hết hạn mã QR):** Sau khi `GET /api/attendance/info` cấp `scanToken`, phiên điền biểu mẫu có hiệu lực 90 giây. Để kiểm chứng hết hạn mã QR sau 30 giây, cần gọi `GET /api/attendance/info?t=<token_cũ>` (hoặc gọi `POST /api/attendance/submit` không kèm `scanToken`).
- **`TC05` (Ghi trùng đồng thời):** Mỗi yêu cầu mô phỏng một thiết bị độc lập (không dùng chung cookie `tdmu_device` và truyền `deviceId` khác nhau). Hệ thống dùng bộ giới hạn tốc độ hai lớp trong `src/routes/attendanceRoutes.js` (`ipBurstLimiter`: mặc định `300 yêu cầu / 5 phút / IP` phục vụ lớp đông chung WiFi NAT; `deviceSubmitLimiter`: mặc định `15 yêu cầu / 5 phút / (IP + deviceId)` chống spam từng thiết bị), nên các yêu cầu song song từ nhiều thiết bị đi thẳng tới chỉ mục `unique` `(sessionId, mssv)` của MongoDB và trả `409` cho các bản trùng.
- **`TC07` (Cùng mạng WiFi):** `getIpv4Subnet` trong `src/services/securityService.js` tách dải `/24` cho IP mạng riêng (`private`/`loopback`), còn trên môi trường cloud (Vercel) hệ thống đối chiếu IP công cộng từ `x-forwarded-for`.
- **`TC09` (Mức 3 khuôn mặt):** `verifyMotionLiveness` yêu cầu tối thiểu 2 khung hình base64 khác nhau (mỗi chuỗi dài từ `100` ký tự trở lên) và khớp mã thử thách (`BLINK`, `TURN_LEFT`, `TURN_RIGHT`).
