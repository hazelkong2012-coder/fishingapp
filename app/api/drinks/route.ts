import { NextResponse } from "next/server";

import { ensureDefaultDrinks } from "@/lib/order";
import { prisma } from "@/lib/prisma";

export async function GET() {
  await ensureDefaultDrinks();

  const drinks = await prisma.drink.findMany({
    orderBy: { id: "asc" },
  });

  return NextResponse.json(drinks);
}
