"use client";

import React from "react";
import { useParams } from "next/navigation";
import { SalesLayout } from "@/layouts/SalesLayout";
import { FeasibilityReviewStation } from "@/components/Sales/FeasibilityReviewStation";

export default function FeasibilityPage() {
  const params = useParams();
  const id = (params?.id as string) || "ord-8812";

  return (
    <SalesLayout>
      <FeasibilityReviewStation orderId={id} />
    </SalesLayout>
  );
}
