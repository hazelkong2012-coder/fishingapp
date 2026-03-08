import { NextResponse } from "next/server";

import { hashPassword, verifyCaptcha } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  const body = await request.json();
  const username = typeof body.username === "string" ? body.username.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";
  const captchaToken = typeof body.captchaToken === "string" ? body.captchaToken : "";
  const captchaAnswer = typeof body.captchaAnswer === "string" ? body.captchaAnswer : "";

  if (username.length < 3) {
    return NextResponse.json({ error: "Username must be at least 3 characters." }, { status: 400 });
  }

  if (password.length < 6) {
    return NextResponse.json({ error: "Password must be at least 6 characters." }, { status: 400 });
  }

  if (!captchaToken || !verifyCaptcha(captchaToken, captchaAnswer)) {
    return NextResponse.json({ error: "Invalid captcha." }, { status: 400 });
  }

  const existing = await prisma.adminUser.findUnique({
    where: { username },
  });
  if (existing) {
    return NextResponse.json({ error: "Username already exists." }, { status: 409 });
  }

  await prisma.adminUser.create({
    data: {
      username,
      passwordHash: hashPassword(password),
    },
  });

  return NextResponse.json({ success: true }, { status: 201 });
}
