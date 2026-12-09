<!--
HƯỚNG DẪN ĐỊNH DẠNG KHI CHUYỂN SANG MICROSOFT WORD (theo Quy định – Mẫu báo cáo tiểu luận/đồ án, Trường ĐH Thủ Dầu Một – Viện Công nghệ số):
- Khổ giấy: A4 (210 x 297 mm), hướng dọc; lề trên 2 cm, lề dưới 2 cm, lề trái 3 cm, lề phải 2 cm.
- Nội dung chính: Times New Roman cỡ 13, giãn dòng 1,15–1,3, căn đều hai lề, thụt đầu dòng ~1 cm; khoảng cách trước/sau đoạn thống nhất.
- Tên chương (Heading 1): cỡ 16, in đậm, VIẾT HOA, căn giữa. Tên mục (Heading 2, Heading 3): cỡ 14, in đậm, căn trái; tối đa 3 cấp (ví dụ: 1.1.1).
- Đánh số trang cuối trang: Trang bìa không đánh số; phần đầu (từ Bảng phân công thành viên đến Danh mục hình) dùng số La Mã thường (i, ii, iii…); từ MỞ ĐẦU trở đi dùng số Ả Rập (1, 2, 3…), tách bằng Section Break.
- Mục lục, Danh mục bảng, Danh mục hình: tạo tự động bằng References -> Table of Contents / Insert Table of Figures và nhấn F9 cập nhật trước khi xuất PDF.
- Bảng: tiêu đề đặt PHÍA TRÊN bảng; Hình: tiêu đề đặt PHÍA DƯỚI hình; thống nhất dùng Insert Caption.
- Tên tệp nộp tham khảo theo Mục 6.2 Quy định: Nhom08_HeThongDiemDanhQR_BaoCao.pdf (hoặc 2324802010254_DiemDanhQRDong_BaoCao.pdf nếu giảng viên yêu cầu theo MSSV).
-->

<div align="center">

**TRƯỜNG ĐẠI HỌC THỦ DẦU MỘT**  
**VIỆN CÔNG NGHỆ SỐ**

*(Chèn logo Trường Đại học Thủ Dầu Một từ mẫu Word)*

# BÁO CÁO TIỂU LUẬN

**HỌC PHẦN: ĐIỆN TOÁN ĐÁM MÂY**

**HỆ THỐNG ĐIỂM DANH BẰNG MÃ QR ĐỘNG TRÊN CƠ SỞ DỮ LIỆU NOSQL CHO LỚP HỌC ĐÔNG SINH VIÊN**

</div>

**Sinh viên thực hiện:**

| STT | Họ và tên | MSSV | Lớp |
| :-: | :--- | :---: | :---: |
| 1 | Huỳnh Đăng Khoa (Nhóm trưởng) | 2324802010254 | D23CNTT01 |
| 2 | Đỗ Tuấn Kiệt | 2324802010265 | D23CNTT01 |

| | |
| :--- | :--- |
| **Lớp học phần:** | VCNS.CQ.T101 |
| **Nhóm:** | 8 |
| **Giảng viên hướng dẫn:** | ThS. Nguyễn Đình Thọ |

<div align="center">

**TP. HỒ CHÍ MINH, NĂM 2026**

</div>

---

# BẢNG PHÂN CÔNG THÀNH VIÊN

Bảng phân công nhiệm vụ và mức độ đóng góp của từng thành viên trong nhóm thực hiện đề tài:

| STT | Họ và tên | MSSV | Nhiệm vụ chính | Đóng góp (%) |
| :-: | :--- | :---: | :--- | :---: |
| 1 | Huỳnh Đăng Khoa (Nhóm trưởng) | 2324802010254 | Thiết kế kiến trúc serverless, lược đồ 7 collection trên MongoDB Atlas và các chỉ mục chống trùng; xây dựng dịch vụ sinh và xác thực token QR động (HMAC-SHA256), các lớp bảo mật (WiFi, GPS, chuyển động khuôn mặt, điểm rủi ro), phân quyền và quy trình OTP; triển khai trên Vercel; tổng hợp báo cáo và kiểm thử `token_test.js`. | 100% |
| 2 | Đỗ Tuấn Kiệt | 2324802010265 | Phối hợp thiết kế và kiểm thử giao diện web responsive (trang quét của sinh viên, bảng điều khiển giảng viên, trang quản trị); chuẩn bị dữ liệu và chụp ảnh minh họa hệ thống; tham gia thiết kế kịch bản kiểm thử chức năng, thử nghiệm tại lớp học và hoàn thiện nội dung báo cáo. | 100% |

> *[Cần bổ sung: Xác nhận lại cột "Đóng góp (%)" theo đúng quy ước của giảng viên — giữ `100% / 100%` nếu thể hiện mức độ hoàn thành nhiệm vụ cá nhân như trong bản `.docx` hiện tại, hoặc điều chỉnh thành tỷ trọng phân chia sao cho tổng hai thành viên bằng `100%`.]*

---

# MỤC LỤC

*(Số trang cập nhật tự động trong Microsoft Word bằng Table of Contents trước khi xuất PDF)*

- **BẢNG PHÂN CÔNG THÀNH VIÊN**
- **MỤC LỤC**
- **DANH MỤC TỪ VIẾT TẮT**
- **DANH MỤC BẢNG**
- **DANH MỤC HÌNH**
- **MỞ ĐẦU**
- **CHƯƠNG 1. TỔNG QUAN ĐỀ TÀI VÀ CÔNG NGHỆ SỬ DỤNG**
  - 1.1. Tổng quan đề tài
  - 1.2. Yêu cầu và phạm vi thực hiện
  - 1.3. Công nghệ và công cụ sử dụng
- **CHƯƠNG 2. PHÂN TÍCH VÀ THIẾT KẾ HỆ THỐNG**
  - 2.1. Phân tích yêu cầu hệ thống
  - 2.2. Thiết kế tổng thể hệ thống
  - 2.3. Thiết kế mã QR động và xác thực HMAC
  - 2.4. Thiết kế dữ liệu NoSQL
  - 2.5. Thiết kế các lớp kiểm tra chống điểm danh hộ
  - 2.6. Thiết kế phân quyền và giao diện
- **CHƯƠNG 3. XÂY DỰNG VÀ ĐÁNH GIÁ KẾT QUẢ**
  - 3.1. Môi trường và công cụ thực hiện
  - 3.2. Các chức năng chính đã xây dựng
  - 3.3. Kết quả kiểm tra và đánh giá
- **KẾT LUẬN VÀ HƯỚNG PHÁT TRIỂN**
- **TÀI LIỆU THAM KHẢO**

---

# DANH MỤC TỪ VIẾT TẮT

| Chữ viết tắt | Ý nghĩa |
| :--- | :--- |
| API | Application Programming Interface – giao diện lập trình ứng dụng |
| CSDL | Cơ sở dữ liệu |
| CSP | Content Security Policy – chính sách bảo mật nội dung |
| CSV | Comma-Separated Values – tệp giá trị phân tách bằng dấu phẩy |
| GPS | Global Positioning System – hệ thống định vị toàn cầu |
| GV | Giảng viên |
| HMAC | Hash-based Message Authentication Code – mã xác thực thông điệp dùng hàm băm |
| HTTP | HyperText Transfer Protocol – giao thức truyền tải siêu văn bản |
| IP | Internet Protocol – giao thức mạng |
| JSON | JavaScript Object Notation – định dạng trao đổi dữ liệu |
| JWT | JSON Web Token – chuỗi mã thông báo định dạng JSON |
| MSSV | Mã số sinh viên |
| NAT | Network Address Translation – chuyển đổi địa chỉ mạng |
| NoSQL | Not only SQL – cơ sở dữ liệu phi quan hệ |
| OTP | One-Time Password – mật khẩu một lần |
| PoC | Proof of Concept – nguyên mẫu chứng minh khả thi |
| PWA | Progressive Web App – ứng dụng web tiến bộ |
| QR | Quick Response – mã phản hồi nhanh |
| RBAC | Role-Based Access Control – phân quyền theo vai trò |
| REST | Representational State Transfer – kiến trúc truyền trạng thái biểu diễn |
| RQ | Research Question – câu hỏi nghiên cứu |
| SHA | Secure Hash Algorithm – thuật toán băm an toàn |
| SMTP | Simple Mail Transfer Protocol – giao thức truyền tải thư đơn giản |
| SV | Sinh viên |
| TOTP | Time-based One-Time Password – mật khẩu một lần theo thời gian |
| TTL | Time To Live – thời gian tồn tại (chỉ mục tự xóa dữ liệu hết hạn) |

---

# DANH MỤC BẢNG

*(Số trang cập nhật tự động trong Microsoft Word bằng Table of Figures trước khi xuất PDF)*

- Bảng 1.1. So sánh các hướng điểm danh bằng công nghệ
- Bảng 1.2. Câu hỏi nghiên cứu và chỉ số đánh giá
- Bảng 1.3. Công nghệ và thư viện sử dụng
- Bảng 2.1. Yêu cầu chức năng chính
- Bảng 2.2. Yêu cầu phi chức năng
- Bảng 2.3. Tổ chức thư mục mã nguồn
- Bảng 2.4. Các loại token trong hệ thống
- Bảng 2.5. Mẫu truy cập dữ liệu khi điểm danh
- Bảng 2.6. Các chỉ mục được tạo khi khởi tạo kết nối
- Bảng 2.7. Đối chiếu thiết kế chống ghi trùng giữa DynamoDB và MongoDB
- Bảng 2.8. Ba mức bảo mật điểm danh và tùy chọn GPS
- Bảng 2.9. Tín hiệu và trọng số của điểm rủi ro
- Bảng 2.10. Ma trận phân quyền
- Bảng 2.11. Các nhóm điểm cuối API chính
- Bảng 3.1. Các tham số cấu hình chính của hệ thống
- Bảng 3.2. Kết quả kiểm thử đơn vị cơ chế token QR và token phụ
- Bảng 3.3. Kịch bản và kết quả kiểm thử chức năng và bảo mật
- Bảng 3.4. Tham số kịch bản thử tải k6
- Bảng 3.5. Kết quả thử tải k6
- Bảng 3.6. Số đo thời gian điểm danh và khảo sát tại lớp

---

# DANH MỤC HÌNH

*(Số trang cập nhật tự động trong Microsoft Word bằng Table of Figures trước khi xuất PDF)*

- Hình 2.1. Sơ đồ ca sử dụng của hệ thống
- Hình 2.2. Kiến trúc tổng thể của hệ thống
- Hình 2.3. Khe thời gian và cửa sổ chấp nhận của một mã QR (T = 15 giây)
- Hình 2.4. Lược đồ quan hệ giữa bảy collection
- Hình 2.5. Luồng xử lý một lượt điểm danh của sinh viên
- Hình 3.1. Trang điểm danh của sinh viên trên điện thoại
- Hình 3.2. Màn hình trình chiếu mã QR động của giảng viên
- Hình 3.3. Trang quản trị hệ thống

---

# MỞ ĐẦU

**Lý do chọn đề tài.** Điểm danh là thao tác quản lý lớp học gắn trực tiếp với việc ghi nhận chuyên cần của sinh viên (SV). Tại các lớp học phần đông từ 100 SV trở lên, phương pháp gọi tên hoặc truyền danh sách ký tên bằng giấy tiêu tốn thời gian giảng dạy, dễ phát sinh sai sót và khó lặp lại nhiều lần trong một buổi. Việc ứng dụng mã phản hồi nhanh (QR) giúp rút ngắn thao tác nhờ tận dụng điện thoại cá nhân sẵn có của SV, phù hợp với chủ trương tăng cường ứng dụng công nghệ thông tin và chuyển đổi số trong giáo dục và đào tạo [1]. Tuy nhiên, mã QR tĩnh dễ bị chụp màn hình gửi cho người vắng mặt, đồng thời việc cả lớp quét mã gần như đồng thời đòi hỏi cơ chế lưu trữ tránh ghi trùng dữ liệu và bảo đảm khả năng xử lý ổn định.

**Mục tiêu và phạm vi.** Đề tài xây dựng hệ thống điểm danh bằng mã QR động chạy trên nền web cho trình duyệt di động, trong đó mã QR tự đổi mỗi 15 giây và được ký xác thực phía máy chủ. Hệ thống kết hợp kiểm tra nhiều lớp (thiết bị, mạng WiFi, định vị toàn cầu GPS, chuyển động khuôn mặt và điểm rủi ro gian lận), lưu trữ trên cơ sở dữ liệu (CSDL) phi quan hệ (NoSQL) MongoDB Atlas và triển khai serverless trên Vercel. SV quét mã trực tiếp mà không cần tạo tài khoản; giảng viên (GV) và quản trị viên có tài khoản và được phân quyền theo vai trò. Ngoài phạm vi của đề tài gồm ứng dụng di động cài đặt riêng (native), nhận dạng danh tính khuôn mặt so khớp dữ liệu nhà trường và tích hợp trực tiếp vào hệ thống quản lý đào tạo.

**Phương pháp thực hiện.** Đề tài tiếp cận từ bài toán thực tế và mẫu truy cập dữ liệu (access pattern) để thiết kế lược đồ NoSQL, các chỉ mục chống trùng và dịch vụ xác thực token. Hệ thống được kiểm chứng ở ba cấp độ: kiểm thử đơn vị logic token bằng tập lệnh Node.js, kiểm thử 13 kịch bản chức năng và bảo mật (bao gồm ghi trùng đồng thời), thử tải bằng công cụ k6 với 1.000 lượt quét trong 60 giây, và đo thời gian điểm danh đối chứng kết hợp khảo sát thang Likert tại 3 lớp học quy mô trên 100 SV. Mọi số liệu được báo cáo trung thực theo kết quả thực tế; các thông số môi trường chưa ghi nhận được đánh dấu rõ để bổ sung.

