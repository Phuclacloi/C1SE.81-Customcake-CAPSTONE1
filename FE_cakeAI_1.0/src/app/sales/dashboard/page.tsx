"use client";

import React from "react";
import { SalesLayout } from "@/layouts/SalesLayout";
import { SalesStationDashboard } from "@/components/Sales/SalesStationDashboard";

export default function SalesDashboardPage() {
  return (
    <SalesLayout>
      <SalesStationDashboard />
    </SalesLayout>
  );
}
