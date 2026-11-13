import React from "react";
import { OrderStatus } from "@/types/order";

interface StatusBadgeProps {
  status: OrderStatus;
}

const statusMap: Record<OrderStatus, { label: string; bg: string; text: string; border: string }> = {
  DRAFT: { label: "Draft", bg: "bg-surface-warm", text: "text-mocha", border: "border-mocha/20" },
  PENDING_PAYMENT: { label: "Awaiting Payment", bg: "bg-amber-50", text: "text-amber-800", border: "border-amber-300" },
  PAID_PENDING_APPROVAL: {
    label: "Paid • Awaiting NV-BH Review",
    bg: "bg-blue-50",
    text: "text-blue-800",
    border: "border-blue-300",
  },
  APPROVED_IN_PRODUCTION: {
    label: "Approved • In Production",
    bg: "bg-purple-50",
    text: "text-purple-800",
    border: "border-purple-300",
  },
  APPROVED: {
    label: "Approved for Production",
    bg: "bg-purple-50",
    text: "text-purple-800",
    border: "border-purple-300",
  },
  BAKING_SPONGE: {
    label: "Baking Sponge Layers",
    bg: "bg-orange-50",
    text: "text-orange-800",
    border: "border-orange-300",
  },
  BAKING: {
    label: "Baking in Hearth Oven",
    bg: "bg-orange-50",
    text: "text-orange-800",
    border: "border-orange-300",
  },
  SPONGE_READY_FOR_DECOR: {
    label: "Sponge Cooled • Awaiting Decor",
    bg: "bg-yellow-50",
    text: "text-yellow-800",
    border: "border-yellow-300",
  },
  SPONGE_READY: {
    label: "Sponge Ready for Decor",
    bg: "bg-yellow-50",
    text: "text-yellow-800",
    border: "border-yellow-300",
  },
  DECORATING: {
    label: "Artisan Decorating in Progress",
    bg: "bg-indigo-50",
    text: "text-indigo-800",
    border: "border-indigo-300",
  },
  QA_PHOTOS_SUBMITTED: {
    label: "Dual QA Photos Logged",
    bg: "bg-emerald-50",
    text: "text-emerald-800",
    border: "border-emerald-300",
  },
  QA_VERIFIED: {
    label: "QA Verified",
    bg: "bg-emerald-50",
    text: "text-emerald-800",
    border: "border-emerald-300",
  },
  PACKAGED_READY_FOR_HANDOFF: {
    label: "Packaged & A5 Labelled",
    bg: "bg-teal-50",
    text: "text-teal-800",
    border: "border-teal-300",
  },
  READY_FOR_PICKUP: {
    label: "Ready for Atelier Pickup",
    bg: "bg-teal-50",
    text: "text-teal-800",
    border: "border-teal-300",
  },
  OUT_FOR_DELIVERY: {
    label: "Out for Courier Delivery",
    bg: "bg-cyan-50",
    text: "text-cyan-800",
    border: "border-cyan-300",
  },
  COMPLETED: {
    label: "Completed & Delivered",
    bg: "bg-green-50",
    text: "text-green-800",
    border: "border-green-300",
  },
  CANCELLED: { label: "Cancelled", bg: "bg-red-50", text: "text-red-800", border: "border-red-300" },
  REJECTED_FEASIBILITY: {
    label: "Feasibility Declined by NV-BH",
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