**Bố cục báo cáo.** Nội dung chính gồm ba chương: Chương 1 trình bày tổng quan đề tài và công nghệ sử dụng; Chương 2 phân tích yêu cầu và thiết kế kiến trúc, mã QR động, dữ liệu NoSQL và bảo mật; Chương 3 trình bày kết quả xây dựng, kiểm thử, thử tải và thực nghiệm tại lớp học; sau cùng là Kết luận và hướng phát triển cùng Tài liệu tham khảo.

---

# CHƯƠNG 1. TỔNG QUAN ĐỀ TÀI VÀ CÔNG NGHỆ SỬ DỤNG

## 1.1. Tổng quan đề tài

### 1.1.1. Bối cảnh và vấn đề thực tiễn

Trong các lớp học đông SV, thời gian dành cho việc điểm danh kéo dài làm giảm trực tiếp thời lượng truyền đạt kiến thức và trao đổi chuyên môn. Khi GV gọi tên thủ công hoặc phát phiếu ký tên cho hơn một trăm người, việc đối chiếu danh sách dễ xảy ra nhầm lẫn hoặc bỏ sót, đồng thời gần như không thể thực hiện điểm danh kiểm tra ở đầu giờ và cuối giờ. Mức hao phí thời gian thực tế tại lớp đông không nên ước lượng cảm tính mà cần được đo trực tiếp bằng đồng hồ bấm giờ trên lớp học làm cơ sở đối chứng (được trình bày tại mục 3.3.4).

Khi chuyển quy trình điểm danh lên điện thoại của SV, bài toán kỹ thuật phát sinh hai thách thức trọng tâm. Thứ nhất là độ tin cậy của dữ liệu chuyên cần: nếu dùng mã QR cố định, SV có mặt tại lớp có thể chụp ảnh mã gửi qua mạng cho người vắng mặt điểm danh từ xa, hoặc dùng một thiết bị để gửi nhiều lượt cho bạn cùng lớp. Thứ hai là bài toán lưu trữ đồng thời: khi hàng trăm SV cùng quét mã trong một khung thời gian ngắn, CSDL phải bảo đảm mỗi mã số sinh viên (MSSV) và mỗi thiết bị chỉ được ghi nhận tối đa một lần cho mỗi buổi học.

### 1.1.2. Các hướng điểm danh bằng công nghệ

Các giải pháp điểm danh tự động phổ biến hiện nay thường dựa trên thẻ NFC/RFID, sinh trắc học (vân tay hoặc nhận dạng khuôn mặt), kết nối Bluetooth, định vị GPS kèm ảnh chụp hoặc quét mã QR [2]. Việc ứng dụng mã QR giúp loại bỏ chi phí đầu tư thiết bị đọc chuyên dụng vì SV sử dụng trực tiếp điện thoại thông minh cá nhân. Bảng 1.1 tổng hợp đánh giá của nhóm về đặc điểm từng phương án trong bối cảnh lớp học đông SV.

**Bảng 1.1. So sánh các hướng điểm danh bằng công nghệ**

| Hướng tiếp cận | Ưu điểm | Hạn chế | Mức phù hợp lớp đông |
| :--- | :--- | :--- | :--- |
| Thẻ NFC/RFID | Thao tác quẹt nhanh, quy trình quen thuộc | Cần đầu đọc và phát hành thẻ riêng; vẫn tồn tại rủi ro quẹt thẻ hộ | Thấp (chi phí phần cứng, dồn ứ khi xếp hàng) |
| Sinh trắc học chuyên dụng | Độ tin cậy xác thực cá nhân cao | Cần máy quét chuyên biệt hoặc xử lý ảnh nặng; phụ thuộc ánh sáng; nhạy cảm về dữ liệu sinh trắc học | Trung bình |
| Bluetooth / GPS độc lập | Không cần phát hành thẻ cứng | Tín hiệu trong phòng học nhiều tầng dễ sai số hoặc suy hao | Trung bình |
| Mã QR tĩnh | Chi phí thấp, không cần phần cứng ngoài | Ảnh chụp mã dễ bị chia sẻ cho người không có mặt tại lớp | Cao về tốc độ, thấp về độ tin cậy |
| Mã QR động (hướng đề tài) | Chi phí thấp; mã đổi định kỳ theo khe thời gian; kết hợp nhiều lớp kiểm tra trên trình duyệt | Chưa triệt tiêu hoàn toàn hành vi chuyển tiếp tức thời trong một khe; phụ thuộc điện thoại và mạng | Cao |

*Nguồn: Nhóm tác giả tổng hợp và đánh giá dựa trên đặc điểm từng công nghệ.*

### 1.1.3. Khoảng trống và hướng giải quyết của đề tài

Từ so sánh trên, đề tài tập trung giải quyết ba vấn đề cốt lõi. Thứ nhất là xây dựng số đo thực nghiệm tại lớp học để đánh giá định lượng mức độ rút ngắn thời gian thay vì giả định lý thuyết. Thứ hai là nâng cao độ tin cậy cho mã QR mà vẫn giữ chi phí hạ tầng thấp bằng cách sinh mã QR động đổi mỗi 15 giây, ký bằng mã xác thực thông điệp HMAC-SHA256 [3] dựa trên nguyên lý khe thời gian của mật khẩu một lần theo thời gian (TOTP) [4], kết hợp kiểm tra thiết bị, mạng WiFi, GPS và chuyển động khuôn mặt ngay trên trình duyệt. Thứ ba là thiết kế lược đồ CSDL NoSQL theo mẫu truy cập để chịu tải ghi đồng loạt của lớp đông thông qua các chỉ mục unique và chỉ mục tự xóa dữ liệu hết hạn (TTL).

Đề tài không đặt mục tiêu phát minh thuật toán mật mã mới hay thay thế phần mềm quản lý đào tạo của Trường, mà cung cấp một giải pháp web hoàn chỉnh được kiểm chứng bằng kiểm thử phần mềm và số đo thực nghiệm, đồng thời phân tích trung thực các giới hạn còn tồn tại.

## 1.2. Yêu cầu và phạm vi thực hiện

### 1.2.1. Mục tiêu

Mục tiêu tổng quát của đề tài là thiết kế, xây dựng và đánh giá hệ thống điểm danh bằng mã QR động trên nền web, sử dụng trực tiếp qua trình duyệt điện thoại, lưu trữ trên MongoDB Atlas và vận hành serverless trên Vercel, nhằm rút ngắn thời gian điểm danh, hạn chế điểm danh hộ và bảo đảm tính toàn vẹn ghi đồng thời với chi phí vận hành thấp.

Các mục tiêu cụ thể bao gồm:
- Đo thời gian điểm danh truyền thống tại các lớp thử nghiệm đông SV làm số liệu đối chứng.
- Thiết kế cơ chế mã QR động tự đổi sau mỗi 15 giây, ký HMAC-SHA256 với khóa bí mật 32 byte riêng cho từng buổi học và kiểm tra chặt chữ ký lẫn thời hạn phía máy chủ.
- Thiết kế lược đồ NoSQL gồm 7 collection trên MongoDB Atlas với các chỉ mục unique chống ghi trùng và chỉ mục TTL cho mã khôi phục mật khẩu.
- Xây dựng các lớp kiểm tra chống điểm danh hộ gồm: một thiết bị một lượt, ba mức bảo mật, định vị GPS tùy chọn và hệ thống chấm điểm rủi ro gian lận từ 0 đến 100.
- Phát triển ứng dụng web phân quyền theo vai trò (RBAC) cho GV và quản trị viên (SV không cần tài khoản), hỗ trợ quản lý lớp, thống kê chuyên cần, xuất báo cáo CSV, nhật ký audit và chế độ bảo trì.
- Đánh giá hệ thống qua kiểm thử đơn vị token, 13 kịch bản chức năng và bảo mật, thử tải k6 và triển khai thực nghiệm kèm khảo sát Likert tại 3 lớp học.

### 1.2.2. Câu hỏi nghiên cứu

Quá trình kiểm thử và đánh giá hướng đến trả lời bốn câu hỏi nghiên cứu (RQ) trong Bảng 1.2.

**Bảng 1.2. Câu hỏi nghiên cứu và chỉ số đánh giá**

| Mã | Câu hỏi nghiên cứu | Chỉ số đánh giá |
| :-: | :--- | :--- |
| RQ1 | Mã QR đổi sau 15 giây và ký HMAC-SHA256 hạn chế được việc dùng lại ảnh chụp và giả mạo mã đến mức nào? | Tỉ lệ từ chối mã hết hạn; tỉ lệ từ chối token sai chữ ký hoặc giả mạo; tỉ lệ chấp nhận token hợp lệ |
| RQ2 | Mô hình dữ liệu trên MongoDB Atlas có đáp ứng ghi đồng thời khi 1.000 lượt quét diễn ra trong 60 giây không, và so với DynamoDB Local thì ra sao? | Độ trễ p50, p95, p99; tỉ lệ lỗi HTTP hoặc giới hạn tần suất; số lượt ghi thành công |
| RQ3 | Chỉ mục unique và cơ chế một thiết bị một lần có chặn được điểm danh trùng và điểm danh hộ khi nhiều yêu cầu đến đồng thời? | Số bản ghi trùng tạo ra trong cùng buổi; số yêu cầu trùng bị từ chối đúng bằng mã HTTP 409 |
| RQ4 | Hệ thống rút ngắn thời gian điểm danh bao nhiêu so với cách truyền thống và mức độ dễ sử dụng ra sao? | Thời gian điểm danh toàn lớp trước và sau; số lượt điều chỉnh thủ công; điểm trung bình thang Likert của SV và GV |

*Nguồn: Nhóm tác giả tổng hợp từ đề cương đề tài.*

### 1.2.3. Phạm vi và giới hạn

Về sản phẩm phần mềm, đề tài hoàn thiện ứng dụng web responsive sử dụng HTML, CSS và JavaScript thuần ở giao diện, vận hành trên Vercel Serverless Functions và MongoDB Atlas, bao gồm: trang quét QR cho SV (không cần đăng nhập), bảng điều khiển GV (quản lý lớp, nhập danh sách bằng văn bản hoặc tệp CSV/TXT, mở buổi QR động, điểm danh thủ công, thống kê 7 ngày, cảnh báo vắng, xuất CSV và in), cùng trang quản trị viên (quản lý tài khoản, cấp quyền 3 mức, giám sát cảnh báo rủi ro, nhật ký audit và chế độ bảo trì).

Ngoài phạm vi thực hiện gồm ứng dụng di động native, nhận dạng danh tính khuôn mặt so sánh với ảnh thẻ SV (Mức 3 chỉ kiểm tra chuyển động khuôn mặt sống), và kết nối tự động với CSDL đào tạo chính thức của Trường. Việc đối chiếu giữa MongoDB Atlas và DynamoDB chỉ đặt ở mức nguyên mẫu chứng minh khả thi (PoC), trong đó MongoDB Atlas là hệ lưu trữ chính thức của hệ thống.

## 1.3. Công nghệ và công cụ sử dụng

### 1.3.1. Tổng hợp công nghệ

Các công nghệ và thư viện trong Bảng 1.3 được đối chiếu trực tiếp từ tệp cấu hình `package.json` và mã nguồn dự án.

**Bảng 1.3. Công nghệ và thư viện sử dụng**

| Thành phần | Công nghệ / Phiên bản | Vai trò trong hệ thống |
| :--- | :--- | :--- |
| Nền tảng máy chủ | Node.js (CommonJS) | Môi trường thực thi mã nguồn phía máy chủ |
| Khung ứng dụng web | `express` (`^5.3.0`) | Định tuyến API REST, chuỗi middleware và phục vụ tệp tĩnh |
| Cơ sở dữ liệu | MongoDB Atlas; `mongodb` (`^7.9.1`) | Lưu trữ 7 collection, thực thi chỉ mục unique và TTL |
| Xác thực và mật khẩu | `jsonwebtoken` (`^9.0.3`), `bcryptjs` (`^3.0.3`), `cookie-parser` (`^1.4.7`) | Tạo/kiểm tra phiên JWT trong cookie; băm mật khẩu (cost 10) |
| Bảo mật HTTP | `helmet` (`^8.3.0`), `cors` (`^2.8.6`), `express-rate-limit` (`^8.7.5`) | Thiết lập chính sách bảo mật nội dung (CSP), CORS và giới hạn tần suất |
| Mã QR và mạng | `qrcode` (`^1.5.4`), `ipaddr.js` (`^2.5.0`) | Sinh ảnh QR dạng Data URL; chuẩn hóa IPv4/IPv6 và tách dải `/24` |
| Tải tệp, gửi thư, cấu hình | `multer` (`^2.5.0`), `nodemailer` (`^10.6.1`), `dotenv` (`^18.0.10`) | Nhận ảnh đại diện/minh chứng trong bộ nhớ; gửi OTP qua SMTP hoặc Resend API; nạp biến môi trường |
| Giao diện người dùng | HTML, CSS, JavaScript thuần; Tailwind CSS (CDN) | Ba phân hệ giao diện: SV (`/scan`), GV (`/`), quản trị (`/admin`) |
| Kiểm tra khuôn mặt | MediaPipe Face Landmarker (`@mediapipe/tasks-vision@0.10.14`) và Canvas Motion | Nhận biết chớp mắt, quay đầu trên trình duyệt với nhánh dự phòng chuyển động canvas |
| Hạ tầng triển khai | Vercel Serverless Functions | Đóng gói và vận hành ứng dụng Express qua `api/index.js` |
| Kiểm thử hiệu năng | Grafana k6 | Mô phỏng kịch bản tải 1.000 lượt điểm danh trong 60 giây |

