"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Icon from "@/components/Common/Icon";
import { useClientTranslation } from "@/i18n/useClientTranslation";

type PolicySectionId =
  | "privacy"
  | "terms"
  | "refund"
  | "delivery"
  | "ai-transparency";

interface LegalReference {
  label: string;
  url: string;
}

interface PolicyClause {
  heading: string;
  body: string[];
}

interface PolicyChapter {
  id: PolicySectionId;
  navLabel: string;
  title: string;
  references: LegalReference[];
  summary: string;
  clauses: PolicyClause[];
}

const POLICIES_EN: PolicyChapter[] = [
  {
    id: "privacy",
    navLabel: "Privacy Policy",
    title: "1. Privacy & Personal Data Protection",
    references: [
      {
        label: "Decree No. 13/2023/NĐ-CP (Personal Data Protection)",
        url: "https://vanban.chinhphu.vn/?pageid=27160&docid=208573",
      },
      {
        label: "Law No. 86/2015/QH13 (Network Information Security)",
        url: "https://vanban.chinhphu.vn/?pageid=27160&docid=183196",
      },
    ],
    summary:
      "We collect only the information strictly necessary to craft, verify, and deliver your cake order, and we never sell or trade customer data.",
    clauses: [
      {
        heading: "1.1. Information We Collect",
        body: [
          "Account & Contact Details: Full name, email address, phone number, and authentication identifiers (email/password hash or Google Sign-In profile).",
          "Order & Delivery Details: Delivery street address in Da Nang, chosen pickup/delivery slot, cake specifications, inscription text, and payment confirmation reference.",
          "Studio Inputs: Form selections, voice transcripts, or 2D canvas sketches submitted voluntarily to generate your cake design preview.",
        ],
      },
      {
        heading: "1.2. Purpose Limitation & Data Minimization",
        body: [
          "Personal data is used solely for order fulfillment, Sales Staff feasibility review, baking & decorating handoff, VietQR payment reconciliation, and order-status email notifications.",
          "When generating 2D cake previews, only confectionery design attributes (size, tiers, flavor, color palette, decorative theme) are transmitted — your phone number, home address, and payment credentials are never sent to external image or language providers.",
        ],
      },
      {
        heading: "1.3. Customer Data Rights & Retention",
        body: [
          "Under Decree No. 13/2023/NĐ-CP, you have the right to access, correct, update, or request deletion of your personal data at any time by contacting our Atelier hotline at 0774568612.",
          "Order and tax-invoice records are retained only for the period required by Vietnamese accounting and e-commerce regulations; temporary OTP reset codes expire automatically within minutes.",
        ],
      },
    ],
  },
  {
    id: "terms",
    navLabel: "Terms of Service",
    title: "2. Terms of Service & Ordering Rules",
    references: [
      {
        label: "Law No. 19/2023/QH15 (Consumer Rights Protection 2023)",
        url: "https://vanban.chinhphu.vn/?pageid=27160&docid=208363",
      },
      {
        label: "Decree No. 85/2021/NĐ-CP (E-Commerce, amending Decree 52/2013)",
        url: "https://vanban.chinhphu.vn/?pageid=27160&docid=204191",
      },
      {
        label: "Decree No. 123/2020/NĐ-CP (Invoices & 10% VAT)",
        url: "https://vanban.chinhphu.vn/?pageid=27160&docid=201365",
      },
      {
        label: "Decree No. 88/2019/NĐ-CP (Currency Protection)",
        url: "https://vanban.chinhphu.vn/?pageid=27160&docid=198083",
      },
    ],
    summary:
      "Clear ordering rules covering VAT-inclusive pricing, mandatory artisan approval for bespoke cakes, and confectionery scope boundaries.",
    clauses: [
      {
        heading: "2.1. Transparent VAT-Inclusive Pricing",
        body: [
          "In accordance with Decree No. 123/2020/NĐ-CP, all cake prices displayed across Cake Menu, Custom Studio, Cart, and Checkout already include 10% Value Added Tax (VAT).",
          "Your checkout summary provides a clear 5-part breakdown: Cake Base, Structural Tiers, Sponge Flavor, Frosting Palette, and Delivery Fee (less any valid promotional voucher).",
        ],
      },
      {
        heading: "2.2. Mandatory Sales Review Before Bespoke Production",
        body: [
          "Ready-to-eat Showcase cakes move directly to packaging and handoff once confirmed.",
          "For bespoke Custom Studio cakes, completing online payment confirms receipt of funds only — it never automatically starts oven production. Our Sales Staff must review structural feasibility and daily kitchen capacity before approving the order into baking.",
        ],
      },
      {
        heading: "2.3. Confectionery Scope & Prohibited Requests",
        body: [
          "Custom Studio supports 1-tier and 2-tier celebration cakes built within our bakery's structural stability standards (minimum 4 cm tier stepping and maximum 1.8 height-to-base slenderness ratio).",
          "In compliance with Vietnamese currency protection rules (Decree No. 88/2019/NĐ-CP) and food-hygiene standards, we strictly do not accept cash-pull (currency-inside) cakes or non-edible hazardous inserts.",
        ],
      },
    ],
  },
  {
    id: "refund",
    navLabel: "Refund & Cancellation",
    title: "3. Payment, Cancellation & Refund Policy",
    references: [
      {
        label: "Law No. 19/2023/QH15 (Consumer Rights Protection 2023)",
        url: "https://vanban.chinhphu.vn/?pageid=27160&docid=208363",
      },
      {
        label: "NAPAS VietQR Payment Standard",
        url: "https://vietqr.net/",
      },
    ],
    summary:
      "100% same-day refund if we cannot accept your bespoke order, and fair cancellation rules tailored to freshly baked perishable goods.",
    clauses: [
      {
        heading: "3.1. Accepted Payment Methods",
        body: [
          "Dynamic VietQR Bank Transfer: Reconciled automatically via SePay with exact order reference matching.",
          "Cash on Delivery (COD) & In-Store Counter Payment: Available for eligible Da Nang orders and walk-in counter checkouts.",
        ],
      },
      {
        heading: "3.2. Same-Day Full Refund on Rejection",
        body: [
          "If a prepaid bespoke order is declined by our Sales Staff due to structural infeasibility or full daily oven capacity, we guarantee a 100% full refund to your original bank account on the same business day, accompanied by an email confirmation.",
        ],
      },
      {
        heading: "3.3. Customer-Initiated Cancellation",
        body: [
          "Before Baking Starts: You may request cancellation or schedule adjustments free of charge by calling 0774568612 before your order enters the Kitchen Baking stage.",
          "After Production Begins: Because custom cakes are freshly baked perishable items made to your personal specification, orders that have already entered baking or decorating are non-refundable, except in cases of verified bakery defect or transit damage.",
        ],
      },
    ],
  },
  {
    id: "delivery",
    navLabel: "Delivery & Pickup",
    title: "4. Da Nang Delivery & In-Store Pickup Policy",
    references: [
      {
        label: "Decree No. 85/2021/NĐ-CP (E-Commerce Delivery Transparency)",
        url: "https://vanban.chinhphu.vn/?pageid=27160&docid=204191",
      },
    ],
    summary:
      "Transparent distance-based delivery fees within 10 km of our Hai Chau bakery, backed by 2-photo pre-dispatch quality verification.",
    clauses: [
      {
        heading: "4.1. Three-Tier Distance & Fee Schedule",
        body: [
          "Tier 1 (≤ 2.0 km from bakery, or any order ≥ 500,000 VND within 10 km): Free inner-city delivery.",
          "Tier 2 (> 2.0 km to 10.0 km): Flat 15,000 VND chilled courier fee.",
          "Tier 3 (> 10.0 km): In-Store Pickup only at 439 Phan Chau Trinh, Hai Chau District, Da Nang (open daily 07:30 – 21:00) to protect fresh buttercream and chiffon cakes from tropical heat.",
        ],
      },
      {
        heading: "4.2. Mandatory 2-Photo Quality Verification",
        body: [
          "Before any custom cake leaves our decorating station, our Cake Decorator captures two verification photos: (1) the finished cake and (2) the sealed transport box.",
          "Both photos are attached to your live Order Tracker and email notification so you can verify your cake before handover.",
        ],
      },
    ],
  },
  {
    id: "ai-transparency",
    navLabel: "AI Transparency",
    title: "5. Responsible AI & Content Provenance",
    references: [
      {
        label: "Google DeepMind SynthID Technology",
        url: "https://deepmind.google/models/synthid/",
      },
      {
        label: "Google Gemini AI Verification Guide",
        url: "https://support.google.com/gemini/answer/16722517",
      },
      {
        label: "UNESCO Recommendation on the Ethics of AI",
        url: "https://www.unesco.org/en/artificial-intelligence/recommendation-ethics",
      },
    ],
    summary:
      "Honest disclosure of how 2D cake concepts are generated, how watermarks are preserved, and the boundary between digital previews and handcrafted baking.",
    clauses: [
      {
        heading: "5.1. Artistic Blueprint Notice",
        body: [
          "2D cake concepts created in Custom Studio serve as visual design blueprints to align expectations between you and our decorators. Minor variations in hand-piped frosting texture, natural fruit placement, and pastel shading are inherent to handcrafted pâtisserie.",
        ],
      },
      {
        heading: "5.2. Provenance & Watermark Preservation",
        body: [
          "All AI-generated cake concept images strictly retain their provider digital provenance and imperceptible SynthID watermarks. CustomCakeAI never strips, conceals, or tampers with AI origin signals.",
        ],
      },
      {
        heading: "5.3. Advisory Feasibility Checks",
        body: [
          "Automated structural checks (tier stepping ≥ 4 cm, slenderness ≤ 1.8, and sponge load guidance) are advisory engineering tools to prevent unstable designs. They do not constitute a food-safety, dietary, or allergen-free certification — please inform our hotline of any severe food allergies before ordering.",
        ],
      },
    ],
  },
];

