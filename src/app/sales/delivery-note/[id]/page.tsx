"use client";

import React from "react";
import { useParams } from "next/navigation";
import { SalesLayout } from "@/layouts/SalesLayout";
import { PrintableA5DeliverySlip } from "@/components/Sales/PrintableA5DeliverySlip";

export default function DeliveryNotePage() {
  const params = useParams();
  const id = (params?.id as string) || "ord-8812";

  return (
    <SalesLayout>
      <PrintableA5DeliverySlip orderId={id} />
    </SalesLayout>
  );
}
