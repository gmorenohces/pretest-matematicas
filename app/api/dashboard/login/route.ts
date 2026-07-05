import { NextRequest, NextResponse } from "next/server";
import { createSessionToken } from "@/lib/session";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const body = await request.json();

  const password = String(body.password || "").trim();

  if (!password) {
    return NextResponse.json(
      { message: "Debe ingresar la clave docente." },
      { status: 400 }
    );
  }

  if (password !== process.env.DASHBOARD_PASSWORD) {
    return NextResponse.json(
      { message: "Clave docente incorrecta." },
      { status: 401 }
    );
  }

  const token = createSessionToken({
    role: "dashboard",
  });

  const response = NextResponse.json({
    message: "Ingreso docente correcto.",
  });

  response.cookies.set("dashboard_session", token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 4,
    path: "/",
  });

  return response;
}