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

export async function GET(request: NextRequest) {
  const sessionToken = request.cookies.get("student_session")?.value;

  const session = verifySessionToken<StudentSession>(sessionToken);

  if (!session || session.role !== "student") {
    return NextResponse.json(
      { message: "Sesión de estudiante no válida." },
      { status: 401 },
    );
  }

  const attempt = await prisma.attempt.findFirst({
    where: {
      studentId: session.studentId,
    },
    orderBy: {
      createdAt: "desc",
    },
    include: {
      student: {
        select: {
          document: true,
        },
      },
      answers: {
        include: {
          question: {
            select: {
              order: true,
              topic: true,
              text: true,
              optionA: true,
              optionB: true,
              optionC: true,
              optionD: true,
              correctOption: true,
            },
          },
        },
      },
    },
  });

  if (!attempt) {
    return NextResponse.json(
      { message: "Este estudiante aún no tiene resultados registrados." },
      { status: 404 },
    );
  }

  const topicMap = new Map<
    string,
    { topic: string; correct: number; total: number; percentage: number }
  >();

  const answerDetails = attempt.answers
    .sort((a, b) => a.question.order - b.question.order)
    .map((answer) => {
      const topic = answer.question.topic;

      if (!topicMap.has(topic)) {
        topicMap.set(topic, {
          topic,
          correct: 0,
          total: 0,
          percentage: 0,
        });
      }

      const topicStat = topicMap.get(topic)!;
      topicStat.total += 1;

      if (answer.isCorrect) {
        topicStat.correct += 1;
      }

      return {
        questionOrder: answer.question.order,
        topic,
        question: answer.question.text,
        selectedOption: answer.selectedOption,
        correctOption: answer.question.correctOption,
        isCorrect: answer.isCorrect,
      };
    });

  const topicStats = Array.from(topicMap.values()).map((topic) => ({
    ...topic,
    percentage:
      topic.total > 0
        ? Number(((topic.correct / topic.total) * 100).toFixed(1))
        : 0,
  }));

  const sortedTopics = [...topicStats].sort(
    (a, b) => a.percentage - b.percentage,
  );

  return NextResponse.json({
    document: attempt.student.document,
    score: attempt.score,
    total: attempt.total,
    percentage: Number(attempt.percentage.toFixed(1)),
    createdAt: attempt.createdAt,
    weakestTopic: sortedTopics[0] || null,
    strongestTopic: sortedTopics[sortedTopics.length - 1] || null,
    topicStats,
    answerDetails,
  });
}