*Nguồn: Tệp `package.json`, `README.md` và mã nguồn hệ thống.*

### 1.3.2. HMAC và nguyên lý khe thời gian của TOTP

HMAC là cơ chế tạo mã xác thực thông điệp dựa trên hàm băm mật mã và khóa bí mật dùng chung, được chuẩn hóa trong RFC 2104 [3]. Thuật toán TOTP (RFC 6238) [4] chia trục thời gian thành các khe có độ dài cố định để tạo mã thay đổi định kỳ mà không cần đồng bộ trạng thái liên tục. Hệ thống vận dụng nguyên lý chia khe thời gian kết hợp chữ ký HMAC-SHA256 để bảo vệ đường dẫn điểm danh: mỗi buổi học sở hữu một khóa bí mật ngẫu nhiên 32 byte lưu trên máy chủ, chỉ số khe tính từ thời điểm bắt đầu buổi theo đồng hồ máy chủ, và chữ ký được đối chiếu bằng hàm so sánh hằng thời gian `crypto.timingSafeEqual` nhằm ngăn tấn công suy đoán dựa trên thời gian phản hồi.

### 1.3.3. NoSQL, khóa phân vùng và chỉ mục unique

Trong các hệ CSDL NoSQL phân tán theo kiến trúc khóa phân vùng như hệ sinh thái Dynamo [5], [6], khi lượng lớn thao tác ghi dồn vào cùng một phân vùng hoặc khóa nóng, hiệu năng ghi có thể suy giảm do hiện tượng điểm nóng [7]. Tài liệu Amazon DynamoDB [5] khuyến nghị phân tán đều khóa phân vùng và dùng biểu thức điều kiện (`ConditionExpression`) để chống ghi đè trùng lặp. Trên MongoDB Atlas [8], đề tài thiết kế lược đồ tài liệu theo mẫu truy cập và sử dụng trực tiếp chỉ mục unique kết hợp (compound unique index) để ngăn ghi trùng nguyên tử ngay trong thao tác `insertOne`, đồng thời dùng chỉ mục TTL (`expireAfterSeconds: 0`) để CSDL tự động dọn dẹp mã OTP quên mật khẩu khi hết hạn.

Về mặt lý thuyết, mục tiêu 1.000 lượt quét trong 60 giây tương đương trung bình khoảng 16,7 lượt/giây, thấp hơn đáng kể ngưỡng giới hạn thông lượng cơ sở trên mỗi phân vùng được công bố trong tài liệu DynamoDB [5]. Do đó, mức độ đáp ứng thực tế của kiến trúc được kết luận dựa trên số liệu đo thực nghiệm thay vì giả định trước.

### 1.3.4. Nhận biết chuyển động khuôn mặt trên trình duyệt

Ở mức bảo mật cao nhất (Mức 3), trình duyệt thực hiện phát hiện chuyển động khuôn mặt trực tiếp trên thiết bị người dùng bằng mô hình MediaPipe Face Landmarker [9] tải qua CDN (thời gian chờ tối đa 2.500 ms), giúp tính toán chỉ số nhắm/mở mắt (`eyeBlinkLeft`, `eyeBlinkRight`) và góc xoay đầu theo trục ngang (`yaw`) mà không phải truyền luồng video liên tục lên máy chủ. Trong trường hợp thiết bị không tải kịp mô hình hoặc bị chặn CDN, mã nguồn giao diện (`public/js/scan.js`) tự động chuyển sang nhánh dự phòng `canvas-motion` để kiểm tra độ sáng hợp lệ và sai khác điểm ảnh giữa 3 khung hình liên tiếp cách nhau 600 ms. Máy chủ chỉ tiếp nhận 2–3 khung hình đại diện để kiểm tra tính khác biệt nhị phân (loại ảnh tĩnh) và cấp token ngắn hạn, không lưu trữ khung hình khuôn mặt vào CSDL.

### 1.3.5. Triển khai serverless trên Vercel

Vercel Serverless Functions [10] kích hoạt hàm thực thi theo từng yêu cầu HTTP và không duy trì tiến trình thường trực. Để tránh mở lại kết nối TCP tới MongoDB Atlas ở mỗi lượt gọi API, mô-đun `src/config/db.js` lưu trữ đối tượng kết nối dùng chung vào biến toàn cục `globalThis._tdmuMongo` (với `maxPoolSize: 10` và `serverSelectionTimeoutMS: 8000`) để tái sử dụng trong suốt vòng đời container ấm. Tệp `vercel.json` cấu hình chuyển mọi đường dẫn về `api/index.js` và đính kèm toàn bộ thư mục giao diện `public/**`.

---

# CHƯƠNG 2. PHÂN TÍCH VÀ THIẾT KẾ HỆ THỐNG

## 2.1. Phân tích yêu cầu hệ thống

### 2.1.1. Tác nhân và ca sử dụng

Hệ thống phục vụ ba nhóm người dùng tương ứng với ba luồng nghiệp vụ tách biệt:
- **Sinh viên:** không cần đăng ký hay đăng nhập tài khoản; chỉ cần dùng điện thoại quét mã QR hiển thị trên màn hình lớp học để mở trang điểm danh `/scan?t=...`, hoàn tất các yêu cầu xác thực theo cấu hình buổi học và gửi biểu mẫu.
- **Giảng viên:** tự đăng ký tài khoản bằng email hợp lệ bất kỳ; tài khoản mới mặc định ở trạng thái *Không có quyền* và cần quản trị viên cấp quyền *Chỉ xem* hoặc *Thay đổi* trước khi thao tác quản lý lớp, tạo buổi QR, theo dõi trực tiếp, điểm danh thủ công hoặc xuất báo cáo.
- **Quản trị viên:** sở hữu tài khoản quản trị mặc định được hệ thống tự động khởi tạo trong lần kết nối CSDL đầu tiên (hoặc các email cấu hình qua biến môi trường `ADMIN_EMAILS`), có toàn quyền quản lý người dùng, cấp quyền, giám sát cảnh báo gian lận, xem nhật ký audit và bật chế độ bảo trì.

Sơ đồ ca sử dụng tổng quát được minh họa tại Hình 2.1.

```mermaid
flowchart LR
  GV["Giảng viên"] --- UC1(["Quản lý lớp, nhập danh sách"])
  GV --- UC2(["Tạo buổi, trình chiếu QR động"])
  GV --- UC3(["Điểm danh thủ công, xóa bản ghi"])
  GV --- UC4(["Thống kê, tổng kết, xuất CSV / in"])
  GV --- UC5(["Đăng ký, đăng nhập, quên mật khẩu (OTP)"])

  AD["Quản trị viên"] --- UC5
  AD --- UC6(["Nhật ký audit, chế độ bảo trì"])
  AD --- UC7(["Quản lý tài khoản, cấp quyền 3 mức"])
  AD --- UC8(["Theo dõi cảnh báo rủi ro gian lận"])

  SV["Sinh viên"] --- UC9(["Quét QR và điểm danh"])
  UC9 -. "<<include>>" .-> UC10(["Xác thực WiFi / GPS / khuôn mặt"])
```

**Hình 2.1. Sơ đồ ca sử dụng của hệ thống** *(minh họa tương ứng sơ đồ Use Case trong tệp Word)*  
*Nguồn: Nhóm tác giả thiết kế theo các chức năng đã cài đặt.*

### 2.1.2. Yêu cầu chức năng

Các yêu cầu chức năng cốt lõi của hệ thống được hệ thống hóa trong Bảng 2.1.

**Bảng 2.1. Yêu cầu chức năng chính**

| Mã | Mô tả yêu cầu chức năng | Tác nhân |
| :-: | :--- | :--- |
| FR01 | Quét mã QR, nhập email hợp lệ, họ tên, MSSV (đúng 13 chữ số) và nhận phản hồi kết quả (thành công, đã điểm danh, hết hạn) | Sinh viên |
| FR02 | Đính kèm ảnh minh chứng tùy chọn (tự động nén trên trình duyệt, giới hạn dưới 4 MB); thực hiện kiểm tra WiFi, GPS, chuyển động khuôn mặt theo mức bảo mật của buổi | Sinh viên |
| FR03 | Đăng ký, đăng nhập (tùy chọn ghi nhớ 30 ngày), cập nhật hồ sơ/ảnh đại diện (dưới 2 MB), đổi mật khẩu và khôi phục mật khẩu bằng OTP 3 bước qua email | Giảng viên, Quản trị viên |
| FR04 | Quản lý lớp học phần; nhập danh sách SV bằng dán văn bản hoặc tệp `.csv`/`.txt`; cấu hình tổng số buổi (1–200); sửa thông tin hoặc xóa lớp | Giảng viên (Thay đổi) |
| FR05 | Tạo buổi điểm danh với mã lớp, tên học phần, năm học, học kỳ (`HK1`, `HK2`, `HK Hè`), thời lượng 1–10 phút, mức bảo mật 1–3, bật/tắt GPS (bán kính 30–1.000 m); đóng, mở lại hoặc xóa buổi đã đóng | Giảng viên (Thay đổi) |
| FR06 | Trình chiếu mã QR tự đổi mỗi 15 giây (đếm ngược thời gian còn lại) và cập nhật danh sách SV điểm danh theo thời gian thực | Giảng viên (Thay đổi) |
| FR07 | Điểm danh thủ công cho SV gặp sự cố (tạo bản ghi gắn cờ `manualByLecturer`) hoặc xóa bản ghi điểm danh của buổi | Giảng viên (Thay đổi), Quản trị viên |
| FR08 | Xem lịch sử theo lớp/theo ngày, thống kê 7 ngày gần nhất, bảng tổng kết chuyên cần kèm cảnh báo vắng (từ 15% và từ 20%), xuất CSV (chống lỗi font/công thức) và in bảng | Giảng viên (Chỉ xem trở lên), Quản trị viên |
| FR09 | Chấm điểm rủi ro gian lận thang 0–100 cho mỗi lượt điểm danh tự động và lưu danh sách lý do cảnh báo | Hệ thống |
| FR10 | Xem tổng quan hệ thống; thêm, sửa, khóa/mở khóa, đặt lại mật khẩu, xóa tài khoản và cấp 3 mức quyền; quản lý toàn bộ buổi; theo dõi cảnh báo rủi ro, nhật ký audit và bật chế độ bảo trì | Quản trị viên |

*Nguồn: Nhóm tác giả tổng hợp từ đề cương và mã nguồn hiện hành.*

### 2.1.3. Yêu cầu phi chức năng

Bảng 2.2 tóm tắt các yêu cầu phi chức năng về hiệu năng, chi phí, bảo mật và khả năng vận hành.

**Bảng 2.2. Yêu cầu phi chức năng**

| Nhóm yêu cầu | Nội dung cụ thể |
| :--- | :--- |
| Hiệu năng | Đáp ứng kịch bản 1.000 lượt quét trong 60 giây (~16,7 yêu cầu/giây) với độ trễ p50, p95, p99 và tỉ lệ lỗi được kiểm chứng qua k6 |
| Chi phí | Tối ưu để vận hành trên gói miễn phí của Vercel và MongoDB Atlas; kết nối được tái sử dụng để hạn chế tiêu tốn tài nguyên serverless |
| Bảo mật | Mã QR ký HMAC-SHA256 hết hạn nhanh; mật khẩu băm `bcryptjs`; tiêu đề HTTP bảo mật `helmet`/CSP; giới hạn tần suất cho đăng nhập, OTP và gửi điểm danh; phân quyền RBAC |
| Khả dụng | Giao diện responsive chạy trực tiếp trên trình duyệt điện thoại, không cần cài ứng dụng; hỗ trợ điểm danh thủ công dự phòng |
| Khả năng kiểm toán | Các thao tác quản trị và xác thực được ghi vào `audit_logs`; bản ghi điểm danh lưu kèm điểm rủi ro và các lý do phát hiện |
| Quyền riêng tư | Tọa độ GPS, ảnh minh chứng và thử thách khuôn mặt chỉ phục vụ kiểm tra buổi học; không lưu trữ khung hình thử thách khuôn mặt và không nhận dạng danh tính |

*Nguồn: Nhóm tác giả.*

## 2.2. Thiết kế tổng thể hệ thống

### 2.2.1. Kiến trúc tổng thể

Hệ thống được tổ chức theo kiến trúc phân tầng (trình bày – xử lý nghiệp vụ – lưu trữ) triển khai trên mô hình serverless (Hình 2.2). Ở tầng trình bày, trình duyệt trên điện thoại của SV và trình duyệt trên máy tính/điện thoại của GV, quản trị viên giao tiếp qua giao thức HTTPS với ứng dụng Express 5 đóng gói thành Vercel Serverless Function (`api/index.js`). Ở tầng xử lý, các yêu cầu đi qua lớp bảo vệ (`helmet`, `cors`, `express-rate-limit`, middleware kết nối CSDL, middleware kiểm tra chế độ bảo trì và xác thực JWT/RBAC) trước khi tới các nhóm route và dịch vụ nghiệp vụ. Tầng lưu trữ đặt trên cụm MongoDB Atlas, trong khi gửi email OTP sử dụng dịch vụ Resend HTTPS API hoặc SMTP (và cơ chế Direct MX cổng 25 ở môi trường cục bộ không dùng Vercel). Riêng thuật toán nhận biết chuyển động khuôn mặt chạy cục bộ hoàn toàn trong trình duyệt SV.

