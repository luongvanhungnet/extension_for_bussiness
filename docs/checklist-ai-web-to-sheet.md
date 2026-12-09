# Checklist Nâng Cao: Xây Dựng Chrome Extension AI Web-to-Sheet (Micro-SaaS)

Tài liệu này tổng hợp các bước triển khai từ MVP đến vận hành thực tế cho ngách **AI Web-to-Sheet** (trích xuất dữ liệu web thông minh bằng AI API giá rẻ), tối ưu chi phí vận hành gần như bằng 0.

---

## 1. Định vị ngách & Bài toán (Tránh làm quá chung chung)
Thay vì làm công cụ "cào mọi thứ", hãy chọn 1–2 nhóm người dùng sẵn sàng trả tiền ngay để làm thông điệp chính trên Chrome Web Store:
- [ ] **Sales / Lead Gen:** Trích xuất Tên, Chức vụ, Công ty, Email, LinkedIn URL từ trang danh bạ/mạng xã hội.
- [ ] **HR / Tuyển dụng:** Trích xuất Hồ sơ ứng viên, Kỹ năng, Kinh nghiệm, Mức lương mong muốn.
- [ ] **E-commerce / Research:** Trích xuất Tên sản phẩm, Giá, Đánh giá, Thông số kỹ thuật từ trang đối thủ.
- [ ] **Xác định bộ cột mẫu (Presets):** Tạo sẵn 3–5 mẫu cột (template) bấm-là-chạy để người dùng mới thấy giá trị trong 10 giây đầu tiên.

---

## 2. Kiến trúc kỹ thuật "0đ vận hành"
- [ ] **Extension (Manifest V3):**
  - Sử dụng `activeTab` và `scripting` permission (tránh xin quyền `<all_urls>` nếu không cần thiết để dễ qua kiểm duyệt Chrome Web Store).
  - Giao diện nhẹ (HTML/JS thuần hoặc Preact/React + Tailwind CSS).
- [ ] **Backend Proxy (Cloudflare Workers - Gói miễn phí 100k req/ngày):**
  - Tuyệt đối không nhúng AI API Key vào code Extension.
  - Worker đóng vai trò trung gian: nhận request từ Extension $\rightarrow$ kiểm tra License/Quota $\rightarrow$ gọi AI API $\rightarrow$ trả JSON về.
- [ ] **Lưu trữ lịch sử & Cấu hình (Client-side):**
  - Dùng `chrome.storage.local` để lưu các mẫu cột (presets) và lịch sử trích xuất gần nhất, không cần thuê Database server.

---

## 3. Tối ưu chi phí AI API & Xử lý dữ liệu nâng cao
Đây là phần quyết định **biên lợi nhuận 85%–95%**:
- [ ] **Làm sạch DOM trước khi gửi (Giảm 80–90% token):**
  - Không gửi raw HTML.
  - Dùng script lọc bỏ `<script>`, `<style>`, `<svg>`, `<footer>`, `<nav>`, quảng cáo.
  - Chuyển nội dung chính sang dạng **văn bản thuần (innerText) hoặc Markdown rút gọn**.
- [ ] **Xử lý trang web động (SPA - React/Vue/Next.js):**
  - Đợi DOM render xong hoặc cho phép người dùng chọn vùng (Element Picker) khi trang có nhiều nội dung nhiễu.
- [ ] **Cắt ngắn thông minh (Token Guard):**
  - Giới hạn độ dài văn bản đầu vào (ví dụ tối đa 15.000–20.000 ký tự) để tránh người dùng quét nhầm trang quá dài làm cháy quota.
- [ ] **Ép kiểu đầu ra (Structured Outputs / JSON Schema):**
  - Sử dụng tính năng `response_format: { type: "json_object" }` hoặc JSON Schema của model (như Gemini Flash / GPT-4o-mini / DeepSeek) để đảm bảo kết quả luôn đúng định dạng bảng, không bị AI trả lời thừa chữ.
