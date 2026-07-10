import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { createSessionToken } from "@/lib/session";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const body = await request.json();

  const document = String(body.document || "").trim();
  const password = String(body.password || "").trim();

  if (!document || !password) {
    return NextResponse.json(
      { message: "Debe ingresar CC y contraseña." },
      { status: 400 },
    );
  }

  if (document.length < 5) {
    return NextResponse.json(
      { message: "La CC ingresada no parece válida." },
      { status: 400 },
    );
  }

  if (password.length < 4) {
    return NextResponse.json(
      { message: "La contraseña debe tener mínimo 4 caracteres." },
      { status: 400 },
    );
  }

  const isTeacherPreview = password === process.env.DASHBOARD_PASSWORD;

  const examControl = await prisma.examControl.findUnique({
    where: {
      key: "MAIN",
    },
  });

  if (!examControl?.isActive && !isTeacherPreview) {
    return NextResponse.json(
      {
        message:
          "El test final aún no está activo. Espere la indicación del docente.",
      },
      { status: 403 },
    );
  }

  if (isTeacherPreview) {
    const TEST_DURATION_MINUTES = 30;

    const now = new Date();
    const expiresAt = new Date(
      now.getTime() + TEST_DURATION_MINUTES * 60 * 1000,
    );

    const token = createSessionToken({
      role: "student",
      studentId: 0,
      document,
      isTeacherPreview: true,
    });

    const response = NextResponse.json({
      message: "Ingreso docente en modo revisión.",
      student: {
        document,
      },
      hasAttempt: false,
      pretestStartedAt: now,
      pretestExpiresAt: expiresAt,
      serverNow: new Date(),
      testDurationMinutes: TEST_DURATION_MINUTES,
      isTeacherPreview: true,
    });

    response.cookies.set("student_session", token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 60 * 60 * 4,
      path: "/",
    });

    return response;
  }

  let student = await prisma.student.findUnique({
    where: { document },
  });

  if (!student) {
    const passwordHash = await bcrypt.hash(password, 10);

    student = await prisma.student.create({
      data: {
        document,
        passwordHash,
      },
    });
  } else {
    const validPassword = await bcrypt.compare(password, student.passwordHash);

    if (!validPassword) {
      return NextResponse.json(
        { message: "La contraseña no coincide con esta CC." },
        { status: 401 },
      );
    }
  }

  const existingAttempt = await prisma.attempt.findFirst({
    where: {
      studentId: student.id,
    },
  });

  const TEST_DURATION_MINUTES = 30;

  let pretestStartedAt = student.pretestStartedAt;
  let pretestExpiresAt = student.pretestExpiresAt;

  if (!existingAttempt && !pretestStartedAt) {
    const now = new Date();
    const expiresAt = new Date(
      now.getTime() + TEST_DURATION_MINUTES * 60 * 1000,
    );

    student = await prisma.student.update({
      where: {
        id: student.id,
      },
      data: {
        pretestStartedAt: now,
        pretestExpiresAt: expiresAt,
      },
    });

    pretestStartedAt = student.pretestStartedAt;
    pretestExpiresAt = student.pretestExpiresAt;
  }

  const token = createSessionToken({
    role: "student",
    studentId: student.id,
    document: student.document,
  });

  const response = NextResponse.json({
    message: "Ingreso correcto.",
    student: {
      document: student.document,
    },
    hasAttempt: Boolean(existingAttempt),
    pretestStartedAt,
    pretestExpiresAt,
    serverNow: new Date(),
    testDurationMinutes: TEST_DURATION_MINUTES,
  });

  response.cookies.set("student_session", token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 4,
    path: "/",
  });

  return response;
}
