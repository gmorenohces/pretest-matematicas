import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function GET() {
  const examControl = await prisma.examControl.findUnique({
    where: {
      key: "MAIN",
    },
  });

  if (!examControl?.isActive) {
    return NextResponse.json(
      {
        message:
          "El test final aún no está activo. Espere la indicación del docente.",
      },
      { status: 403 }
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