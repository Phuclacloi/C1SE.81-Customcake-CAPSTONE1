"use client";

import React from "react";
import { SalesLayout } from "@/layouts/SalesLayout";
import { OrderHandoffRemittance } from "@/components/Sales/OrderHandoffRemittance";

export default function RemittancePage() {
  return (
    <SalesLayout>
      <OrderHandoffRemittance />
    </SalesLayout>
  );
}
