import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifySessionToken } from "@/lib/session";

export const runtime = "nodejs";

type DashboardSession = {
  role: "dashboard";
  exp: number;
};

function isDashboardAuthorized(request: NextRequest) {
  const sessionToken = request.cookies.get("dashboard_session")?.value;
  const session = verifySessionToken<DashboardSession>(sessionToken);

  return Boolean(session && session.role === "dashboard");
}

export async function GET(request: NextRequest) {
  if (!isDashboardAuthorized(request)) {
    return NextResponse.json({ message: "No autorizado." }, { status: 401 });
  }

  const control = await prisma.examControl.upsert({
    where: {
      key: "MAIN",
    },
    update: {},
    create: {
      key: "MAIN",
      title: "Test Final",
      isActive: false,
      activatedAt: null,
    },
  });

  return NextResponse.json({ control });
}

export async function PATCH(request: NextRequest) {
  if (!isDashboardAuthorized(request)) {
    return NextResponse.json({ message: "No autorizado." }, { status: 401 });
  }

  const body = await request.json();
  const isActive = Boolean(body.isActive);

  const control = await prisma.examControl.upsert({
    where: {
      key: "MAIN",
    },
    update: {
      isActive,
      activatedAt: isActive ? new Date() : null,
    },
    create: {
      key: "MAIN",
      title: "Test Final",
      isActive,
      activatedAt: isActive ? new Date() : null,
    },
  });

  return NextResponse.json({
    message: isActive
      ? "Test final activado correctamente."
      : "Test final desactivado correctamente.",
    control,
  });
}
