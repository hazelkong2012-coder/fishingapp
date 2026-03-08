import { NextResponse } from "next/server";

import { getOrderById, mapOrderSummary } from "@/lib/order";
import { prisma } from "@/lib/prisma";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const orderId = Number(id);
  const body = await request.json();
  const drinkId = Number(body.drinkId);
  const quantity = Number(body.quantity);

  if (!Number.isInteger(orderId) || !Number.isInteger(drinkId)) {
    return NextResponse.json({ error: "Invalid order/drink id." }, { status: 400 });
  }

  if (!Number.isInteger(quantity) || quantity <= 0) {
    return NextResponse.json({ error: "Quantity must be positive integer." }, { status: 400 });
  }

  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }

  if (order.status !== "active") {
    return NextResponse.json(
      { error: "Completed order cannot add drinks." },
      { status: 400 },
    );
  }

  const drink = await prisma.drink.findUnique({ where: { id: drinkId } });
  if (!drink) {
    return NextResponse.json({ error: "Drink not found." }, { status: 404 });
  }

  await prisma.orderDrink.upsert({
    where: {
      orderId_drinkId: {
        orderId,
        drinkId,
      },
    },
    update: {
      quantity: {
        increment: quantity,
      },
    },
    create: {
      orderId,
      drinkId,
      quantity,
    },
  });

  const updatedOrder = await getOrderById(orderId);
  if (!updatedOrder) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }

  return NextResponse.json(mapOrderSummary(updatedOrder));
}
