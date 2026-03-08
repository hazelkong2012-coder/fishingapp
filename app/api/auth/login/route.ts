import { NextResponse } from "next/server";

import { verifyCaptcha, verifyPassword } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  const body = await request.json();
  const username = typeof body.username === "string" ? body.username.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";
  const captchaToken = typeof body.captchaToken === "string" ? body.captchaToken : "";
  const captchaAnswer = typeof body.captchaAnswer === "string" ? body.captchaAnswer : "";

  if (!username || !password) {
    return NextResponse.json({ error: "Username and password are required." }, { status: 400 });
  }

  if (!captchaToken || !verifyCaptcha(captchaToken, captchaAnswer)) {
    return NextResponse.json({ error: "Invalid captcha." }, { status: 400 });
  }

  const user = await prisma.adminUser.findUnique({
    where: { username },
  });

  if (!user) {
    const count = await prisma.adminUser.count();
    if (count === 0 && username === "admin" && password === "admin") {
      const created = await prisma.adminUser.create({
        data: {
          username: "admin",
          passwordHash: (await import("@/lib/auth")).hashPassword("admin"),
        },
      });
      const bootstrapResponse = NextResponse.json({ success: true, bootstrap: true });
      bootstrapResponse.cookies.set("fishing_auth", String(created.id), {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: 60 * 60 * 12,
      });
      return bootstrapResponse;
    }
    return NextResponse.json({ error: "Invalid username or password." }, { status: 401 });
  }

  if (!verifyPassword(password, user.passwordHash)) {
    return NextResponse.json({ error: "Invalid username or password." }, { status: 401 });
  }

  const response = NextResponse.json({ success: true });
  response.cookies.set("fishing_auth", String(user.id), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 12,
  });

  return response;
}
