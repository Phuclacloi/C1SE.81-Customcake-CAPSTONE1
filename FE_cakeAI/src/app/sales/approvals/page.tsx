"use client";

import React from "react";
import { SalesLayout } from "@/layouts/SalesLayout";
import { CustomOrderApprovalQueue } from "@/components/Sales/CustomOrderApprovalQueue";

export default function SalesApprovalsPage() {
  return (
    <SalesLayout>
      <CustomOrderApprovalQueue />
    </SalesLayout>
  );
}
