import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifySessionToken } from "@/lib/session";

export const runtime = "nodejs";

type StudentSession = {
  role: "student";
  studentId: number;
  document: string;
  exp: number;
  isTeacherPreview?: boolean;
};

export async function GET(request: NextRequest) {
  const sessionToken = request.cookies.get("student_session")?.value;
  const session = verifySessionToken<StudentSession>(sessionToken);

  const isTeacherPreview = Boolean(session?.isTeacherPreview);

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

  const questions = await prisma.question.findMany({
    orderBy: {
      order: "asc",
    },
    select: {
      id: true,
      order: true,
      topic: true,
      questionType: true,
      text: true,
      optionA: true,
      optionB: true,
      optionC: true,
      optionD: true,
    },
  });

  return NextResponse.json({ questions });
}
