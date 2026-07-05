import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifySessionToken } from "@/lib/session";

export const runtime = "nodejs";

type StudentSession = {
  role: "student";
  studentId: number;
  document: string;
  exp: number;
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
      { status: 401 }
    );
  }

  const body = await request.json();

  const answers = body.answers as SubmittedAnswer[];

  if (!Array.isArray(answers) || answers.length !== 20) {
    return NextResponse.json(
      { message: "Debe responder las 20 preguntas." },
      { status: 400 }
    );
  }

  const existingAttempt = await prisma.attempt.findFirst({
    where: {
      studentId: session.studentId,
    },
  });

  if (existingAttempt) {
    return NextResponse.json(
      { message: "Este estudiante ya presentó el pretest." },
      { status: 409 }
    );
  }

  const questionIds = answers.map((answer) => answer.questionId);

  const questions = await prisma.question.findMany({
    where: {
      id: {
        in: questionIds,
      },
    },
    select: {
      id: true,
      correctOption: true,
    },
  });

  if (questions.length !== 20) {
    return NextResponse.json(
      { message: "Las preguntas enviadas no son válidas." },
      { status: 400 }
    );
  }

  const questionMap = new Map(
    questions.map((question) => [question.id, question])
  );

  let score = 0;

  const answerData = answers.map((answer) => {
    const question = questionMap.get(answer.questionId);

    const selectedOption = String(answer.selectedOption || "")
      .trim()
      .toUpperCase();

    const isCorrect = question?.correctOption === selectedOption;

    if (isCorrect) {
      score += 1;
    }

    return {
      questionId: answer.questionId,
      selectedOption,
      isCorrect,
    };
  });

  const percentage = (score / 20) * 100;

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
    message: "Pretest enviado correctamente.",
    attemptId: attempt.id,
    score,
    total: 20,
    percentage,
  });
}