```mermaid
flowchart TB
  subgraph Client["Máy khách (Trình duyệt điện thoại / máy tính)"]
    SV["Sinh viên (/scan?t=...)<br/>MSSV, email, WiFi, GPS, khuôn mặt"]
    MP["MediaPipe Face Landmarker /<br/>Canvas Motion (trình duyệt)"]
    GV["Giảng viên (/)<br/>Trình chiếu QR, lớp, thống kê"]
    AD["Quản trị viên (/admin)<br/>RBAC, bảo trì, audit, rủi ro"]
    SV <--> MP
  end

  subgraph Server["Vercel Serverless Function – Express 5 (api/index.js)"]
    MW["Middleware<br/>helmet · cors · cookie-parser · connectDb<br/>maintenanceMode · JWT & RBAC · rate-limit"]
    RT["Routes<br/>/health · /api/system-status · /api/auth<br/>/api/sessions · /api/attendance · /api/admin · /api/me, /api/stats/lecturer"]
    SVC["Services<br/>qrService · securityService · riskService<br/>authService · mailService · auditService"]
    MW --> RT --> SVC
  end

  Client -- "HTTPS / REST JSON" --> MW
  SVC --> DB[("MongoDB Atlas<br/>7 collection · 14 index")]
  SVC --> MAIL(["SMTP Gmail / Resend API<br/>(OTP quên mật khẩu)"])
```

**Hình 2.2. Kiến trúc tổng thể của hệ thống** *(đã đồng bộ đường dẫn API theo mã nguồn `src/app.js`)*  
*Nguồn: Nhóm tác giả.*

### 2.2.2. Tổ chức mã nguồn

Cấu trúc mã nguồn được phân chia rõ trách nhiệm giữa điểm khởi chạy, cấu hình, middleware, định tuyến, dịch vụ nghiệp vụ và giao diện tĩnh (Bảng 2.3).

**Bảng 2.3. Tổ chức thư mục mã nguồn**

| Thư mục / Tệp | Vai trò trong dự án |
| :--- | :--- |
| `api/index.js`, `vercel.json` | Điểm vào của Vercel Serverless Function và cấu hình chuyển hướng toàn bộ yêu cầu về Express |
| `src/server.js` | Khởi chạy máy chủ HTTP cục bộ (lắng nghe cổng `4000`, tự dò IP mạng LAN) |
| `src/app.js` | Cấu hình `trust proxy`, `helmet` CSP, `cors`, phục vụ tệp tĩnh, endpoint `/health`, middleware kết nối CSDL và chế độ bảo trì, gắn các nhóm route |
| `src/config/env.js`, `src/config/db.js` | Nạp biến môi trường; quản lý pool kết nối MongoDB toàn cục, tạo 14 chỉ mục và khởi tạo tài khoản Admin mặc định |
| `src/middleware/auth.js` | Xác thực JWT cookie `tdmu_auth`, đối chiếu trạng thái khóa/quyền thực tế trong DB (`requireAuth`, `requireAdmin`, `requireLecturerView`, `requireLecturerEdit`) |
| `src/routes/` | Năm mô-đun định tuyến: `authRoutes.js`, `sessionRoutes.js`, `attendanceRoutes.js`, `statsRoutes.js`, `adminRoutes.js` |
| `src/services/` | Sáu dịch vụ: `qrService.js`, `securityService.js`, `riskService.js`, `authService.js`, `mailService.js`, `auditService.js` |
| `public/` | Giao diện web tĩnh: `index.html`, `scan.html`, `admin.html`, `login.html`, `change-password.html` cùng thư mục `css/` và `js/` |

*Nguồn: Cấu trúc tệp thực tế của dự án.*

### 2.2.3. Kết nối cơ sở dữ liệu trong môi trường serverless

Mỗi yêu cầu gửi tới `/api` đi qua middleware gọi hàm `connectDb(config.mongodbUri)`. Hàm này kiểm tra trạng thái cache trong `globalThis._tdmuMongo`; nếu đã tồn tại đối tượng `database` sẽ trả về ngay mà không bắt tay lại với cụm MongoDB Atlas. Khi khởi động nguội (cold start), hệ thống khởi tạo `MongoClient` với `maxPoolSize: 10` và `serverSelectionTimeoutMS: 8000`, đồng bộ toàn bộ chỉ mục qua `createIndexes(db)` và bảo đảm tồn tại tài khoản quản trị mặc định qua `ensureDefaultAdmin(db)`. Nếu quá trình kết nối thất bại, hệ thống trả về HTTP `503` cùng thông báo lỗi kết nối CSDL.

## 2.3. Thiết kế mã QR động và xác thực HMAC

### 2.3.1. Khe thời gian

Thời gian hiệu lực của mã QR được chia thành các khe liên tiếp có độ dài $T$ giây tính từ thời điểm bắt đầu buổi học theo đồng hồ máy chủ:

$$\text{slot} = \max\left(0, \left\lfloor \frac{t_{\text{hiện tại}} - t_{\text{bắt đầu}}}{1000 \times T} \right\rfloor \right)$$

Hệ thống sử dụng mặc định $T = 15$ giây (biến môi trường `QR_INTERVAL_SECONDS` được ràng buộc an toàn trong khoảng 10 đến 30 giây). Để tránh từ chối oan các lượt quét khi SV vừa hướng camera vào thời điểm giao thời giữa hai khe hoặc chịu độ trễ mạng nhẹ, hàm `verifyToken` chấp nhận cả **khe hiện tại** và **khe liền trước** (`slot === current` hoặc `slot === current - 1`), đồng thời gắn biến `slotLag = current - slot` để phục vụ tính điểm rủi ro nếu quét ở khe trễ. Do đó, một mã QR hiển thị trên màn hình có thời gian sống thực tế từ 15 giây đến tối đa dưới 30 giây tùy thời điểm SV bắt được mã trong khe (Hình 2.3).

```mermaid
flowchart LR
  S0["Khe n-2<br/>(Bị từ chối: hết hạn)"] --- S1["Khe n-1<br/>(Chấp nhận - độ trễ slotLag = 1)"] --- S2["Khe n hiện tại<br/>(Chấp nhận - đúng khe slotLag = 0)"] --- S3["Khe n+1<br/>(Bị từ chối: tương lai)"]
```

**Hình 2.3. Khe thời gian và cửa sổ chấp nhận của một mã QR (T = 15 giây)**  
*Nguồn: Nhóm tác giả thiết kế theo hàm `getCurrentSlot` và `verifyToken` trong `src/services/qrService.js`.*

### 2.3.2. Cấu trúc token và quy trình kiểm tra

Khi GV mở buổi điểm danh, máy chủ sinh khóa bí mật ngẫu nhiên 32 byte (`crypto.randomBytes(32).toString('hex')`, dài 64 ký tự hex) lưu riêng trong collection `sessions` và không bao giờ trả khóa này về trình duyệt. Đường dẫn gắn trong mã QR có dạng `/scan?t=<token>`, trong đó `<token>` cấu tạo gồm hai phần ngăn cách bởi dấu chấm: `base64url(sessionId + "." + slot) + "." + sig`, với `sig` là giá trị `HMAC-SHA256` mã hóa `base64url` của phần tải gốc ký bằng khóa bí mật buổi học. Quy trình kiểm tra trên máy chủ gồm năm bước tuần tự:
1. Kiểm tra định dạng chuỗi hai phần, giải mã `base64url` phần tải và tách `sessionId`, `slot` (bắt buộc là số nguyên không âm).
2. Đối chiếu `sessionId` trong token khớp với `_id` của buổi học đang truy vấn.
3. Tính lại chữ ký kỳ vọng bằng khóa bí mật 32 byte của buổi và so khớp bằng `crypto.timingSafeEqual`.
4. Tính chỉ số khe hiện tại theo đồng hồ máy chủ; chấp nhận nếu `slot` thuộc `{current, current - 1}`.
5. Kiểm tra trạng thái buổi còn đang mở (`status === 'open'`) và chưa vượt quá mốc thời gian kết thúc `endsAt`.

### 2.3.3. Các token phụ

Do mã QR trên màn hình thay đổi mỗi 15 giây trong khi SV cần thời gian nhập họ tên, MSSV, chụp minh chứng hoặc xác thực khuôn mặt, hệ thống cấp bổ sung hai token ngắn hạn gắn chặt với cặp `(sessionId, deviceId)` và ký bằng chính khóa bí mật của buổi (Bảng 2.4). Nhờ cơ chế này, sau khi vượt qua bước `GET /api/attendance/info`, SV có cửa sổ 90 giây hoàn tất biểu mẫu mà không bị lỗi khi mã QR trên máy chiếu nhảy sang khe mới.

**Bảng 2.4. Các loại token trong hệ thống**

| Loại token | Thành phần được ký | Thời hạn | Vai trò trong luồng xử lý |
| :--- | :--- | :--- | :--- |
| Token QR | `sessionId`, `slot` | Khe hiện tại và khe liền trước (15–30 giây) | Xác nhận người quét đang nhìn thấy mã hiển thị tại lớp; vô hiệu hóa ảnh chụp cũ |
| `scanToken` | `sessionId`, `deviceId`, `exp`, `challengeCode`, `issuedAtMs`, `slotLag` | 90 giây | Duy trì phiên điền biểu mẫu gắn với một thiết bị; đo thời gian điền (`fillDurationMs`) và lưu thử thách khuôn mặt được giao |
| `faceVerifyToken` | `sessionId`, `deviceId`, `exp` | 3 phút | Chứng nhận thiết bị đã hoàn thành bước `POST /api/attendance/verify-face` ở Mức 3 |

*Nguồn: Mã nguồn `src/services/qrService.js` và `src/services/securityService.js`.*

### 2.3.4. Phân tích khả năng chống tấn công

Thiết kế trên ngăn chặn hiệu quả bốn dạng tấn công thường gặp đối với hệ thống QR tĩnh: (1) dùng lại ảnh chụp cũ quá 30 giây bị từ chối vì `slot` nằm ngoài cửa sổ `{current, current - 1}`; (2) tự tạo token giả mạo bị loại do không có khóa bí mật 32 byte để tính chữ ký HMAC-SHA256 hợp lệ; (3) chỉnh sửa chỉ số `slot` trong phần tải nhưng giữ nguyên chữ ký cũ sẽ làm chữ ký tính lại không khớp; (4) so sánh chữ ký bằng `timingSafeEqual` loại bỏ rò rỉ thông tin theo độ trễ từng byte. Tuy nhiên, hệ thống vẫn tồn tại giới hạn cố hữu: một SV tại lớp vẫn có thể chụp màn hình rồi chuyển tiếp tức thời cho bạn ở ngoài trong vòng chưa đầy 30 giây khi khe còn hiệu lực. Để giảm thiểu hành vi này, đề tài bổ sung các lớp kiểm tra tại mục 2.5 thay vì tuyên bố loại bỏ hoàn toàn.

## 2.4. Thiết kế dữ liệu NoSQL

### 2.4.1. Mẫu truy cập dữ liệu

Khác với cách thiết kế cơ sở dữ liệu quan hệ chuẩn hóa bảng trước, đề tài xuất phát từ các mẫu truy cập đọc/ghi thực tế của nghiệp vụ điểm danh (Bảng 2.5) để quyết định cấu trúc collection và bộ chỉ mục tối ưu.

Qua đối chiếu trực tiếp mã nguồn `src/app.js`, `src/routes/attendanceRoutes.js` và `src/services/riskService.js`:
- Ở **Mức 1 và Mức 2**, mỗi lượt SV điểm danh từ lúc quét (`GET /info`) đến khi gửi xong (`POST /submit`) phát sinh đúng **8 thao tác CSDL** (`7 đọc + 1 ghi`), gồm: 3 lần đọc ở `/info` (`system_settings.findOne`, `sessions.findOne`, `attendance.findOne`), và 4 lần đọc cùng 1 lần ghi ở `/submit` (`system_settings.findOne`, `sessions.findOne`, `attendance.findOne`, `attendance.find` trong 30 giây để chấm rủi ro, và `attendance.insertOne`).
- Ở **Mức 3**, bước xác thực khuôn mặt (`POST /verify-face`) thực hiện thêm 3 lần đọc (`system_settings.findOne`, `sessions.findOne`, `attendance.findOne`), nâng tổng số thao tác cho mỗi lượt SV lên **11 thao tác CSDL** (`10 đọc + 1 ghi`).

Như vậy, kịch bản thử tải 1.000 lượt quét ở Mức 1 trong 60 giây tạo ra khoảng 8.000 thao tác CSDL (7.000 đọc và 1.000 ghi), tương ứng trung bình ~133 thao tác/giây tới cụm MongoDB Atlas.

**Bảng 2.5. Mẫu truy cập dữ liệu khi điểm danh**