const POLICIES_VI: PolicyChapter[] = [
  {
    id: "privacy",
    navLabel: "Bảo mật dữ liệu",
    title: "1. Chính sách Bảo mật & Bảo vệ Dữ liệu Cá nhân",
    references: [
      {
        label: "Nghị định 13/2023/NĐ-CP (Bảo vệ dữ liệu cá nhân)",
        url: "https://vanban.chinhphu.vn/?pageid=27160&docid=208573",
      },
      {
        label: "Luật 86/2015/QH13 (An toàn thông tin mạng)",
        url: "https://vanban.chinhphu.vn/?pageid=27160&docid=183196",
      },
    ],
    summary:
      "Chúng tôi chỉ thu thập thông tin thực sự cần thiết để làm bánh, xác nhận và giao đơn hàng; tuyệt đối không mua bán hay chia sẻ dữ liệu khách hàng.",
    clauses: [
      {
        heading: "1.1. Dữ liệu chúng tôi thu thập",
        body: [
          "Thông tin tài khoản & liên hệ: Họ tên, email, số điện thoại và thông tin xác thực (mật khẩu đã mã hóa hoặc tài khoản Google Sign-In).",
          "Thông tin đơn hàng & giao nhận: Địa chỉ giao bánh tại Đà Nẵng, khung giờ nhận bánh, thông số bánh, chữ viết bảng và mã đối soát thanh toán.",
          "Dữ liệu thiết kế tại Studio: Thông số chọn trên form, nội dung giọng nói/mô tả hoặc nét vẽ phác thảo 2D mà khách hàng chủ động gửi để tạo bản xem trước.",
        ],
      },
      {
        heading: "1.2. Giới hạn mục đích & Tối giản dữ liệu",
        body: [
          "Dữ liệu cá nhân chỉ phục vụ cho việc xử lý đơn hàng, duyệt khả thi bởi nhân viên bán hàng, làm bánh & trang trí, đối soát VietQR và gửi email cập nhật trạng thái đơn.",
          "Khi tạo ảnh phác thảo bánh 2D, hệ thống chỉ gửi các thuộc tính thiết kế bánh (kích thước, số tầng, cốt bánh, tông màu, chủ đề) — tuyệt đối không gửi số điện thoại, địa chỉ nhà hay thông tin thanh toán ra bên ngoài.",
        ],
      },
      {
        heading: "1.3. Quyền của khách hàng & Thời gian lưu trữ",
        body: [
          "Theo Nghị định 13/2023/NĐ-CP, bạn có quyền xem, chỉnh sửa, cập nhật hoặc yêu cầu xóa dữ liệu cá nhân bất cứ lúc nào qua hotline 0774568612.",
          "Chứng từ đơn hàng và hóa đơn thuế được lưu trữ đúng thời hạn quy định của pháp luật kế toán & thương mại điện tử Việt Nam; mã OTP đặt lại mật khẩu tự động hết hạn sau vài phút.",
        ],
      },
    ],
  },
  {
    id: "terms",
    navLabel: "Điều khoản dịch vụ",
    title: "2. Điều khoản Dịch vụ & Quy định Đặt bánh",
    references: [
      {
        label: "Luật 19/2023/QH15 (Bảo vệ quyền lợi người tiêu dùng 2023)",
        url: "https://vanban.chinhphu.vn/?pageid=27160&docid=208363",
      },
      {
        label: "Nghị định 85/2021/NĐ-CP (Thương mại điện tử, sửa đổi NĐ 52/2013)",
        url: "https://vanban.chinhphu.vn/?pageid=27160&docid=204191",
      },
      {
        label: "Nghị định 123/2020/NĐ-CP (Hóa đơn, chứng từ & VAT 10%)",
        url: "https://vanban.chinhphu.vn/?pageid=27160&docid=201365",
      },
      {
        label: "Nghị định 88/2019/NĐ-CP (Bảo vệ tiền tệ & ngân hàng)",
        url: "https://vanban.chinhphu.vn/?pageid=27160&docid=198083",
      },
    ],
    summary:
      "Quy định minh bạch về giá bán đã gồm VAT, quy trình duyệt đơn bắt buộc cho bánh thiết kế riêng và phạm vi nhận làm bánh của tiệm.",
    clauses: [
      {
        heading: "2.1. Giá bán minh bạch đã bao gồm 10% VAT",
        body: [
          "Tuân thủ Nghị định 123/2020/NĐ-CP, toàn bộ giá bánh niêm yết tại Thực đơn, Custom Studio, Giỏ hàng và Thanh toán đều đã bao gồm 10% Thuế Giá trị Gia tăng (VAT).",
          "Bảng tính tiền luôn hiển thị rõ 5 thành phần: Cốt bánh theo size, Phụ thu số tầng, Vị cốt bánh, Màu kem phủ và Phí giao hàng (trừ mã ưu đãi nếu có).",
        ],
      },
      {
        heading: "2.2. Bắt buộc Nhân viên duyệt trước khi làm bánh thiết kế",
        body: [
          "Các mẫu bánh trưng bày làm sẵn (Showcase) được chuyển thẳng sang khâu đóng gói và bàn giao sau khi xác nhận.",
          "Đối với bánh thiết kế riêng từ Custom Studio, việc thanh toán trực tuyến chỉ xác nhận đã nhận tiền — không tự động đưa vào lò nướng. Nhân viên bán hàng bắt buộc kiểm tra tính khả thi kết cấu và công suất lò trong ngày trước khi duyệt sản xuất.",
        ],
      },
      {
        heading: "2.3. Phạm vi thiết kế & Các yêu cầu từ chối",
        body: [
          "Custom Studio hỗ trợ bánh 1 tầng và 2 tầng đáp ứng quy chuẩn ổn định kết cấu của tiệm (giật cấp giữa hai tầng ≥ 4 cm và tỷ lệ chiều cao/đường kính đáy ≤ 1,8).",
          "Tuân thủ quy định bảo vệ tiền tệ Việt Nam (Nghị định 88/2019/NĐ-CP) và vệ sinh thực phẩm, tiệm tuyệt đối không nhận làm bánh rút tiền mặt hoặc nhét vật thể không ăn được gây mất an toàn vào cốt bánh.",
        ],
      },
    ],
  },
  {
    id: "refund",
    navLabel: "Hoàn tiền & Hủy đơn",
    title: "3. Chính sách Thanh toán, Hủy đơn & Hoàn tiền",
    references: [
      {
        label: "Luật 19/2023/QH15 (Bảo vệ quyền lợi người tiêu dùng 2023)",
        url: "https://vanban.chinhphu.vn/?pageid=27160&docid=208363",
      },
      {
        label: "Tiêu chuẩn chuyển khoản nhanh VietQR (NAPAS)",
        url: "https://vietqr.net/",
      },
    ],
    summary:
      "Hoàn tiền 100% trong ngày nếu tiệm không thể nhận đơn bánh thiết kế, cùng quy định hủy đơn rõ ràng cho thực phẩm tươi làm theo yêu cầu.",
    clauses: [
      {
        heading: "3.1. Phương thức thanh toán được chấp nhận",
        body: [
          "Chuyển khoản VietQR động: Đối soát tự động qua SePay theo đúng mã tham chiếu từng đơn hàng.",
          "Thanh toán tiền mặt khi nhận hàng (COD) & Thanh toán trực tiếp tại quầy đối với đơn hợp lệ tại Đà Nẵng.",
        ],
      },
      {
        heading: "3.2. Hoàn tiền 100% trong ngày khi đơn bị từ chối",
        body: [
          "Nếu đơn bánh thiết kế đã thanh toán trước nhưng nhân viên bán hàng buộc phải từ chối do kết cấu không khả thi hoặc kín công suất lò trong ngày, tiệm cam kết hoàn lại 100% số tiền về đúng tài khoản gốc trong cùng ngày làm việc kèm email xác nhận.",
        ],
      },
      {
        heading: "3.3. Hủy đơn theo yêu cầu của khách hàng",
        body: [
          "Trước khi Bếp bắt đầu nướng: Khách hàng có thể gọi hotline 0774568612 để hủy hoặc đổi lịch miễn phí trước khi đơn chuyển sang trạng thái Đang nướng bánh.",
          "Sau khi đã vào khâu sản xuất: Do bánh kem thiết kế riêng là thực phẩm tươi làm theo yêu cầu cá nhân, đơn hàng đã bắt đầu nướng hoặc trang trí sẽ không hỗ trợ hoàn tiền, trừ trường hợp lỗi xác thực từ tiệm hoặc hư hỏng do vận chuyển.",
        ],
      },
    ],
  },
  {
    id: "delivery",
    navLabel: "Giao hàng & Nhận tại tiệm",
    title: "4. Chính sách Giao hàng tại Đà Nẵng & Nhận tại tiệm",
    references: [
      {
        label: "Nghị định 85/2021/NĐ-CP (Công khai thông tin giao nhận TMĐT)",
        url: "https://vanban.chinhphu.vn/?pageid=27160&docid=204191",
      },
    ],
    summary:
      "Biểu phí giao hàng 3 mức minh bạch trong bán kính 10 km từ tiệm, kèm kiểm chứng 2 ảnh thật trước khi xuất xưởng.",
    clauses: [
      {
        heading: "4.1. Biểu phí 3 mức theo khoảng cách thực tế",
        body: [
          "Mức 1 (≤ 2,0 km từ tiệm, hoặc mọi đơn từ 500.000 VNĐ trở lên trong bán kính 10 km): Miễn phí giao hàng.",
          "Mức 2 (> 2,0 km đến 10,0 km): Đồng giá 15.000 VNĐ phí giao giữ lạnh.",
          "Mức 3 (> 10,0 km): Chỉ hỗ trợ Nhận trực tiếp tại tiệm (439 Phan Châu Trinh, Hải Châu, Đà Nẵng — mở cửa 07:30 – 21:00 hằng ngày) nhằm đảm bảo bánh kem tươi không bị chảy hỏng dưới thời tiết nóng.",
        ],
      },
      {
        heading: "4.2. Kiểm chứng bắt buộc 2 ảnh thật trước khi giao",
        body: [
          "Trước khi bàn giao bất kỳ chiếc bánh thiết kế nào, thợ trang trí bắt buộc chụp 2 ảnh kiểm định: (1) ảnh bánh hoàn thiện và (2) ảnh hộp bánh đã niêm phong.",
          "Cả 2 ảnh được gửi trực tiếp về trang Theo dõi đơn hàng và email của bạn để đối chiếu trước khi nhận bánh.",
        ],
      },
    ],
  },
  {
    id: "ai-transparency",
    navLabel: "Minh bạch AI",
    title: "5. Chính sách Minh bạch AI & Nguồn gốc Nội dung",
    references: [
      {
        label: "Google DeepMind SynthID",
        url: "https://deepmind.google/models/synthid/",
      },
      {
        label: "Hướng dẫn xác minh ảnh AI Google Gemini",
        url: "https://support.google.com/gemini/answer/16722517",
      },
      {
        label: "Khuyến nghị Đạo đức AI của UNESCO",
        url: "https://www.unesco.org/en/artificial-intelligence/recommendation-ethics",
      },
    ],
    summary:
      "Công khai rõ ràng vai trò của bản phác thảo 2D, cam kết giữ nguyên dấu nguồn gốc số và ranh giới giữa mô phỏng với sản phẩm thủ công.",
    clauses: [
      {
        heading: "5.1. Bản chất của ảnh phác thảo 2D",
        body: [
          "Ảnh phác thảo 2D tạo từ Custom Studio đóng vai trò là bản vẽ ý tưởng trực quan giúp khách hàng và thợ trang trí thống nhất bố cục. Các sai khác nhỏ về độ mịn bắt kem thủ công, cách xếp trái cây tươi hoặc sắc độ màu tự nhiên là đặc trưng của bánh làm tay.",
        ],
      },
      {
        heading: "5.2. Bảo toàn dấu nguồn gốc số (SynthID)",
        body: [
          "Mọi hình ảnh phác thảo do AI tạo ra đều giữ nguyên hoàn toàn dấu thủy vân số ẩn (Google SynthID) và siêu dữ liệu nguồn gốc từ nhà cung cấp. CustomCakeAI tuyệt đối không xóa, che giấu hay can thiệp làm sai lệch dấu nhận diện AI.",
        ],
      },
      {
        heading: "5.3. Tính chất tham khảo của kiểm tra kết cấu",
        body: [
          "Các luật kiểm tra kết cấu tự động (giật cấp ≥ 4 cm, tỷ lệ mảnh ≤ 1,8, chịu tải cốt bánh) mang tính khuyến nghị kỹ thuật tạo hình nhằm hạn chế bánh bị nghiêng đổ. Đây không phải chứng nhận an toàn thực phẩm hay dị ứng — quý khách vui lòng báo trước qua hotline nếu có tiền sử dị ứng thực phẩm.",
        ],
      },
    ],
  },
];

