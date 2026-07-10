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

type SubmittedAnswer = {
  questionId: number;
  selectedOption: string;
};

export async function POST(request: NextRequest) {
  const sessionToken = request.cookies.get("student_session")?.value;

  const session = verifySessionToken<StudentSession>(sessionToken);

  if (!session || session.role !== "student") {
    return NextResponse.json(
      { message: "Sesión de estudiante no válida." },
      { status: 401 },
    );
  }

  const examControl = await prisma.examControl.findUnique({
    where: {
      key: "MAIN",
    },
  });

  if (!examControl?.isActive && !session.isTeacherPreview) {
    return NextResponse.json(
      {
        message: "El test final no está activo para recibir respuestas.",
      },
      { status: 403 },
    );
  }

  const body = await request.json();

  const answers = body.answers as SubmittedAnswer[];

  if (!Array.isArray(answers)) {
    return NextResponse.json(
      { message: "Formato de respuestas no válido." },
      { status: 400 },
    );
  }

  const existingAttempt = await prisma.attempt.findFirst({
    where: {
      studentId: session.studentId,
    },
  });

  if (existingAttempt) {
    return NextResponse.json(
      { message: "Este estudiante ya presentó el test final." },
      { status: 409 },
    );
  }

  const questions = await prisma.question.findMany({
    orderBy: {
      order: "asc",
    },
    select: {
      id: true,
      correctOption: true,
    },
  });

  if (questions.length !== 20) {
    return NextResponse.json(
      { message: "No se encontraron las 20 preguntas del test final." },
      { status: 400 },
    );
  }

  const submittedAnswerMap = new Map<number, string>();

  for (const answer of answers) {
    const questionId = Number(answer.questionId);
    const selectedOption = String(answer.selectedOption || "")
      .trim()
      .toUpperCase();

    if (["A", "B", "C", "D"].includes(selectedOption)) {
      submittedAnswerMap.set(questionId, selectedOption);
    }
  }

  let score = 0;

  const answerData = questions.map((question) => {
    const selectedOption = submittedAnswerMap.get(question.id) || "Z";

    const isCorrect = question.correctOption === selectedOption;

    if (isCorrect) {
      score += 1;
    }

    return {
      questionId: question.id,
      selectedOption,
      isCorrect,
    };
  });

  const percentage = (score / 20) * 100;

  if (session.isTeacherPreview) {
    return NextResponse.json({
      message:
        "Modo revisión docente: el resultado fue calculado, pero no se guardó en la base de datos.",
      attemptId: null,
      score,
      total: 20,
      percentage,
      isTeacherPreview: true,
    });
  }

  const attempt = await prisma.attempt.create({
    data: {
      studentId: session.studentId,
      score,
      total: 20,
      percentage,
      answers: {
        create: answerData,
      },
    },
  });

  return NextResponse.json({
    message: "Test final enviado correctamente.",
    attemptId: attempt.id,
    score,
    total: 20,
    percentage,
  });
}
