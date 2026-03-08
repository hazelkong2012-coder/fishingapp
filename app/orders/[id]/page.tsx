import { notFound } from "next/navigation";

import { OrderDetailClient } from "@/components/order-detail-client";

type Props = {
  params: Promise<{ id: string }>;
};

export default async function OrderDetailPage({ params }: Props) {
  const { id } = await params;
  const orderId = Number(id);

  if (!Number.isInteger(orderId)) {
    notFound();
  }

  return <OrderDetailClient orderId={orderId} />;
}