| Thao tác nghiệp vụ | Collection | Tần suất phát sinh | Chỉ mục hỗ trợ |
| :--- | :--- | :--- | :--- |
| Kiểm tra trạng thái bảo trì | `system_settings` | Mỗi yêu cầu `/api/*` | `_id` (`'global'`) |
| Nạp thông tin buổi và xác thực token | `sessions` | Mỗi lượt `/info`, `/verify-face`, `/submit` | `_id` |
| Kiểm tra thiết bị đã điểm danh trước | `attendance` | Mỗi lượt `/info`, `/verify-face`, `/submit` | `(sessionId, deviceId)` unique |
| Đọc các lượt cùng IP trong 30 giây gần nhất | `attendance` | Mỗi lượt `/submit` | `(sessionId, scannedAt)` |
| Ghi bản ghi điểm danh mới | `attendance` | Một lần mỗi SV thành công | `(sessionId, mssv)` và `(sessionId, deviceId)` unique |
| GV cập nhật danh sách đang trình chiếu | `attendance` | Chu kỳ 3 giây/lần khi mở màn hình QR | `(sessionId, scannedAt: -1)` |
| Thống kê, tổng kết chuyên cần theo lớp | `sessions`, `attendance`, `classConfig` | Khi GV xem thống kê/tổng kết | `(lecturerEmail, startedAt: -1)`, `(classCode, startedAt: -1)`, `(classCode, lecturerEmail)` |

*Nguồn: Nhóm tác giả phân tích trực tiếp từ mã nguồn.*

### 2.4.2. Lược đồ bảy collection

CSDL trên MongoDB Atlas được tổ chức gồm 7 collection: `users`, `sessions`, `attendance`, `classConfig`, `password_resets`, `audit_logs` và `system_settings` (Hình 2.4). Collection `attendance` là nơi tiếp nhận toàn bộ tải ghi đồng thời từ SV; mỗi tài liệu lưu đầy đủ thông tin định danh SV (`mssv`, `name`, `email`), thông số thiết bị/mạng (`deviceId`, `clientIp`, `userAgent`, `screenRes`), thời gian điền (`fillDurationMs`), kết quả vị trí/khuôn mặt (`distanceMeters`, `livenessEngine`, `livenessLatencyMs`), trạng thái đúng giờ (`punctuality`), điểm rủi ro (`riskScore`, `riskLevel`, `riskReasons`), ảnh minh chứng tùy chọn (`proofImageUrl`) hoặc cờ nhập tay (`manualByLecturer`).

```mermaid
erDiagram
  users {
    ObjectId _id
    string email "unique"
    string role "admin | lecturer"
    string permission "edit | view | none"
    string name
    string password "bcrypt"
    boolean disabled
    int defaultSecurityLevel
  }
  sessions {
    ObjectId _id
    string lecturerEmail
    string lecturerName
    string classCode
    string className
    string academicYear
    string semester
    string secret "32 bytes hex"
    string status "open | closed"
    int securityLevel "1 | 2 | 3"
    object geoFence
    string lecturerIp
    string lecturerSubnet
    date startedAt
    date endsAt
    int qrIntervalSeconds
  }
  attendance {
    ObjectId _id
    ObjectId sessionId
    string mssv "13 digits"
    string name
    string email
    string deviceId
    string clientIp
    string userAgent
    string screenRes
    int fillDurationMs
    int distanceMeters
    string punctuality "on_time | late"
    int riskScore "0-100"
    string riskLevel "low | medium | high"
    array riskReasons
    string livenessEngine
    int livenessLatencyMs
    string proofImageUrl
    boolean manualByLecturer
    date scannedAt
  }
  classConfig {
    ObjectId _id
    string classCode
    string lecturerEmail
    array roster
    int totalSessions
  }
  password_resets {
    ObjectId _id
    string email "unique"
    string otpHash "SHA-256"
    date expiresAt "TTL"
    int attempts
    boolean verified
  }
  audit_logs {
    ObjectId _id
    string actorEmail
    string actorRole
    string action
    string target
    string details
    string ip
    date createdAt
  }
  system_settings {
    string _id "global"
    boolean maintenanceMode
    string announcement
  }

  users ||--o{ sessions : "lecturerEmail (1-n)"
  users ||--o{ classConfig : "lecturerEmail (1-n)"
  users ||--o| password_resets : "email (1-1)"
  sessions ||--o{ attendance : "sessionId (1-n)"
  users ..> audit_logs : "ghi nhật ký"
  users ..> system_settings : "cập nhật"
```

**Hình 2.4. Lược đồ quan hệ giữa bảy collection** *(đồng bộ đầy đủ trường dữ liệu theo mã nguồn)*  
*Nguồn: Nhóm tác giả.*

### 2.4.3. Chỉ mục unique, chỉ mục TTL và chống ghi trùng

Khi thiết lập kết nối lần đầu, hàm `createIndexes(db)` trong `src/config/db.js` tạo **14 chỉ mục** trên 6 collection (riêng `system_settings` chỉ sử dụng khóa chính mặc định `_id = 'global'`), được tổng hợp trong Bảng 2.6.

**Bảng 2.6. Các chỉ mục được tạo khi khởi tạo kết nối**

| Collection | Chỉ mục | Chức năng |
| :--- | :--- | :--- |
| `users` | `email` (unique); `role` | Bảo đảm mỗi email là duy nhất; hỗ trợ lọc theo vai trò |
| `sessions` | `(lecturerEmail, startedAt: -1)`; `(classCode, startedAt: -1)` | Truy vấn nhanh danh sách buổi của GV và lịch sử từng lớp |
| `attendance` | `(sessionId, mssv)` unique | Chặn ghi trùng: mỗi MSSV chỉ có một bản ghi trong một buổi |
| `attendance` | `(sessionId, deviceId)` unique, bộ lọc một phần `deviceId: { $type: 'string' }` | Chặn một thiết bị điểm danh hộ nhiều SV trong cùng buổi; bản ghi GV nhập tay mang `deviceId` dạng `manual-<MSSV>` nên không xung đột với thiết bị thật |
| `attendance` | `(sessionId, scannedAt: -1)`; `email`; `(mssv, scannedAt: -1)`; `scannedAt: -1` | Hiển thị danh sách theo thời gian mới nhất; tra cứu theo email/SV |
| `password_resets` | `email` (unique); `expiresAt` (TTL, `expireAfterSeconds: 0`) | Giữ tối đa một phiên OTP cho mỗi email; tự động xóa bản ghi khi quá hạn |
| `classConfig` | `(classCode, lecturerEmail)` unique | Mỗi GV lưu một cấu hình sĩ số/tổng số buổi cho từng mã lớp |
| `audit_logs` | `createdAt: -1` | Đọc nhanh 100 bản ghi nhật ký bảo mật mới nhất |

*Nguồn: Tệp `src/config/db.js`.*

Cơ chế chống ghi trùng được thực thi theo hai tầng. Tầng thứ nhất kiểm tra sớm bằng `findOne` theo `(sessionId, deviceId)` ở cả `/info` và `/submit` để phản hồi nhanh cho thiết bị đã quét. Tầng chặn cuối cùng nằm ở CSDL: nếu hai yêu cầu song song cùng một MSSV hoặc cùng một thiết bị vượt qua bước kiểm tra sớm tại cùng thời điểm (race condition), thao tác ghi `insertOne` đến sau sẽ vấp phải chỉ mục unique, phát sinh mã lỗi `11000` (`DuplicateKey`) và máy chủ bắt lỗi trả về chính xác HTTP `409`. Do việc kiểm tra khóa và ghi nằm trong cùng một thao tác nguyên tử của chỉ mục CSDL, hệ thống triệt tiêu khoảng hở giữa kiểm tra và ghi.

### 2.4.4. Đối chiếu thiết kế với DynamoDB

Bảng 2.7 đối chiếu cơ chế chống ghi trùng và tổ chức truy vấn giữa Amazon DynamoDB và MongoDB Atlas dựa trên tài liệu kỹ thuật chính thức của hai hệ quản trị [5], [8].

**Bảng 2.7. Đối chiếu thiết kế chống ghi trùng giữa DynamoDB và MongoDB**

| Tiêu chí so sánh | Amazon DynamoDB (theo [5]) | MongoDB Atlas (theo [8]) |
| :--- | :--- | :--- |
| Chống ghi trùng theo khóa | Ghi có điều kiện (`ConditionExpression`) trên khóa phân vùng và khóa sắp xếp | Hai chỉ mục unique độc lập trên cùng collection; trả mã lỗi `11000` |
| Ràng buộc hai thuộc tính độc lập (`mssv` và `deviceId`) | Cần thiết kế bổ sung (giao dịch nhiều mục `TransactWriteItems` hoặc bảng phụ) | Hỗ trợ trực tiếp hai chỉ mục unique song song trên cùng bảng `attendance` |
| Rủi ro điểm nóng phân vùng | Giới hạn thông lượng theo từng phân vùng; cần tính toán phân bổ đều khóa phân vùng | Phụ thuộc tài nguyên cụm và gói dịch vụ; tối ưu qua chỉ mục ghép phù hợp truy vấn |
| Truy vấn tổng hợp và thống kê | Cần thiết kế thêm chỉ mục phụ toàn cục (GSI) hoặc sao chép dữ liệu | Hỗ trợ linh hoạt `$lookup`, `$group` trong Aggregation Pipeline |

*Nguồn: Nhóm tác giả đối chiếu từ tài liệu [5], [8].*

## 2.5. Thiết kế các lớp kiểm tra chống điểm danh hộ

### 2.5.1. Ba mức bảo mật và tùy chọn GPS

GV lựa chọn mức bảo mật mặc định trong hồ sơ cá nhân hoặc chọn riêng cho từng buổi khi tạo phiên; mức cao bao hàm đầy đủ kiểm tra của các mức thấp hơn (Bảng 2.8). Luồng xử lý chi tiết một lượt điểm danh từ khi SV mở đường dẫn QR tới lúc ghi vào CSDL được minh họa ở Hình 2.5.

**Bảng 2.8. Ba mức bảo mật điểm danh và tùy chọn GPS**

| Mức / Tùy chọn | Kiểm tra áp dụng | Cơ chế triển khai trong mã nguồn |
| :--- | :--- | :--- |
| Mức 1 (Cơ bản) | Token QR hợp lệ; MSSV 13 chữ số; email đúng định dạng; một thiết bị một lượt trong buổi | Lưu `tdmu_device` trong cookie `httpOnly` (365 ngày) kết hợp `localStorage` phía trình duyệt (`tdmu_device_id`, `tdmu_attended_<sessionId>`); trùng thiết bị/MSSV trả `409` |
| Mức 2 (Cùng WiFi) | Toàn bộ Mức 1 kèm kiểm tra cùng mạng WiFi với máy GV | Lưu `lecturerIp` và dải `/24` riêng (`lecturerSubnet`) khi mở buổi; hợp lệ nếu trùng IP công cộng hoặc cùng dải `/24` mạng nội bộ; sai mạng trả `403` |
| Mức 3 (Khuôn mặt) | Toàn bộ Mức 2 kèm thử thách chuyển động khuôn mặt | Giao ngẫu nhiên 1 trong 3 thử thách (`BLINK`, `TURN_LEFT`, `TURN_RIGHT`); nhận biết trên trình duyệt bằng MediaPipe Face Landmarker hoặc dự phòng `canvas-motion`; gửi 2–3 khung hình lên `/verify-face` để cấp `faceVerifyToken` |
| Tùy chọn GPS (Geofencing) | Khoảng cách từ tọa độ SV tới phòng học không vượt bán kính cấu hình | Cho phép cấu hình bán kính `30–1.000 m` (mặc định `100 m`); tính khoảng cách bằng công thức Haversine (bán kính Trái Đất 6.371.000 m); vượt bán kính trả `403` |

*Nguồn: Mã nguồn `src/services/securityService.js`, `src/routes/sessionRoutes.js`, `src/routes/attendanceRoutes.js` và `public/js/scan.js`.*

```mermaid
flowchart TD
  A(["SV quét mã QR trên màn hình GV"]) --> B["GET /api/attendance/info?t=...<br/>Kiểm tra chữ ký HMAC-SHA256 và khe thời gian"]
  B -- "Token sai / hết hạn / đóng buổi / sai WiFi / trùng thiết bị" --> ERR(["Trả về HTTP 400 / 403 / 409"])
  B -- "Hợp lệ" --> C["Cấp scanToken (90 giây, gắn deviceId)<br/>Mức 3: giao thử thách BLINK / TURN_LEFT / TURN_RIGHT"]
  C --> D{"Buổi ở Mức 3?"}
  D -- "Có" --> E["POST /api/attendance/verify-face<br/>Kiểm tra 2-3 khung hình khác nhau -> cấp faceVerifyToken (3 phút)"]
  D -- "Không" --> F["SV điền thông tin (+ GPS nếu bật, + ảnh minh chứng tùy chọn)"]
  E --> F
  F --> G["POST /api/attendance/submit<br/>Kiểm tra scanToken, MSSV 13 số, email, WiFi, GPS, faceVerifyToken"]
  G -- "Vi phạm điều kiện" --> ERR
  G -- "Hợp lệ" --> H["Chấm điểm rủi ro 0-100 (riskService.js)"]
  H --> I["insertOne vào attendance<br/>Chỉ mục unique (sessionId, mssv) và (sessionId, deviceId)"]
  I -- "Thành công" --> OK(["HTTP 201 – Điểm danh thành công"])
  I -- "Lỗi trùng khóa 11000" --> DUP(["HTTP 409 – Đã điểm danh / Thiết bị đã dùng"])
```

