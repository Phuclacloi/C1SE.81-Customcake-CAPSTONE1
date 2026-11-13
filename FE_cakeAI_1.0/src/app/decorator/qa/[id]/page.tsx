import React from "react";
import QaStation from "@/components/Decorator/QaStation";

interface PageProps {
  params: {
    id: string;
  };
}

export default function DecoratorQaStationPage({ params }: PageProps) {
  return <QaStation orderId={params.id} />;
}
