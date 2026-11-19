"use client";

import React from "react";
import Icon from "@/components/Common/Icon";
import { TrustPillarItem } from "./types";
import { useClientTranslation } from "@/i18n/useClientTranslation";

export interface ArtisanalTrustPillarsProps {
  readonly pillars: TrustPillarItem[];
  readonly className?: string;
}

const VI_TRUST_PILLARS: Record<string, { title: string; desc: string }> = {
  bakery_dining: {
    title: "Nướng tươi sáng ngày giao",
    desc: "Không trữ đông. Mỗi chiếc bánh được làm mới chỉ vài giờ trước khi giao.",
  },
  photo_camera: {
    title: "Gửi 2 ảnh thật trước khi giao",
    desc: "Thợ trang trí chụp 2 ảnh bánh thật trên bàn xoay và trong hộp gửi bạn xem trước.",
  },
  verified: {
    title: "Giá cả minh bạch 100%",
    desc: "Không phí ẩn. Hiển thị rõ từng hạng mục kích thước, phụ kiện và phí giao.",
  },
  qr_code_2: {
    title: "Thanh toán VietQR nhanh gọn",
    desc: "Chuyển khoản miễn phí, xác nhận tự động tức thì qua ngân hàng.",
  },
};

export default function ArtisanalTrustPillars({
  pillars,
  className = "",
}: ArtisanalTrustPillarsProps) {
  const { locale } = useClientTranslation();

  return (
    <section className={`w-full bg-[#FFF8F4] px-6 md:px-12 py-6 mb-12 ${className}`}>
      <div className="max-w-[1440px] mx-auto bg-white rounded-2xl border-[1.5px] border-[#7A3E2D] p-6 md:p-10 shadow-md">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {pillars.map((pil) => {
            const viPil = locale === "vi" ? VI_TRUST_PILLARS[pil.icon] : undefined;
            return (
            <div key={pil.title} className="space-y-3">
              <div className="w-12 h-12 rounded-xl bg-[#fddccc] flex items-center justify-center text-[#280006]">
                <Icon name={pil.icon} className="text-[24px]" />
              </div>
              <h4 className="font-headline text-[17px] font-bold text-[#280006]">
                {viPil?.title || pil.title}
              </h4>
              <p className="text-xs text-[#544243] leading-relaxed">
                {viPil?.desc || pil.desc}
              </p>
            </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
