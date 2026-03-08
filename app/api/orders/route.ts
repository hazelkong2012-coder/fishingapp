import { NextResponse } from "next/server";

import { durationOptions } from "@/lib/constants";
import { ensureDefaultDrinks, mapOrderSummary } from "@/lib/order";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status");
  const phone = searchParams.get("phone");

  const orders = await prisma.order.findMany({
    where: {
      ...(status ? { status: status === "completed" ? "completed" : "active" } : {}),
      ...(phone
        ? {
            phone: {
              contains: phone,
            },
          }
        : {}),
    },
    include: {
      orderDrinks: {
        include: {
          drink: true,
        },
      },
    },
    orderBy: {
      endTime: "asc",
    },
  });

  return NextResponse.json(orders.map(mapOrderSummary));
}

export async function POST(request: Request) {
  const body = await request.json();
  const duration = Number(body.duration);
  const phone = typeof body.phone === "string" ? body.phone.trim() : "";
  const anonymousName =
    typeof body.anonymousName === "string" ? body.anonymousName.trim() : "";

  if (!durationOptions.includes(duration)) {
    return NextResponse.json(
      { error: "Invalid duration. Only 30 minutes to 8 hours are supported." },
      { status: 400 },
    );
  }

  if (!phone && !anonymousName) {
    return NextResponse.json(
      { error: "Phone or anonymous name is required." },
      { status: 400 },
    );
  }

  await ensureDefaultDrinks();

  const start = new Date();
  const end = new Date(start.getTime() + duration * 60 * 1000);

  const order = await prisma.order.create({
    data: {
      phone: phone || null,
      anonymousName: anonymousName || null,
      duration,
      startTime: start,
      endTime: end,
      status: "active",
    },
    include: {
      orderDrinks: {
        include: {
          drink: true,
        },
      },
    },
  });

  return NextResponse.json(mapOrderSummary(order), { status: 201 });
}
