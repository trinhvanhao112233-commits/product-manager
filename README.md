# Product Manager Application

Một ứng dụng quản lý công việc (Task) và lỗi vi phạm (Violation) dành cho nhân viên, được thiết kế tinh gọn và hiệu quả.

## 🚀 Tính năng chính

### 📋 Quản lý công việc (Task Management)
*   **Giao việc**: Admin có thể tạo và giao việc cho nhân viên theo ca.
*   **Hoàn thành nhanh**: Nhân viên có thể nhấn nút "Hoàn thành" trực tiếp để kết thúc công việc.
*   **Bộ lọc thông minh**: Lọc công việc theo ngày, ca làm việc và trạng thái (Hoàn thành / Chưa hoàn thành).

### ⚠️ Quản lý lỗi vi phạm (Violation Management)
*   **Ghi nhận lỗi**: Admin có thể thêm lỗi vi phạm cho từng nhân viên kèm mô tả và số tiền phạt.
*   **Thống kê theo tháng**: Bảng tóm tắt tổng số lỗi và tổng số tiền phạt của toàn bộ nhân viên theo từng tháng.
*   **Chi tiết & Lịch sử**: Xem chi tiết lịch sử lỗi vi phạm của từng cá nhân.
*   **Chỉnh sửa & Xóa**: Admin có quyền quản lý linh hoạt các bản ghi vi phạm.

### 🔐 Bảo mật & Phân quyền
*   **Admin**: Toàn quyền quản lý công việc, lỗi vi phạm và nhân viên.
*   **Nhân viên**: Xem và hoàn thành các công việc được giao trong ca của mình.

## 🛠 Công nghệ sử dụng

*   **Backend**: Java Spring Boot, Spring Security (JWT), H2 Database (Lưu trữ dữ liệu local).
*   **Frontend**: HTML5, Vanilla JavaScript, CSS3 (Modern UI).
*   **Icons**: Lucide Icons.

## ⚙️ Hướng dẫn cài đặt & Chạy ứng dụng

### 1. Chạy Backend
*   Di chuyển vào thư mục `backend-api`.
*   Chạy lệnh: `./mvnw spring-boot:run`
*   API sẽ chạy tại địa chỉ: `http://localhost:8080`

### 2. Chạy Frontend
*   Chỉ cần mở file `index.html` bằng trình duyệt hoặc sử dụng Live Server.
*   Đảm bảo Backend đang chạy để Frontend có thể gọi API.

---
*Phát triển bởi [trinhvanhao112233](https://github.com/trinhvanhao112233-commits)*
