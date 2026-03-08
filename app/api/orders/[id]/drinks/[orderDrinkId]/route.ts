import { NextResponse } from "next/server";

import { getOrderById, mapOrderSummary } from "@/lib/order";
import { prisma } from "@/lib/prisma";

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string; orderDrinkId: string }> },
) {
  const { id, orderDrinkId } = await params;
  const orderId = Number(id);
  const itemId = Number(orderDrinkId);

  if (!Number.isInteger(orderId) || !Number.isInteger(itemId)) {
    return NextResponse.json({ error: "Invalid order/drink item id." }, { status: 400 });
  }

  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }

  if (order.status !== "active") {
    return NextResponse.json(
      { error: "Completed order cannot remove drinks." },
      { status: 400 },
    );
  }

  const orderDrink = await prisma.orderDrink.findFirst({
    where: {
      id: itemId,
      orderId,
    },
  });

  if (!orderDrink) {
    return NextResponse.json({ error: "Drink item not found." }, { status: 404 });
  }

  await prisma.orderDrink.delete({
    where: { id: itemId },
  });

  const updatedOrder = await getOrderById(orderId);
  if (!updatedOrder) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }

  return NextResponse.json(mapOrderSummary(updatedOrder));
}
