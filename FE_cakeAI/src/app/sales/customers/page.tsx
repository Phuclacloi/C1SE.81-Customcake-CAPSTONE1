"use client";

import React from "react";
import { SalesLayout } from "@/layouts/SalesLayout";
import { CustomerCRMList } from "@/components/Sales/CustomerCRMList";

export default function CustomersPage() {
  return (
    <SalesLayout>
      <CustomerCRMList />
    </SalesLayout>
  );
}