**Hình 2.5. Luồng xử lý một lượt điểm danh của sinh viên**  
*Nguồn: Nhóm tác giả tổng hợp từ `src/routes/attendanceRoutes.js`.*

### 2.5.2. Điểm rủi ro gian lận

Bên cạnh các lớp chặn cứng, mô-đun `riskService.js` tính điểm rủi ro từ `0` đến `100` cho mỗi lượt quét nhằm hỗ trợ GV hậu kiểm (Bảng 2.9). Điểm số được phân làm ba mức cảnh báo: thấp (`< 25`), trung bình (`25–54`) và cao (`>= 55`). Điểm rủi ro chỉ mang tính cảnh báo, không tự động từ chối điểm danh của SV; tuy nhiên, các tín hiệu thuộc nhóm cụm mạng có thể bị kích hoạt khi lớp đông dùng chung một IP công cộng sau chuyển đổi địa chỉ mạng (NAT) của WiFi Trường.

**Bảng 2.9. Tín hiệu và trọng số của điểm rủi ro**

| Tín hiệu phát hiện | Điểm cộng | Nhóm tín hiệu |
| :--- | :---: | :--- |
| Thời gian hoàn thành biểu mẫu quá nhanh (`fillDurationMs < 1.500 ms`) | +35 | Tốc độ |
| Gửi sát ngưỡng hết hạn `scanToken` (`fillDurationMs > 75.000 ms`) | +10 | Tốc độ |
| Thiếu `User-Agent` hoặc khớp công cụ tự động (`headless`, `selenium`, `puppeteer`, `playwright`, `curl`, `wget`...) | +40 | Toàn vẹn thiết bị |
| Thiếu thông tin độ phân giải màn hình (`screenRes`) | +10 | Toàn vẹn thiết bị |
| Quét mã QR ở khe liền trước (`qrSlotLag > 0`) | +10 | Mã QR |
| Tọa độ GPS nằm sát rìa vùng cho phép (`distanceMeters > 0,8 × radiusMeters`) | +15 | Vị trí |
| Đã có lượt dùng cùng IP, cùng `User-Agent` và cùng `screenRes` trong 30 giây trước | +35 | Cụm mạng |
| Phát sinh từ 8 lượt trở lên từ cùng một IP trong 30 giây gần nhất (nếu chưa trùng cấu hình trên) | +15 | Cụm mạng |

*Nguồn: Mã nguồn `src/services/riskService.js`.*

## 2.6. Thiết kế phân quyền và giao diện

### 2.6.1. Phân quyền theo vai trò

Cơ chế RBAC được kiểm tra ở mọi API quản lý thông qua các middleware `requireAuth`, `requireAdmin`, `requireLecturerView` và `requireLecturerEdit` trong `src/middleware/auth.js`. Mỗi yêu cầu xác thực đều truy vấn lại bản ghi người dùng trong `users` để ngăn chặn ngay tài khoản vừa bị khóa hoặc vừa bị thu hồi quyền dù cookie JWT vẫn còn hạn (8 giờ mặc định hoặc 30 ngày khi chọn ghi nhớ). Ma trận phân quyền chi tiết trình bày trong Bảng 2.10.

**Bảng 2.10. Ma trận phân quyền**

| Nhóm chức năng | Quản trị viên | Giảng viên: Thay đổi | Giảng viên: Chỉ xem | Giảng viên: Không có quyền |
| :--- | :---: | :---: | :---: | :---: |
| Tạo, mở, đóng, xóa buổi; quản lý lớp và danh sách | Có | Có | Không | Không |
| Điểm danh thủ công, xóa bản ghi điểm danh | Có | Có | Không | Không |
| Xem lịch sử, thống kê, tổng kết, xuất CSV, in | Có | Có | Có | Không |
| Quản lý tài khoản người dùng, cấp 3 mức quyền | Có | Không | Không | Không |
| Xem nhật ký audit, theo dõi cảnh báo rủi ro | Có | Không | Không | Không |
| Bật/tắt chế độ bảo trì, cập nhật thông báo | Có | Không | Không | Không |

*Nguồn: Mã nguồn `src/middleware/auth.js` và `src/routes/adminRoutes.js`.*

### 2.6.2. Các điểm cuối API chính

Toàn hệ thống cung cấp 45 API endpoint (gồm `/health`, `/api/system-status` và 43 điểm cuối thuộc năm nhóm `/api/auth`, `/api/sessions`, `/api/attendance`, `/api/admin` và `statsRoutes`), trong đó các điểm cuối chính được tóm tắt tại Bảng 2.11.

**Bảng 2.11. Các nhóm điểm cuối API chính**

| Phương thức | Đường dẫn | Chức năng và điều kiện kiểm tra |
| :--- | :--- | :--- |
| `GET` | `/health`, `/api/system-status` | Kiểm tra kết nối MongoDB Atlas; lấy trạng thái bảo trì và thông báo |
| `GET` | `/api/attendance/info?t=` | Công khai; xác thực token QR, WiFi (Mức ≥ 2), kiểm tra trùng thiết bị, cấp `scanToken` |
| `POST` | `/api/attendance/verify-face` | Kiểm tra 2–3 khung hình chuyển động khuôn mặt, cấp `faceVerifyToken` (Mức 3) |
| `POST` | `/api/attendance/submit` | Gửi điểm danh; giới hạn 30 yêu cầu/5 phút/IP; trả `201`, `400`, `403`, `409` hoặc `429` |
| `POST / GET / PATCH / DELETE` | `/api/sessions`, `/:id/status`, `/:id` | Tạo, liệt kê, đóng/mở và xóa buổi điểm danh (GV quyền Thay đổi hoặc Admin) |
| `GET` | `/api/sessions/:id/qr`, `/:id/attendance` | Lấy ảnh QR động kèm giây đếm ngược; lấy danh sách điểm danh buổi |
| `POST / DELETE` | `/api/sessions/:id/attendance`, `/:attendanceId` | Điểm danh thủ công và xóa bản ghi điểm danh (GV quyền Thay đổi hoặc Admin) |
| `GET` | `/api/sessions/summary/:classCode`, `/export`, `/:id/export` | Tổng kết chuyên cần lớp (cảnh báo 15%/20%) và xuất tệp CSV |
| `GET` | `/api/me`, `/api/stats/lecturer` | Lấy thông tin người dùng hiện tại và thống kê 7 ngày, đúng giờ, rủi ro cho GV |
| `POST / PATCH` | `/api/auth/register`, `login`, `logout`, `profile`, `change-password`, `forgot-password`, `verify-otp`, `reset-password`, `security-settings` | Quản lý phiên đăng nhập, hồ sơ, bảo mật mặc định và quy trình OTP quên mật khẩu |
| `GET / POST / PATCH / DELETE` | `/api/admin/overview`, `users`, `sessions`, `settings`, `audit-logs`, `risk-alerts` | Toàn quyền quản trị hệ thống, RBAC, bảo trì, nhật ký và cảnh báo rủi ro |

*Nguồn: Mã nguồn `src/app.js` và thư mục `src/routes/`.*

### 2.6.3. Thiết kế giao diện

Giao diện được xây dựng theo hướng responsive bằng HTML, CSS và JavaScript thuần để hoạt động mượt trên trình duyệt di động và máy tính:
- **Phân hệ sinh viên (`/scan`):** hiển thị thông tin lớp, nhãn mức bảo mật đang áp dụng, khối xin quyền GPS, khung camera xác thực khuôn mặt (nếu ở Mức 3) và biểu mẫu điền email, họ tên, MSSV (tự tách 13 chữ số đầu nếu SV nhập email chuẩn `<MSSV>@...`), ảnh minh chứng tùy chọn cùng màn hình xác nhận thành công.
- **Phân hệ giảng viên (`/`):** bố cục bảng điều khiển gồm thanh điều hướng 5 mục (*Trang chủ*, *Danh sách lớp*, *Điểm danh QR*, *Thống kê*, *Thông tin cá nhân*), tự động ẩn các nút tạo/chỉnh sửa đối với tài khoản *Chỉ xem* và hiển thị thông báo chờ cấp quyền đối với tài khoản *Không có quyền*.
- **Phân hệ quản trị (`/admin`):** chia thành 4 tab chức năng tách biệt gồm *Tổng quan hệ thống*, *Phân quyền & Tài khoản*, *Buổi điểm danh & Cảnh báo*, và *Bảo trì & Nhật ký bảo mật*.

---

# CHƯƠNG 3. XÂY DỰNG VÀ ĐÁNH GIÁ KẾT QUẢ

## 3.1. Môi trường và công cụ thực hiện

Hệ thống được phát triển trên Node.js với Express 5 (`npm start` chạy cục bộ trên cổng `4000`, `npm run dev` hỗ trợ theo dõi thay đổi mã nguồn) và triển khai chính thức trên nền tảng Vercel. Toàn bộ thông tin kết nối, khóa bí mật và ngưỡng bảo mật được quản lý qua biến môi trường và các hằng số cấu hình như liệt kê trong Bảng 3.1; các thông tin bí mật thực tế (`MONGODB_URI`, `JWT_SECRET`, mật khẩu SMTP/Resend) được tách khỏi mã nguồn theo tệp `.env.example`.

**Bảng 3.1. Các tham số cấu hình chính của hệ thống**

| Tham số / Hằng số | Giá trị mặc định / Giới hạn | Vai trò trong hệ thống |
| :--- | :--- | :--- |
| `QR_INTERVAL_SECONDS` | `15` (giới hạn `10–30`) | Độ dài khe thời gian đổi mã QR (giây) |
| `OTP_EXPIRES_MINUTES` | `5` (giới hạn `1–30`) | Thời hạn mã OTP đặt lại mật khẩu (phút); cooldown gửi lại 60 giây, sai tối đa 5 lần |
| `MONGODB_URI` | `(bí mật)` | Chuỗi kết nối cụm MongoDB Atlas |
| `JWT_SECRET` | `(bí mật, ≥ 32 ký tự khuyến nghị)` | Khóa ký cookie phiên đăng nhập `tdmu_auth` |
| `SMTP_*` hoặc `RESEND_API_KEY` | `(bí mật)` | Kênh gửi email OTP (SMTP Gmail cổng 587 hoặc Resend HTTPS API) |
| `submitLimiter` | `30 yêu cầu / 5 phút / IP` | Giới hạn tần suất gửi điểm danh trên `POST /api/attendance/submit` |
| `authLimiter` / `otpLimiter` | `30 / 15 phút` và `12 / 15 phút` | Giới hạn tần suất cho đăng nhập/đăng ký và quy trình OTP |
| Giới hạn tải ảnh | `< 4 MB` (minh chứng); `< 2 MB` (avatar) | Giới hạn tệp tải lên của `multer` (kèm nén ảnh trên trình duyệt trước khi gửi) |

*Nguồn: Tệp `.env.example`, `src/config/env.js`, `src/routes/authRoutes.js` và `src/routes/attendanceRoutes.js`.*

## 3.2. Các chức năng chính đã xây dựng

### 3.2.1. Trang điểm danh của sinh viên

SV quét mã QR trên màn hình GV để mở đường dẫn `/scan?t=<token>`. Khi tải trang, trình duyệt gọi `GET /api/attendance/info` để xác thực mã QR và nhận `scanToken` hiệu lực 90 giây. Nếu buổi học bật GPS hoặc chọn Mức 3, giao diện tự động xin quyền vị trí và hiển thị nút mở camera để thực hiện thử thách khuôn mặt trước khi mở khóa nút gửi điểm danh. Ảnh minh chứng (nếu đính kèm và lớn hơn 120 KB) được nén trực tiếp trên canvas về chiều rộng tối đa 720 px ở định dạng JPEG trước khi gửi lên máy chủ qua `POST /api/attendance/submit`. Giao diện thực tế trên điện thoại được minh họa tại Hình 3.1.

> *[Chèn ảnh chụp màn hình trang `/scan` trên điện thoại từ bản báo cáo Word]*

**Hình 3.1. Trang điểm danh của sinh viên trên điện thoại**  
*Nguồn: Ảnh chụp màn hình hệ thống thực tế của nhóm tác giả.*

### 3.2.2. Trang quản lý của giảng viên

Sau khi đăng nhập tại `/login` và được cấp quyền *Thay đổi*, GV có thể nhập nhanh danh sách lớp, tạo buổi điểm danh mới hoặc mở lại buổi đã tạo. Màn hình trình chiếu mã QR tự động gọi API `/api/sessions/:id/qr` và `/api/sessions/:id/attendance` theo chu kỳ 3 giây để cập nhật ảnh mã QR theo khe 15 giây, đếm ngược thời gian đổi mã và hiển thị danh sách SV vừa điểm danh kèm nhãn mức rủi ro, khoảng cách GPS và nút xem ảnh minh chứng (Hình 3.2). GV cũng có thể thao tác điểm danh thủ công, xóa bản ghi, xem bảng tổng kết cảnh báo chuyên cần (15% và 20%), xuất CSV hoặc in danh sách trực tiếp. Tài khoản có quyền *Chỉ xem* chỉ truy cập được các chế độ xem, thống kê và xuất dữ liệu.

> *[Chèn ảnh chụp màn hình trang giảng viên đang trình chiếu mã QR động từ bản báo cáo Word]*

**Hình 3.2. Màn hình trình chiếu mã QR động của giảng viên**  
*Nguồn: Ảnh chụp màn hình hệ thống thực tế của nhóm tác giả.*

### 3.2.3. Trang quản trị

