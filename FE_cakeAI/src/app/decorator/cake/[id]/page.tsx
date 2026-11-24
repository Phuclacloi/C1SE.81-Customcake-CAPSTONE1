import React from "react";
import DecoratorLayout from "@/layouts/DecoratorLayout";
import CakeDecorationDetail from "@/components/Decorator/Detail";

interface PageProps {
  params: {
    id: string;
  };
}

export default function DecoratorCakeDetailPage({ params }: PageProps) {
  return (
    <DecoratorLayout>
      <CakeDecorationDetail orderId={params.id} />
    </DecoratorLayout>
  );
}