- [ ] **Caching kết quả:**
  - Nếu cùng 1 URL và cùng 1 bộ cột được quét lại trong thời gian ngắn, trả về kết quả từ cache trên máy người dùng (hoặc Cloudflare KV) để không tốn tiền gọi API lần 2.

---

## 4. Xuất dữ liệu & Trải nghiệm người dùng (UX)
- [ ] **Copy nhanh dạng bảng (TSV):** Bấm 1 nút là copy và dán thẳng vào Excel/Google Sheets giữ nguyên cột.
- [ ] **Xuất file CSV (UTF-8 with BOM):** Đảm bảo mở bằng Excel trên Windows không bị lỗi font tiếng Việt/Unicode.
- [ ] **Tích hợp Google Sheets trực tiếp (Tùy chọn nâng cao):** Dùng `chrome.identity` (OAuth2 phía client) để đẩy thẳng dữ liệu vào Google Sheet của người dùng mà không cần server trung gian.
- [ ] **Chế độ quét hàng loạt (Batch / Pagination):** Cho phép người dùng mở nhiều tab hoặc tự động chuyển trang danh sách (nếu có) với độ trễ an toàn.

---

## 5. Thanh toán, Bảo mật & Chống lạm dụng
- [ ] **Cổng thanh toán (Merchant of Record):** Tích hợp **Lemon Squeezy**, **Polar**, hoặc **Paddle** (tự động xử lý thuế toàn cầu và cấp License Key).
- [ ] **Kiểm tra License Key:** Cloudflare Worker gọi API của Lemon Squeezy/Polar để xác thực key và cache trạng thái hợp lệ trong vài giờ để tăng tốc độ phản hồi.
- [ ] **Chống lạm dụng gói miễn phí (Free Tier):**
  - Giới hạn số lượt quét miễn phí (ví dụ: 20 lượt/tháng).
  - Kết hợp kiểm tra theo Device ID / Fingerprint nhẹ hoặc yêu cầu đăng nhập Google (qua `chrome.identity`) nếu muốn chặn tạo nhiều tài khoản ảo.
- [ ] **Rate Limiting:** Chặn spam request liên tục trên Cloudflare Workers (ví dụ tối đa 10–15 request/phút/user).

---

## 6. Phát hành & Tối ưu chuyển đổi (Chrome Web Store ASO)
- [ ] **Tối ưu từ khóa (ASO):** Đặt từ khóa chính ngay trong Tên và Mô tả ngắn (ví dụ: *AI Web Scraper*, *Extract Data to Google Sheets*, *Smart Table Extractor*).
- [ ] **Hình ảnh & Video demo:**
  - 1 video ngắn 30 giây quay cảnh: Mở trang web $\rightarrow$ Bấm nút $\rightarrow$ Ra bảng dữ liệu $\rightarrow$ Dán vào Google Sheets.
  - 4–5 ảnh chụp màn hình rõ nét, có chú thích lợi ích ngắn gọn.
- [ ] **Chính sách quyền riêng tư (Privacy Policy):** Viết rõ ràng việc không lưu trữ dữ liệu cá nhân người dùng lên server (rất quan trọng để được Google duyệt nhanh).
- [ ] **Cơ chế thu thập đánh giá (Review Prompt):** Chỉ hiện thông báo xin đánh giá 5 sao sau khi người dùng đã trích xuất thành công ít nhất 3–5 lần.

---

## 7. Chỉ số theo dõi sau khi ra mắt
- [ ] **Chi phí API trung bình / 1.000 lượt quét:** Đảm bảo luôn thấp hơn nhiều so với giá bán gói Pro ($9–$19/tháng).
- [ ] **Tỷ lệ chuyển đổi Free $\rightarrow$ Paid:** Mục tiêu đạt **2% – 5%**.
- [ ] **Tỷ lệ lỗi JSON / Lỗi trang không đọc được:** Ghi nhận các trang web hay bị lỗi để tối ưu lại bộ lọc DOM.