Trang `/admin` dành cho quản trị viên được tổ chức thành 4 tab chuyên biệt: (1) *Tổng quan hệ thống* hiển thị số lượng tài khoản theo quyền, số buổi, lượt điểm danh, trạng thái MongoDB/SMTP/Resend, số cảnh báo rủi ro và độ trễ trung bình xác thực khuôn mặt; (2) *Phân quyền & Tài khoản* hỗ trợ tạo tài khoản, lọc, chuyển đổi nhanh 3 mức quyền (*Thay đổi*, *Chỉ xem*, *Không có quyền*), khóa/mở khóa, đặt lại mật khẩu và xóa tài khoản; (3) *Buổi điểm danh & Cảnh báo* quản lý toàn bộ buổi điểm danh và lọc các lượt có `riskLevel` là `high` hoặc `medium`; (4) *Bảo trì & Nhật ký bảo mật* bật/tắt chế độ bảo trì (trả mã `503` cho các API ngoài nhóm quản trị và đăng nhập) và xem 100 dòng `audit_logs` mới nhất.

> *[Cần bổ sung/đối chiếu ảnh chụp màn hình trang `/admin` cho Hình 3.3: ảnh hiện có trong bản `.docx` chụp tab "Phân quyền & Tài khoản"; nếu muốn minh họa "nhật ký audit và cảnh báo rủi ro" như tiêu đề cũ thì cần chụp bổ sung và ghép hai tab "Buổi điểm danh & Cảnh báo" và "Bảo trì & Nhật ký bảo mật", hoặc đổi tiêu đề Hình 3.3 bên dưới thành "Trang quản trị: quản lý tài khoản và phân quyền RBAC".]*

**Hình 3.3. Trang quản trị hệ thống**  
*Nguồn: Ảnh chụp màn hình hệ thống của nhóm tác giả.*

### 3.2.4. Triển khai hệ thống

Hệ thống được triển khai trực tuyến trên Vercel tại tên miền `nckh-dtdm.vercel.app` và kết nối tới CSDL đám mây MongoDB Atlas. Đường dẫn `/health` xác nhận trạng thái kết nối CSDL và môi trường vận hành (`vercel` hoặc `node`). Toàn bộ luồng sử dụng của SV, GV và quản trị viên chạy trực tiếp trên trình duyệt web chuẩn mà không cần cài đặt ứng dụng bổ sung.

## 3.3. Kết quả kiểm tra và đánh giá

### 3.3.1. Kiểm thử đơn vị cơ chế token

Để trả lời câu hỏi nghiên cứu `RQ1` độc lập với mạng và CSDL, nhóm sử dụng tập lệnh kiểm thử `token_test.js` (nằm tại `KTHP/token_test.js`, gọi trực tiếp các hàm trong `src/services/qrService.js` và `src/services/securityService.js` với khóa ngẫu nhiên 32 byte và chu kỳ $T = 15$ giây). Kiểm thử bao gồm 8 nhóm kịch bản lặp 1.000 lần mỗi nhóm, 8 chuỗi định dạng rác và các kiểm tra biên đối với `scanToken` và `faceVerifyToken`. Kết quả chạy thực tế trên môi trường Node.js `v24.15.0` được ghi nhận tại Bảng 3.2.

**Bảng 3.2. Kết quả kiểm thử đơn vị cơ chế token QR và token phụ**

| Tình huống kiểm thử | Kết quả mong đợi | Số lượt đúng / Tổng | Kết luận |
| :--- | :--- | :---: | :---: |
| Token QR ở khe hiện tại | Chấp nhận | 1.000 / 1.000 | Đạt |
| Token QR ở khe liền trước | Chấp nhận | 1.000 / 1.000 | Đạt |
| Token QR cũ từ 2 đến 39 khe (hết hạn) | Từ chối | 1.000 / 1.000 | Đạt |
| Token QR của khe tương lai | Từ chối | 1.000 / 1.000 | Đạt |
| Sửa một ký tự trong chữ ký HMAC | Từ chối | 1.000 / 1.000 | Đạt |
| Ký token bằng khóa bí mật khác | Từ chối | 1.000 / 1.000 | Đạt |
| Sửa chỉ số khe nhưng giữ chữ ký cũ | Từ chối | 1.000 / 1.000 | Đạt |
| Token thuộc buổi điểm danh khác | Từ chối | 1.000 / 1.000 | Đạt |
| Chuỗi định dạng rác (rỗng, null, sai cấu trúc…) | Từ chối | 8 / 8 | Đạt |
| `scanToken`: trong 90 s / sau 90 s / thiết bị khác | Chấp nhận / Từ chối / Từ chối | 3 / 3 | Đạt |
| `faceVerifyToken`: trong 3 phút / sau 3 phút | Chấp nhận / Từ chối | 2 / 2 | Đạt |

*Nguồn: Kết quả chạy tập lệnh `token_test.js` đối chiếu trực tiếp với mã nguồn trên Node.js v24.15.0 (bản `.docx` trước đó ghi kết quả chạy trên Node.js v22.23.5 với thời gian ~4 µs).*

Kết quả thực thi cho thấy toàn bộ 8.008 lượt kiểm tra token QR và 5 lượt kiểm tra token phụ đều chính xác 100%. Khi kiểm tra biên thời gian theo từng giây (`firstInvalidOffsetSec`), token tạo tại đầu khe vẫn hợp lệ đến giây thứ 29 và bị từ chối bắt đầu từ giây thứ 30, khớp với giới hạn lý thuyết $2T = 30$ giây. Mỗi token QR có độ dài 80 ký tự và thời gian xác thực trung bình trên 20.000 token đo được ở mức `3,6` micro giây/token trên một luồng Node.js `v24.15.0`, cho thấy phép tính HMAC-SHA256 không tạo nút thắt cổ chai tính toán. Tuy vậy, phép đo này chỉ xác nhận logic mật mã và thời hạn token; giới hạn chuyển tiếp tức thời trong vòng dưới 30 giây vẫn nằm ngoài phạm vi ngăn chặn tuyệt đối của mã QR.

### 3.3.2. Kiểm thử chức năng, bảo mật và chống ghi trùng đồng thời

Nhóm thực hiện kiểm thử 13 kịch bản chức năng và bảo mật (`TC01`–`TC13`), trong đó `TC05` kiểm chứng trực tiếp khả năng chống ghi trùng đồng thời cho câu hỏi nghiên cứu `RQ3`. Với `TC02`, kiểm tra hết hạn mã QR được thực hiện ở bước `GET /api/attendance/info` sau hơn 30 giây (vì `scanToken` khi đã cấp có hiệu lực 90 giây). Với `TC05`, mỗi lượt gửi dùng `deviceId` và cookie riêng biệt với quy mô 25 yêu cầu song song mỗi vòng để tránh chạm ngưỡng giới hạn 30 yêu cầu/5 phút/IP của `submitLimiter`. Kết quả thực tế ghi nhận ở Bảng 3.3.

**Bảng 3.3. Kịch bản và kết quả kiểm thử chức năng và bảo mật**

| Mã | Kịch bản kiểm thử | Kết quả mong đợi | Kết quả thực tế |
| :-: | :--- | :--- | :--- |
| TC01 | Quét QR hợp lệ ở khe hiện tại, điền đủ thông tin | `201`, tạo 1 bản ghi | Đạt — `201`, tạo 1 bản ghi |
| TC02 | Dùng ảnh chụp QR sau hơn 30 giây | `400`, mã hết hạn | Đạt — `400` *"Mã QR đã hết hạn"* (thử sau 32 giây), 0 bản ghi |
| TC03 | Sửa chữ ký trong token | `400`, chữ ký không hợp lệ | Đạt — `400` *"Chữ ký mã QR không hợp lệ"*, 0 bản ghi |
| TC04 | MSSV không đủ 13 chữ số; email sai định dạng | `400` | Đạt — `400` (MSSV 12 chữ số); `400` (email sai định dạng) |
| TC05 | Gửi đồng thời nhiều yêu cầu cùng một MSSV từ nhiều thiết bị | Đúng 1 bản ghi; còn lại `409` | Đạt — 5 vòng × 25 yêu cầu song song; mỗi vòng: 1 yêu cầu `201`, 24 yêu cầu `409`, DB đúng 1 bản ghi, 0 bản ghi trùng |
| TC06 | Hai MSSV khác nhau từ cùng một thiết bị (cùng cookie) | Lần 2 trả `409` | Đạt — Lần 1: `201`; Lần 2 (cùng cookie): `409` |
| TC07 | Mức 2: gửi từ mạng khác với giảng viên (4G) | `403` | Đạt — Khác mạng: `403`; đối chứng cùng mạng: `201` |
| TC08 | GPS: trong và ngoài bán kính cho phép | `201` / `403` | Đạt — Cách 22 m: `201`; cách 1.112 m (bán kính 100 m): `403` |
| TC09 | Mức 3: thiếu `faceVerifyToken`; chỉ 1 khung hình; 2 khung giống hệt | `403` / `400` / `400` | Đạt — Thiếu token: `403`; 1 khung: `400`; 2 khung giống hệt: `400`; đối chứng hợp lệ: `verify-face` `200`, `submit` `201` |
| TC10 | Giảng viên quyền Chỉ xem gọi API tạo buổi | `403` | Đạt — `403` *"Chế độ Chỉ xem"* |
| TC11 | Bật bảo trì rồi gọi API bằng tài khoản giảng viên | `503` | Đạt — GV: `503` (tạo buổi và xem danh sách); Admin vẫn `200`; tắt bảo trì trở lại `200` |
| TC12 | OTP quên mật khẩu: nhập sai; nhập sau 5 phút | Từ chối | Đạt — Nhập sai: `400` *"còn 4 lần thử"*; nhập đúng: `200`; quá 5 phút: `400` *"hết hạn"* |
| TC13 | Quét khi buổi đã đóng hoặc quá giờ | `400` | Đạt — Buổi đã đóng: `400` (`info` và `submit`); quá giờ: `400` (`info` và `submit`), 0 bản ghi |

*Nguồn: Kết quả chạy kiểm thử thực tế của nhóm tác giả.*

Qua 5 vòng kiểm thử đồng thời (`TC05`, tổng 125 yêu cầu song song), ở mỗi vòng chỉ duy nhất một yêu cầu ghi thành công (`201`), toàn bộ 24 yêu cầu cạnh tranh còn lại bị từ chối với mã `409` và CSDL không phát sinh bản ghi trùng. Kết quả này khẳng định cơ chế hai chỉ mục unique đáp ứng yêu cầu của `RQ3`. *[Cần bổ sung: nêu rõ môi trường chạy TC01–TC13 (trên localhost hay Vercel) và phiên bản trình duyệt/thiết bị thử nghiệm.]*

### 3.3.3. Thử tải k6 và đối chiếu nguyên mẫu

Kịch bản thử tải nhằm đánh giá câu hỏi nghiên cứu `RQ2` với mục tiêu mô phỏng khoảng 1.000 lượt quét Mức 1 trong 60 giây bằng k6 [11] (tương ứng khoảng 8.000 thao tác CSDL theo phân tích tại mục 2.4.1). Các tham số thiết lập của kịch bản được liệt kê ở Bảng 3.4 và kết quả 3 lần đo trên MongoDB ghi nhận tại Bảng 3.5.

**Bảng 3.4. Tham số kịch bản thử tải k6**

| Tham số | Giá trị / Thông tin ghi nhận |
| :--- | :--- |
| Tổng lượt quét và thời lượng | 1.000 lượt mục tiêu trong 60 giây (thực tế mỗi lần chạy ghi nhận `1.001` yêu cầu hoàn tất) |
| Dữ liệu giả lập | MSSV 13 chữ số duy nhất và email giả lập; mỗi lượt dùng cookie/deviceId riêng; không đính kèm ảnh minh chứng |
| Mức bảo mật kiểm tra | Mức 1 |
| Thông số môi trường đo | *[Cần bổ sung: địa chỉ máy chủ đích (`localhost:4000` hay `nckh-dtdm.vercel.app`), gói/khu vực cụm MongoDB Atlas, phiên bản `k6` và cấu hình phần cứng máy chạy thử]* |
| Số lần lặp | 3 lần cho cấu hình MongoDB |
| Cách xử lý giới hạn tần suất | *[Cần bổ sung: ghi rõ phương án xử lý `submitLimiter` 30 yêu cầu/5 phút/IP khi chạy 1.001 lượt từ máy đo để tránh lỗi `429`]* |

*Nguồn: Nhóm tác giả.*

**Bảng 3.5. Kết quả thử tải k6**

| Cấu hình / Lần chạy | Số yêu cầu | HTTP 201 | HTTP 409 | Lỗi khác (4xx, 5xx, 429) | p50 (ms) | p95 (ms) | p99 (ms) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| MongoDB – lần 1 | 1.001 | 1.001 | 0 | 0 | 7,1 | 13,0 | 20,8 |
| MongoDB – lần 2 | 1.001 | 1.001 | 0 | 0 | 6,5 | 10,7 | 21,2 |
| MongoDB – lần 3 | 1.001 | 1.001 | 0 | 0 | 7,1 | 13,2 | 18,4 |
| DynamoDB Local – nguyên mẫu | *[Cần bổ sung]* | *[…]* | *[…]* | *[…]* | *[…]* | *[…]* | *[…]* |

*Nguồn: Kết quả đo bằng k6 của nhóm tác giả (cấu hình MongoDB).*

