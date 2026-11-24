# CUSTOMCAKEAI FRONTEND BASELINE (C1SE.81)
> **Mã nguồn Frontend chính thức của dự án CustomCakeAI**  
> **Thư mục làm việc:** `C:\xampp\htdocs\CAPSTONE1\CODE\FE_cakeAI_1.0`  
> **Repository:** [https://github.com/Phuclacloi/C1SE.81-Customcake-CAPSTONE1](https://github.com/Phuclacloi/C1SE.81-Customcake-CAPSTONE1)  
> **Hotline Atelier:** `0774568612` | **Địa chỉ:** `439 Phan Châu Trinh, Hải Châu, Đà Nẵng`  

---

## 1. CÔNG NGHỆ SỬ DỤNG (TECH STACK)
* **Framework:** Next.js 14+ (App Router, TypeScript, React 18)
* **Styling:** Tailwind CSS (Khóa chặt Design System Haute Pâtisserie 60-25-10-5)
* **Typography:** `Playfair Display` (tiêu đề nghệ thuật), `Plus Jakarta Sans` (giao diện, bảng giá `tabular-nums`)
* **Icons:** Google Material Symbols & Lucide Icons
* **State Management:** Zustand (`cartStore`, `cakeStudioStore`, `authStore`, `staffAuthStore`)
* **Mock Data:** 80 mẫu bánh catalog thực tế kèm 93 ảnh JPG độ phân giải cao tại `public/images/cakes/`

---

## 2. NGUYÊN TẮC BẤT BIẾN KHI LẬP TRÌNH (0% CONFLICT GUARANTEE)
1. **Phạm vi phân quyền:** Mỗi thành viên **CHỈ ĐƯỢC TẠO & SỬA FILE TRONG THƯ MỤC ACTOR CỦA MÌNH**:
   * `src/components/Client/` ➔ Thạch Hoài Trang (`FE-customer`)
   * `src/components/Sales/` ➔ Tạ Quốc Thông (`FE-sales`)
   * `src/components/Kitchen/` ➔ Trần Văn Phúc Duy (`FE-kitchen`)
   * `src/components/Decorator/` ➔ Từ Hoàng Phi Long (`FE-decorator`)
   * `src/components/Admin/` ➔ Nguyễn Hữu Phúc (`FE-admin`)
2. **Kế thừa Header & Footer có sẵn:** Tuyệt đối không gõ lại Header/Footer. Mọi giao diện đều kế thừa từ các Layout Wrappers (`ClientLayout`, `SalesLayout`, `KitchenLayout`, `DecoratorLayout`, `AdminLayout`) hoặc import trực tiếp từ `@/components/Common`.
3. **URL 100% Tiếng Anh:** `/home`, `/menu`, `/studio`, `/cart`, `/checkout`, `/sales/approvals`, `/kitchen/board`, `/decorator/board`, `/admin/pricing`...

---

## 3. LỆNH CHẠY DỰ ÁN CỤC BỘ
```bash
# Cài đặt thư viện
npm install

# Chạy server phát triển
npm run dev
# Truy cập: http://localhost:3000

# Kiểm tra build
npm run build
```
