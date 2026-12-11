# Kịch bản thử tải Grafana k6 (1.000 lượt điểm danh / 60 giây)

Kịch bản trong `tests/k6/attendance_load.js` mô phỏng luồng điểm danh Mức 1 (`GET /api/attendance/info` -> `POST /api/attendance/submit`) với mục tiêu **1.000 lượt trong 60 giây** (~16,7 lượt/giây).

## Yêu cầu
- Đã cài [Grafana k6](https://grafana.com/docs/k6/latest/).
- Hệ thống đang chạy cục bộ (`npm start` tại `http://localhost:4000`) hoặc URL triển khai, với một buổi điểm danh Mức 1 đang mở.

## Cách chạy

### 1. Sinh mã QR động trực tiếp trong k6 (khuyên dùng cho bài test 60 giây)
Vì mã QR tự đổi mỗi 15 giây (hết hạn sau tối đa 30 giây), hãy truyền `SESSION_ID`, `SESSION_SECRET` và `SESSION_STARTED_AT_MS` để k6 tự ký token hợp lệ theo khe thời gian hiện tại:

```bash
k6 run \
  -e BASE_URL=http://localhost:4000 \
  -e SESSION_ID=<object_id_buoi> \
  -e SESSION_SECRET=<secret_64_hex_cua_buoi> \
  -e SESSION_STARTED_AT_MS=<epoch_ms_bat_dau_buoi> \
  -e SIMULATE_UNIQUE_IP=true \
  tests/k6/attendance_load.js
```

### 2. Lưu ý về `submitLimiter` (HTTP 429)
- Trên `POST /api/attendance/submit`, middleware `submitLimiter` giới hạn **30 yêu cầu / 5 phút / IP**.
- Nếu chạy từ một máy đơn lẻ **không** bật `SIMULATE_UNIQUE_IP=true` (hoặc chạy vào Vercel nơi edge tự ghi đè `X-Forwarded-For`), các lượt sau lượt thứ 30 sẽ nhận HTTP `429` (`attendance_429_ratelimited`).
- Khi thử tải cục bộ trên máy chủ Express (đã bật `app.set('trust proxy', 1)`), đặt `-e SIMULATE_UNIQUE_IP=true` để mỗi lượt mô phỏng một IP riêng, giúp đo trọn vẹn 1.000 lượt ghi xuống MongoDB Atlas.
