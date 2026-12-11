# Khai báo sử dụng AI (AI_USE)

Tài liệu này ghi nhận trung thực việc sử dụng các công cụ AI hỗ trợ trong quá trình xây dựng, kiểm thử và hoàn thiện kho mã nguồn đồ án Nhóm 8 — **Hệ thống điểm danh bằng mã QR động trên cơ sở dữ liệu NoSQL (MongoDB Atlas) và Vercel Serverless**.

## 1. Danh sách công cụ AI đã sử dụng

| Công cụ AI | Phần việc được hỗ trợ | Người kiểm tra lại | Cách thức kiểm tra và đối chiếu |
| --- | --- | --- | --- |
| Antigravity (Google DeepMind) / Trợ lý lập trình AI | Hỗ trợ rà soát `.gitignore`, viết bộ test giới hạn tốc độ HTTP `429` (`tests/rateLimit429.test.js`), cấu hình workflow GitHub Actions CI (`.github/workflows/ci.yml`), khôi phục/chuẩn hóa unit test `token_test.js`, kịch bản thử tải `k6` (`tests/k6/attendance_load.js`), và soạn tài liệu hướng dẫn | Huỳnh Đăng Khoa (`2324802010254`) | Đọc duyệt trực tiếp toàn bộ mã nguồn sinh ra; đối chiếu từng tên hàm, đường dẫn API, mã lỗi HTTP (`400`, `403`, `409`, `429`) với `src/app.js`, `src/routes/`, `src/services/`; chạy kiểm thử tự động trên GitHub Actions CI (`node --test`) và review trước khi merge Pull Request |
| ChatGPT / Claude (trong giai đoạn phát triển & báo cáo) | Gợi ý cấu trúc mã nguồn Express 5, chính sách `helmet` CSP, cấu trúc lược đồ MongoDB Atlas, và hỗ trợ biên tập/chuẩn hóa văn phong báo cáo | Huỳnh Đăng Khoa (`2324802010254`), Đỗ Tuấn Kiệt (`2324802010265`) | Chạy thử nghiệm cục bộ (`localhost:4000`) và trên môi trường deploy Vercel (`nckh-dtdm.vercel.app`); đối chiếu các bảng số liệu và thông số cấu hình trong báo cáo với mã nguồn thực tế (`package.json`, `src/config/env.js`, `src/config/db.js`) |

## 2. Nguyên tắc kiểm soát chất lượng của nhóm

1. **Không sử dụng nguyên văn chưa kiểm chứng:** Mọi đoạn mã, cấu hình CI và kịch bản kiểm thử do AI đề xuất đều được thành viên trong nhóm đọc hiểu, chỉnh sửa cho khớp với kiến trúc thực tế của dự án.
2. **Kiểm chứng bằng chạy thực tế & CI:** Các kiểm thử đơn vị (`token_test.js`), kiểm thử giới hạn tốc độ (`tests/rateLimit429.test.js`) và quy trình tích hợp liên tục (`.github/workflows/ci.yml`) phải đạt trạng thái xanh trên GitHub Actions trước khi gộp vào nhánh `main`.
3. **Bảo mật thông tin:** Không cung cấp khóa bí mật thật (`MONGODB_URI`, `JWT_SECRET`, mật khẩu SMTP/Resend API) vào prompt hoặc mã nguồn; mọi biến nhạy cảm chỉ khai báo mẫu trong `.env.example` và cấu hình qua biến môi trường trên Vercel / GitHub Secrets.
