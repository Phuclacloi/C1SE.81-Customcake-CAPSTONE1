"use client";

import React from "react";
import Link from "next/link";
import Icon from "@/components/Common/Icon";
import { WorkflowStepItem } from "./types";
import { waveStyle, riseStyle } from "./waveMotion";
import { useClientTranslation } from "@/i18n/useClientTranslation";

export interface StudioWorkflowStepsProps {
  readonly steps: WorkflowStepItem[];
  readonly className?: string;
  readonly variant?: "page" | "slide";
  readonly isActive?: boolean;
}

const VI_WORKFLOW_STEPS: Record<
  string,
  { title: string; desc: string; badgeText: string }
> = {
  "01": {
    title: "Nói hoặc nhập ý tưởng bánh",
    desc: "Chia sẻ chủ đề tiệc bằng giọng nói tiếng Việt tự nhiên hoặc gõ chữ. Hệ thống ghi nhận hương vị, cỡ bánh, số tầng và lời chúc.",
    badgeText: "Hỗ trợ nói tiếng Việt tự nhiên",
  },
  "02": {
    title: "Chọn từ 3 mẫu phác thảo 2D",
    desc: "Xem ngay 3 gợi ý mẫu bánh 2D đúng với dịp lễ của bạn, kèm bảng tính giá minh bạch 100%.",
    badgeText: "Tính giá chi tiết theo thời gian thực",
  },
  "03": {
    title: "Trang trí thêm & Nướng tươi",
    desc: "Kéo thả nến, phụ kiện và lời chúc trên khung vẽ 2D. Thợ bánh kiểm duyệt kỹ và giao tươi tận nơi tại Đà Nẵng.",
    badgeText: "Nướng tươi vào sáng ngày giao bánh",
  },
};

export default function StudioWorkflowSteps({
  steps,
  className = "",
  variant = "page",
  isActive = true,
}: StudioWorkflowStepsProps) {
  const { locale, t } = useClientTranslation();
  const isSlide = variant === "slide";

  return (
    <section
      className={`w-full bg-[#FFF8F4] px-6 md:px-12 ${
        isSlide ? "h-full flex items-center" : "py-8"
      } ${className}`}
    >
      <div
        className={`w-full max-w-[1440px] mx-auto bg-[#F3EDE9] rounded-3xl border-[1.5px] border-[#7A3E2D] shadow-inner ${
          isSlide ? "p-[clamp(20px,4vh,48px)] md:px-14" : "p-8 md:p-14"
        }`}
      >
        {/* Section Header */}
        <div
          className={`text-center max-w-2xl mx-auto space-y-2 ${isSlide ? "mb-[clamp(16px,4vh,40px)]" : "mb-12"}`}
          style={isSlide ? riseStyle(isActive, 80) : undefined}
        >
          <span className="text-xs uppercase tracking-widest text-[#71594D] font-bold">
            {locale === "vi" ? "Quy trình tự thiết kế" : "Studio Workflow"}
          </span>
          <h2 className="font-headline text-[30px] md:text-[38px] font-bold text-[#4C0816]">
            {locale === "vi" ? t.home.workflowTitle : "Bespoke Cake Design in 3 Simple Steps"}
          </h2>
          <p className="text-sm md:text-base text-[#544243]">
            {t.home.workflowSubtitle}
          </p>
        </div>

        {/* 3 Architectural Step Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 xl:gap-8">
          {steps.map((st, idx) => {
            const viStep = locale === "vi" ? VI_WORKFLOW_STEPS[st.step] : undefined;
            return (
            <div key={st.step} style={isSlide ? waveStyle(isActive, idx, 260, 160) : undefined} className="flex">
              <Link
                href="/studio"
                className={`group w-full bg-white rounded-2xl border-[1.5px] border-[#7A3E2D] relative flex flex-col justify-between shadow-sm hover:shadow-md transition-shadow ${
                  isSlide ? "p-[clamp(18px,3vh,32px)]" : "p-8"
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-baseline justify-between">
                    <span className="font-headline text-[44px] text-[#C9A45C] leading-none font-bold">
                      {st.step}
                    </span>
                    <Icon
                      name={st.icon}
                      className="text-[#71594D] text-[28px] group-hover:text-[#4C0816] transition-colors"
                    />
                  </div>
                  <div className="space-y-2">
                    <h3 className="font-headline text-[19px] font-bold text-[#280006] group-hover:text-[#4C0816] transition-colors">
                      {viStep?.title || st.title}
                    </h3>
                    <p className="text-sm text-[#544243] leading-relaxed">
                      {viStep?.desc || st.desc}
                    </p>
                  </div>
                </div>
                <div className="mt-5 bg-[#FFF8F4] p-3 rounded-lg flex items-center gap-2 text-[#71594D] text-xs font-semibold border border-[#7A3E2D]/10 group-hover:border-[#C9A45C]/40 transition-colors">
                  <Icon name={st.badgeIcon} className="text-[16px] text-[#C9A45C]" />
                  <span>{viStep?.badgeText || st.badgeText}</span>
                </div>
              </Link>
            </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
