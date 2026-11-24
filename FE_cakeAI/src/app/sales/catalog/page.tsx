"use client";

import React from "react";
import { SalesLayout } from "@/layouts/SalesLayout";
import { CakeCatalogManager } from "@/components/Sales/CakeCatalogManager";

export default function CatalogPage() {
  return (
    <SalesLayout>
      <CakeCatalogManager />
    </SalesLayout>
  );
}
