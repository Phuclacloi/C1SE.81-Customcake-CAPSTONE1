import React from "react";
import { OrderStatus } from "@/types/order";

interface StatusBadgeProps {
  status: OrderStatus;
}

const statusMap: Record<OrderStatus, { label: string; bg: string; text: string; border: string }> = {
  DRAFT: { label: "Bản nháp", bg: "bg-surface-warm", text: "text-mocha", border: "border-mocha/20" },
  PENDING_PAYMENT: { label: "Chờ thanh toán", bg: "bg-amber-50", text: "text-amber-800", border: "border-amber-300" },
  PAID_PENDING_APPROVAL: {
    label: "Đã TT - Chờ NV-BH duyệt",
    bg: "bg-blue-50",
    text: "text-blue-800",
    border: "border-blue-300",
  },
  APPROVED_IN_PRODUCTION: {
    label: "Đã duyệt - Vào bếp nướng",
    bg: "bg-purple-50",
    text: "text-purple-800",
    border: "border-purple-300",
  },
  APPROVED: {
    label: "Đã duyệt sản xuất",
    bg: "bg-purple-50",
    text: "text-purple-800",
    border: "border-purple-300",
  },
  BAKING_SPONGE: {
    label: "Đang nướng cốt bạt",
    bg: "bg-orange-50",
    text: "text-orange-800",
    border: "border-orange-300",
  },
  BAKING: {
    label: "Đang nướng bánh",
    bg: "bg-orange-50",
    text: "text-orange-800",
    border: "border-orange-300",
  },
  SPONGE_READY_FOR_DECOR: {
    label: "Cốt xong - Chờ Decor",
    bg: "bg-yellow-50",
    text: "text-yellow-800",
    border: "border-yellow-300",
  },
  SPONGE_READY: {
    label: "Cốt bạt sẵn sàng",
    bg: "bg-yellow-50",
    text: "text-yellow-800",
    border: "border-yellow-300",
  },
  DECORATING: {
    label: "Thợ đang trang trí",
    bg: "bg-indigo-50",
    text: "text-indigo-800",
    border: "border-indigo-300",
  },
  QA_PHOTOS_SUBMITTED: {
    label: "Đã chụp 2 ảnh QA",
    bg: "bg-emerald-50",
    text: "text-emerald-800",
    border: "border-emerald-300",
  },
  QA_VERIFIED: {
    label: "Đã kiểm định QA",
    bg: "bg-emerald-50",
    text: "text-emerald-800",
    border: "border-emerald-300",
  },
  PACKAGED_READY_FOR_HANDOFF: {
    label: "Đã đóng hộp dán tem A5",
    bg: "bg-teal-50",
    text: "text-teal-800",
    border: "border-teal-300",
  },
  READY_FOR_PICKUP: {
    label: "Sẵn sàng nhận tại tiệm",
    bg: "bg-teal-50",
    text: "text-teal-800",
    border: "border-teal-300",
  },
  OUT_FOR_DELIVERY: {
    label: "Đang giao hàng",
    bg: "bg-cyan-50",
    text: "text-cyan-800",
    border: "border-cyan-300",
  },
  COMPLETED: {
    label: "Hoàn tất đơn hàng",
    bg: "bg-green-50",
    text: "text-green-800",
    border: "border-green-300",
  },
  CANCELLED: { label: "Đã hủy", bg: "bg-red-50", text: "text-red-800", border: "border-red-300" },
  REJECTED_FEASIBILITY: {
    label: "NV-BH từ chối (Bất khả thi)",
    bg: "bg-rose-50",
    text: "text-rose-800",
    border: "border-rose-300",
  },
};

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status }) => {
  const conf = statusMap[status] || {
    label: status,
    bg: "bg-gray-100",
    text: "text-gray-800",
    border: "border-gray-200",
  };

  return (
    <span
      className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border ${conf.bg} ${conf.text} ${conf.border}`}
    >
      <span className="w-1.5 h-1.5 rounded-full mr-1.5 bg-current opacity-70 animate-pulse" />
      {conf.label}
    </span>
  );
};