Trong cả 3 lần chạy trên cấu hình MongoDB, toàn bộ `1.001` yêu cầu mỗi lần đều xử lý thành công (`201`) với 0 lỗi khác và 0 bản ghi bị ghi trùng ngoài ý muốn. Độ trễ trung vị `p50` ổn định trong khoảng `6,5–7,1 ms`, `p95` từ `10,7–13,2 ms` và `p99` không vượt quá `21,2 ms`, cho thấy chỉ mục và luồng ghi không bị nghẽn dưới mức tải ~16,7 yêu cầu/giây trong môi trường đã đo. Đối với dòng đối chiếu nguyên mẫu `DynamoDB Local` nêu tại `RQ2`, bản thảo `.docx` hiện chưa ghi nhận số liệu thực nghiệm nên chưa có cơ sở định lượng để kết luận phần so sánh hiệu năng giữa hai hệ quản trị.

### 3.3.4. Thực nghiệm tại lớp học

Nhóm tiến hành thử nghiệm tại 3 lớp học quy mô trên 100 SV để đánh giá câu hỏi `RQ4`, sử dụng đồng hồ bấm giờ ghi nhận thời gian toàn lớp từ lúc bắt đầu điểm danh đến khi hoàn tất đối chiếu thủ công (nếu có), sau đó thu phiếu khảo sát theo thang Likert 5 mức [12] (từ 1 – *Hoàn toàn không đồng ý* đến 5 – *Hoàn toàn đồng ý*). Nội dung khảo sát SV tập trung vào 5 tiêu chí: tốc độ nhanh hơn cách gọi tên/ký giấy, dễ thao tác trên điện thoại, mã QR đổi 15 giây không gây trở ngại khi quét, mức độ chấp nhận của các lớp kiểm tra phụ và mức độ sẵn sàng sử dụng lại; khảo sát GV gồm 4 tiêu chí: hiệu quả rút ngắn thời gian, sự thuận tiện khi mở buổi/chiếu QR, tính hữu ích của điểm rủi ro/ảnh minh chứng và khả năng đáp ứng của điểm danh thủ công/xuất CSV. Số liệu đo tại 3 lớp được trình bày trong Bảng 3.6.

**Bảng 3.6. Số đo thời gian điểm danh và khảo sát tại lớp**

| Lớp | Sĩ số | Cách hiện tại (phút:giây) | Dùng hệ thống (phút:giây) | Số điều chỉnh thủ công | Likert SV (TB) | Likert GV (TB) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| Lớp 1 | 105 | 9:30 | 2:15 | 3 | 4,11 | 4,25 |
| Lớp 2 | 112 | 11:05 | 2:40 | 5 | 4,13 | 4,25 |
| Lớp 3 | 101 | 8:45 | 2:05 | 2 | 4,18 | 4,50 |

*Nguồn: Đo thực tế của nhóm tại 3 lớp học thử nghiệm.*

Trên tổng số 318 SV thuộc 3 lớp thử nghiệm (sĩ số từ 101 đến 112 SV), thời gian điểm danh giảm rõ rệt: từ `9:30` xuống `2:15` ở Lớp 1 (giảm 76,3%), từ `11:05` xuống `2:40` ở Lớp 2 (giảm 75,9%), và từ `8:45` xuống `2:05` ở Lớp 3 (giảm 76,2%). Tổng cộng có `10` trường hợp cần GV điểm danh thủ công bổ sung (chiếm 3,14% tổng sĩ số: lần lượt 3, 5 và 2 lượt). Điểm đánh giá trung bình theo thang Likert 5 mức đạt `4,11–4,18` đối với SV và `4,25–4,50` đối với GV, phản ánh mức độ đồng thuận tích cực về tính dễ dùng và hiệu quả tiết kiệm thời gian. Do cỡ mẫu chỉ gồm 3 lớp, kết quả này được diễn giải ở mức thống kê mô tả trong phạm vi thử nghiệm, chưa suy rộng cho toàn Trường. *[Cần bổ sung: mã lớp/tên học phần cụ thể của 3 lớp, mức bảo mật đã bật (Mức 1/2/3), nguyên nhân cụ thể của 10 lượt điểm danh thủ công và số lượng phiếu khảo sát thu được ở từng lớp.]*

### 3.3.5. Hạn chế và rủi ro phát hiện qua kiểm chứng và rà soát mã nguồn

Tổng hợp giữa quan sát thực tế khi chạy kiểm thử và rà soát mã nguồn cho thấy hệ thống vẫn còn các hạn chế kỹ thuật cần lưu ý:
- **Chuyển tiếp tức thời:** mã QR đổi mỗi 15 giây vẫn cho phép tối đa gần 30 giây hiệu lực nên chưa triệt tiêu tuyệt đối hành vi chụp gửi tức thời trong cùng khe thời gian.
- **Giới hạn tần suất và cụm mạng theo IP:** `submitLimiter` giới hạn `30 yêu cầu / 5 phút / IP` và `riskService.js` cộng `+15` (khi có từ 8 lượt cùng IP trong 30 giây) hoặc `+35` (khi trùng IP, `User-Agent` và `screenRes`). Khi triển khai tại lớp đông dùng chung một địa chỉ IP công cộng NAT của mạng WiFi Trường, các lượt quét từ thứ 31 trở đi trong 5 phút có nguy cơ bị chặn HTTP `429` hoặc bị tăng điểm rủi ro hàng loạt dù là SV hợp lệ.
- **Định danh tự khai và kiểm tra thiết bị qua trình duyệt:** biểu mẫu cho phép SV tự nhập MSSV và email mà chưa đối chiếu bắt buộc với danh sách lớp `classConfig.roster` tại thời điểm gửi; đồng thời lớp kiểm tra thiết bị bằng cookie `tdmu_device` và `localStorage` có thể bị vượt qua nếu người dùng mở trình duyệt ẩn danh (dù chỉ mục unique theo MSSV vẫn chặn ghi hai lần cùng một SV).
- **Mức độ xác thực khuôn mặt và lưu trữ ảnh:** nhánh dự phòng `canvas-motion` và kiểm tra máy chủ chỉ xác thực sự thay đổi giữa 2–3 khung hình chứ chưa nhận dạng danh tính cá nhân; ảnh minh chứng lưu dạng chuỗi base64 trực tiếp trong bản ghi `attendance` làm tăng dung lượng collection khi triển khai dài hạn.
- **Phụ thuộc thiết bị/mạng và khởi động nguội serverless:** vẫn có tỷ lệ nhỏ SV cần điều chỉnh thủ công tại lớp (3,14% trong thực nghiệm), và lượt gọi đầu tiên sau thời gian nhàn rỗi trên Vercel phải chịu độ trễ khởi động nguội để thiết lập kết nối MongoDB Atlas.

---

# KẾT LUẬN VÀ HƯỚNG PHÁT TRIỂN

**Kết quả đạt được.** Đề tài đã thiết kế, xây dựng hoàn chỉnh và đưa vào vận hành hệ thống điểm danh bằng mã QR động trên nền web với kiến trúc serverless (Express 5 trên Vercel) và CSDL NoSQL MongoDB Atlas. Hệ thống tích hợp đầy đủ chu kỳ đổi mã QR 15 giây ký HMAC-SHA256, hai token phụ gắn thiết bị (`scanToken`, `faceVerifyToken`), ba mức bảo mật kèm tùy chọn GPS và chấm điểm rủi ro gian lận 0–100, lược đồ 7 collection với 14 chỉ mục (trong đó có hai chỉ mục unique chống ghi trùng và chỉ mục TTL cho OTP), phân quyền 3 mức cho GV, nhật ký audit và chế độ bảo trì.

**Mức độ đáp ứng mục tiêu.** Hệ thống đáp ứng toàn bộ mục tiêu thiết kế phần mềm và đạt kết quả khả quan trên bốn câu hỏi nghiên cứu ở phạm vi thử nghiệm: logic ký/kiểm tra token đạt 100% qua 8.008 lượt kiểm tra đơn vị (`RQ1`); thử tải k6 trên MongoDB đạt 1.001/1.001 lượt thành công mỗi lần trong 3 lần chạy với độ trễ `p99 ≤ 21,2 ms` (`RQ2` — riêng phần đối chiếu số đo với DynamoDB Local và thông số môi trường thử tải cần được bổ sung để hoàn thiện đối chứng); kiểm thử ghi trùng đồng thời 5 vòng × 25 yêu cầu song song không tạo bất kỳ bản ghi trùng nào (`RQ3`); thực nghiệm tại 3 lớp sĩ số 101–112 SV rút ngắn thời gian điểm danh từ `8:45–11:05` xuống còn `2:05–2:40` (giảm ~76%) với điểm hài lòng Likert đạt `4,11–4,18` ở SV và `4,25–4,50` ở GV (`RQ4`).

**Hạn chế còn tồn tại.** Hệ thống chưa loại bỏ hoàn toàn nguy cơ chuyển tiếp mã tức thời trong khe 15–30 giây; chưa đối chiếu bắt buộc MSSV với danh sách lớp khi gửi điểm danh; cơ chế `submitLimiter` và chấm điểm rủi ro theo IP có thể gây bất tiện khi cả lớp dùng chung IP công cộng NAT; ảnh minh chứng đang lưu trực tiếp bằng base64 trong tài liệu MongoDB; và thiếu bảng số liệu thực nghiệm của nguyên mẫu DynamoDB Local để đối chứng định lượng trực tiếp với MongoDB Atlas.

**Hướng phát triển.** Trong giai đoạn tiếp theo, hệ thống có thể mở rộng theo các hướng: (1) hoàn thiện bộ thông số môi trường thử tải và thực nghiệm đối chứng với nguyên mẫu DynamoDB Local (hoặc bổ sung cấu hình kiểm thử tải trên môi trường Vercel thực tế); (2) chuyển khóa giới hạn tần suất `submitLimiter` sang kết hợp `(sessionId, deviceId)` hoặc phân tách theo ngưỡng sĩ số lớp để tránh chặn nhầm qua WiFi NAT; (3) đối chiếu tùy chọn MSSV với danh sách `roster` của lớp khi SV gửi biểu mẫu; (4) tách lưu trữ ảnh minh chứng sang dịch vụ lưu trữ đối tượng (như AWS S3 hoặc Cloudflare R2) và chỉ lưu đường dẫn trong MongoDB; (5) đóng gói ứng dụng theo chuẩn PWA; và (6) nghiên cứu tích hợp xác thực một lần (SSO) với hệ thống quản lý đào tạo của Trường khi có sự cho phép của đơn vị quản lý.

---

# TÀI LIỆU THAM KHẢO

[1] Thủ tướng Chính phủ, “Quyết định số 131/QĐ-TTg ngày 25/01/2022 phê duyệt Đề án Tăng cường ứng dụng công nghệ thông tin và chuyển đổi số trong giáo dục và đào tạo giai đoạn 2022–2025, định hướng đến năm 2030,” Hà Nội, Việt Nam, 2022.

[2] P. Mathivanan, A. B. Ganesh, and R. Venkatesan, “QR code–based ECG signal encryption/decryption algorithm,” *Cryptologia*, vol. 43, no. 3, pp. 233–253, 2019. *[Cần xác minh/thay thế: bài báo này nghiên cứu mã hóa tín hiệu ECG bằng QR code, chưa trực tiếp đề cập ứng dụng QR trong điểm danh lớp học].*

[3] H. Krawczyk, M. Bellare, and R. Canetti, “HMAC: Keyed-hashing for message authentication,” RFC 2104, Internet Engineering Task Force, Feb. 1997. [Trực tuyến]. Có tại: https://www.rfc-editor.org/rfc/rfc2104. [Truy cập: 07/12/2026].

[4] D. M’Raihi, S. Machani, M. Pei, and J. Rydell, “TOTP: Time-based one-time password algorithm,” RFC 6238, Internet Engineering Task Force, May 2011. [Trực tuyến]. Có tại: https://www.rfc-editor.org/rfc/rfc6238. [Truy cập: 07/12/2026].

[5] Amazon Web Services, “Amazon DynamoDB Developer Guide,” AWS Documentation. [Trực tuyến]. Có tại: https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/. [Truy cập: 07/12/2026].

[6] G. DeCandia et al., “Dynamo: Amazon’s highly available key-value store,” in *Proc. 21st ACM Symp. Operating Systems Principles (SOSP)*, Stevenson, WA, USA, 2007, pp. 205–220.

[7] M. Kleppmann, *Designing Data-Intensive Applications*. Sebastopol, CA, USA: O’Reilly Media, 2017.

[8] MongoDB, Inc., “MongoDB Atlas documentation,” MongoDB Docs. [Trực tuyến]. Có tại: https://www.mongodb.com/docs/atlas/. [Truy cập: 07/12/2026].

[9] Google AI Edge, “MediaPipe Face Landmarker guide,” Google AI for Developers. [Trực tuyến]. Có tại: https://ai.google.dev/edge/mediapipe/solutions/vision/face_landmarker. [Truy cập: 07/12/2026].

[10] Vercel Inc., “Vercel Functions documentation,” Vercel Docs. [Trực tuyến]. Có tại: https://vercel.com/docs/functions. [Truy cập: 07/12/2026].

[11] Grafana Labs, “Grafana k6 documentation,” Grafana k6 Docs. [Trực tuyến]. Có tại: https://grafana.com/docs/k6/latest/. [Truy cập: 07/12/2026].

[12] R. Likert, “A technique for the measurement of attitudes,” *Archives of Psychology*, vol. 22, no. 140, pp. 1–55, 1932.
