import { NextResponse } from "next/server";

import { durationOptions } from "@/lib/constants";
import { getOrderById, mapOrderSummary } from "@/lib/order";
import { prisma } from "@/lib/prisma";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const orderId = Number(id);
  const body = await request.json();
  const minutes = Number(body.minutes);

  if (!Number.isInteger(orderId)) {
    return NextResponse.json({ error: "Invalid order id." }, { status: 400 });
  }

  if (!durationOptions.includes(minutes)) {
    return NextResponse.json(
      { error: "Invalid extension time." },
      { status: 400 },
    );
  }

  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }

  if (order.status !== "active") {
    return NextResponse.json(
      { error: "Completed order cannot be extended." },
      { status: 400 },
    );
  }

  await prisma.order.update({
    where: { id: orderId },
    data: {
      duration: {
        increment: minutes,
      },
      endTime: new Date(order.endTime.getTime() + minutes * 60 * 1000),
    },
  });

  const updatedOrder = await getOrderById(orderId);
  if (!updatedOrder) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }

  return NextResponse.json(mapOrderSummary(updatedOrder));
}