export default function PoliciesView() {
  const { locale } = useClientTranslation();
  const chapters = locale === "vi" ? POLICIES_VI : POLICIES_EN;
  const [activeId, setActiveId] = useState<PolicySectionId>("privacy");

  useEffect(() => {
    const syncFromHash = () => {
      const hash = window.location.hash.replace("#", "") as PolicySectionId;
      if (chapters.some((c) => c.id === hash)) {
        setActiveId(hash);
      }
    };
    syncFromHash();
    window.addEventListener("hashchange", syncFromHash);
    return () => window.removeEventListener("hashchange", syncFromHash);
  }, [chapters]);

  const handleSelectSection = (id: PolicySectionId) => {
    setActiveId(id);
    if (typeof window !== "undefined") {
      window.history.replaceState(null, "", `#${id}`);
      const el = document.getElementById(id);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }
  };

  return (
    <div className="min-h-screen bg-[#FFF8F4] text-[#1D1B19] py-8 sm:py-12 px-4 sm:px-6 lg:px-10">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Breadcrumb + Editorial Header */}
        <div className="space-y-4 pb-6 border-b border-[#7A3E2D]/20">
          <nav className="flex items-center gap-2 text-xs text-[#71594D]">
            <Link href="/home" className="hover:text-[#4C0816] transition-colors">
              {locale === "vi" ? "Trang chủ" : "Home"}
            </Link>
            <Icon name="chevron_right" className="text-[14px]" />
            <span className="font-bold text-[#4C0816]">
              {locale === "vi" ? "Chính sách & Pháp lý" : "Policies & Legal"}
            </span>
          </nav>

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#7A3E2D]">
                {locale === "vi"
                  ? "TRUNG TÂM PHÁP LÝ & QUYỀN LỢI KHÁCH HÀNG"
                  : "ATELIER LEGAL & CUSTOMER PROTECTION CENTER"}
              </p>
              <h1 className="font-headline text-3xl sm:text-4xl font-bold text-[#4C0816] leading-tight">
                {locale === "vi"
                  ? "Chính sách & Điều khoản Dịch vụ"
                  : "Policies & Terms of Service"}
              </h1>
              <p className="text-sm text-[#544243] leading-relaxed">
                {locale === "vi"
                  ? "Toàn bộ quy định về bảo vệ dữ liệu cá nhân, giá bán minh bạch, hoàn tiền, giao hàng tại Đà Nẵng và minh bạch nội dung số — kèm đường dẫn tra cứu văn bản pháp luật gốc."
                  : "Complete terms governing personal data protection, VAT-inclusive pricing, refunds, Da Nang delivery standards, and responsible AI transparency — with direct links to official legal sources."}
              </p>
            </div>

            <div className="text-xs text-[#71594D] bg-white px-4 py-3 rounded-xl border border-[#7A3E2D]/20 shrink-0 space-y-0.5">
              <div className="font-bold text-[#4C0816]">
                {locale === "vi" ? "Hiệu lực áp dụng" : "Effective Date"}
              </div>
              <div>{locale === "vi" ? "Cập nhật: 12/2026" : "Last Updated: December 2026"}</div>
              <div>439 Phan Chau Trinh, Da Nang</div>
            </div>
          </div>
        </div>

        {/* Mobile Quick-Jump Pills */}
        <div className="flex lg:hidden items-center gap-2 overflow-x-auto pb-1">
          {chapters.map((chapter) => (
            <button
              key={chapter.id}
              type="button"
              onClick={() => handleSelectSection(chapter.id)}
              className={`px-3.5 py-2 rounded-full text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                activeId === chapter.id
                  ? "bg-[#4C0816] text-white shadow-xs"
                  : "bg-white text-[#71594D] border border-[#7A3E2D]/25"
              }`}
            >
              {chapter.navLabel}
            </button>
          ))}
        </div>

        {/* Main 2-Column Editorial Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Sticky Desktop Table of Contents */}
          <aside className="hidden lg:block lg:col-span-3 sticky top-24">
            <div className="bg-white rounded-2xl p-4 border border-[#7A3E2D]/20 shadow-xs space-y-2">
              <p className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest text-[#71594D]">
                {locale === "vi" ? "Mục lục chính sách" : "Policy Directory"}
              </p>
              <nav className="flex flex-col gap-1">
                {chapters.map((chapter) => {
                  const isActive = activeId === chapter.id;
                  return (
                    <button
                      key={chapter.id}
                      type="button"
                      onClick={() => handleSelectSection(chapter.id)}
                      className={`w-full text-left px-3 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer flex items-center justify-between gap-2 ${
                        isActive
                          ? "bg-[#4C0816] text-white font-bold shadow-xs"
                          : "text-[#544243] hover:bg-[#FFF8F4] hover:text-[#4C0816]"
                      }`}
                    >
                      <span>{chapter.navLabel}</span>
                      {isActive && <Icon name="chevron_right" className="text-[14px]" />}
                    </button>
                  );
                })}
              </nav>

              <div className="pt-3 mt-3 border-t border-[#7A3E2D]/15 px-2.5 space-y-1.5 text-[11px] text-[#71594D]">
                <p className="font-bold text-[#4C0816]">
                  {locale === "vi" ? "Hỗ trợ pháp lý & Đơn hàng" : "Customer Care"}
                </p>
                <p>
                  Hotline:{" "}
                  <a href="tel:0774568612" className="font-bold text-[#4C0816] hover:underline">
                    0774568612
                  </a>
                </p>
                <p>07:30 – 21:00 • Da Nang</p>
              </div>
            </div>
          </aside>

          {/* Policy Chapters */}
          <main className="lg:col-span-9 space-y-6">
            {chapters.map((chapter) => (
              <section
                key={chapter.id}
                id={chapter.id}
                className="scroll-mt-24 bg-white rounded-3xl p-6 sm:p-8 border border-[#7A3E2D]/20 shadow-xs space-y-5"
              >
                <div className="space-y-3 pb-4 border-b border-[#7A3E2D]/15">
                  <h2 className="font-headline text-xl sm:text-2xl font-bold text-[#4C0816]">
                    {chapter.title}
                  </h2>
                  <p className="text-sm text-[#544243] leading-relaxed">
                    {chapter.summary}
                  </p>

                  {/* Verified Official Legal Source Links */}
                  <div className="space-y-1.5 pt-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#71594D] flex items-center gap-1.5">
                      <Icon name="gavel" className="text-[13px] text-[#4C0816]" />
                      <span>
                        {locale === "vi"
                          ? "Văn bản pháp luật & Tiêu chuẩn gốc (Nhấn để tra cứu):"
                          : "Official Legal & Standard Sources (Click to verify):"}
                      </span>
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {chapter.references.map((ref) => (
                        <a
                          key={ref.url + ref.label}
                          href={ref.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FFF8F4] hover:bg-[#F3EDE9] border border-[#7A3E2D]/25 hover:border-[#4C0816]/50 text-[11px] font-semibold text-[#4C0816] transition-all"
                        >
                          <span>{ref.label}</span>
                          <Icon name="open_in_new" className="text-[13px] shrink-0 text-[#7A3E2D]" />
                        </a>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  {chapter.clauses.map((clause) => (
                    <div key={clause.heading} className="space-y-1.5">
                      <h3 className="text-sm font-bold text-[#1D1B19]">
                        {clause.heading}
                      </h3>
                      <ul className="space-y-1.5 text-xs sm:text-[13px] text-[#544243] leading-relaxed list-disc pl-5">
                        {clause.body.map((paragraph, idx) => (
                          <li key={idx}>{paragraph}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </section>
            ))}

            {/* Bottom Contact Card */}
            <div className="bg-[#F3EDE9] rounded-2xl p-5 sm:p-6 border border-[#7A3E2D]/20 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <h3 className="font-headline text-base font-bold text-[#4C0816]">
                  {locale === "vi"
                    ? "Cần giải đáp thêm về chính sách hoặc đơn hàng?"
                    : "Questions about our policies or your order?"}
                </h3>
                <p className="text-xs text-[#544243]">
                  {locale === "vi"
                    ? "Đội ngũ CustomCakeAI Atelier tại 439 Phan Châu Trinh, Hải Châu, Đà Nẵng luôn sẵn sàng hỗ trợ trực tiếp."
                    : "Our team at 439 Phan Chau Trinh, Hai Chau District, Da Nang is available daily from 07:30 to 21:00."}
                </p>
              </div>
              <a
                href="tel:0774568612"
                className="h-10 px-5 rounded-full bg-[#4C0816] hover:bg-[#280006] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shrink-0 transition-colors"
              >
                <Icon name="call" className="text-[15px]" />
                <span>0774568612</span>
              </a>
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}
