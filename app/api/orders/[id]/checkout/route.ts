import { NextResponse } from "next/server";

import { getOrderById, mapOrderSummary } from "@/lib/order";
import { prisma } from "@/lib/prisma";

export async function POST(
  request: Request,
  context: { params: { id?: string } },
) {
  const paramId = context?.params?.id;
  let idStr = typeof paramId === "string" ? paramId : "";
  if (!idStr) {
    const { pathname } = new URL(request.url);
    const m = pathname.match(/\/api\/orders\/(\d+)\/checkout\/?$/);
    if (m) {
      idStr = m[1];
    }
  }
  const orderId = Number(idStr);

  if (!Number.isInteger(orderId)) {
    return NextResponse.json({ error: "Invalid order id." }, { status: 400 });
  }

  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }

  if (order.status === "completed") {
    const completedOrder = await getOrderById(orderId);
    if (!completedOrder) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }
    return NextResponse.json(mapOrderSummary(completedOrder));
  }

  await prisma.order.update({
    where: { id: orderId },
    data: { status: "completed" },
  });

  const completedOrder = await getOrderById(orderId);
  if (!completedOrder) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }

  return NextResponse.json(mapOrderSummary(completedOrder));
}
