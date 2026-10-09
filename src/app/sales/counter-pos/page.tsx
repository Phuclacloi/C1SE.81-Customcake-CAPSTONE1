"use client";

import React from "react";
import { SalesLayout } from "@/layouts/SalesLayout";
import { CounterCashierCheckout } from "@/components/Sales/CounterCashierCheckout";

export default function CounterPOSPage() {
  return (
    <SalesLayout>
      <CounterCashierCheckout />
    </SalesLayout>
  );
}
