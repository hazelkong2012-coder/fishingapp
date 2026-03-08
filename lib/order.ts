import { Prisma } from "@prisma/client";
import { defaultDrinks, fishingFeePerHour } from "@/lib/constants";
import { prisma } from "@/lib/prisma";

type OrderWithRelations = Prisma.OrderGetPayload<{
  include: {
    orderDrinks: {
      include: {
        drink: true;
      };
    };
  };
}>;

export function getFishingFee(duration: number) {
  return (duration / 60) * fishingFeePerHour;
}

export function getDrinkTotal(
  orderDrinks: Array<{ quantity: number; drink: { price: number } }>,
) {
  return orderDrinks.reduce(
    (sum, item) => sum + item.quantity * item.drink.price,
    0,
  );
}

export function mapOrderSummary(order: OrderWithRelations) {
  const drinkTotal = getDrinkTotal(order.orderDrinks);
  const fishingFee = getFishingFee(order.duration);

  return {
    id: order.id,
    phone: order.phone,
    anonymousName: order.anonymousName,
    duration: order.duration,
    startTime: order.startTime,
    endTime: order.endTime,
    status: order.status,
    createdAt: order.createdAt,
    drinkTotal,
    fishingFee,
    currentTotal: fishingFee + drinkTotal,
    drinks: order.orderDrinks.map((item) => ({
      id: item.id,
      drinkId: item.drink.id,
      name: item.drink.name,
      price: item.drink.price,
      quantity: item.quantity,
      total: item.quantity * item.drink.price,
    })),
  };
}

export async function ensureDefaultDrinks() {
  for (const drink of defaultDrinks) {
    await prisma.drink.upsert({
      where: { name: drink.name },
      update: { price: drink.price },
      create: drink,
    });
  }
}

export async function getOrderById(orderId: number) {
  return prisma.order.findUnique({
    where: { id: orderId },
    include: {
      orderDrinks: {
        include: {
          drink: true,
        },
      },
    },
  });
}
