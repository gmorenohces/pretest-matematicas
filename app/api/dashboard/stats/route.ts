import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifySessionToken } from "@/lib/session";

export const runtime = "nodejs";

type DashboardSession = {
  role: "dashboard";
  exp: number;
};

export async function GET(request: NextRequest) {
  const sessionToken = request.cookies.get("dashboard_session")?.value;

  const session = verifySessionToken<DashboardSession>(sessionToken);

  if (!session || session.role !== "dashboard") {
    return NextResponse.json(
      { message: "No autorizado." },
      { status: 401 }
    );
  }

  const attempts = await prisma.attempt.findMany({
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
              topic: true,
              order: true,
            },
          },
        },
      },
    },
  });

  const topicAccumulator = new Map<
    string,
    { topic: string; correct: number; total: number; percentage: number }
  >();

  const studentStats = attempts.map((attempt) => {
    const topics = new Map<
      string,
      { topic: string; correct: number; total: number; percentage: number }
    >();

    for (const answer of attempt.answers) {
      const topic = answer.question.topic;

      if (!topicAccumulator.has(topic)) {
        topicAccumulator.set(topic, {
          topic,
          correct: 0,
          total: 0,
          percentage: 0,
        });
      }

      if (!topics.has(topic)) {
        topics.set(topic, {
          topic,
          correct: 0,
          total: 0,
          percentage: 0,
        });
      }

      const globalTopic = topicAccumulator.get(topic)!;
      const studentTopic = topics.get(topic)!;

      globalTopic.total += 1;
      studentTopic.total += 1;

      if (answer.isCorrect) {
        globalTopic.correct += 1;
        studentTopic.correct += 1;
      }
    }

    const topicResults = Array.from(topics.values()).map((topic) => ({
      ...topic,
      percentage:
        topic.total > 0
          ? Number(((topic.correct / topic.total) * 100).toFixed(1))
          : 0,
    }));

    return {
      document: attempt.student.document,
      score: attempt.score,
      total: attempt.total,
      percentage: Number(attempt.percentage.toFixed(1)),
      createdAt: attempt.createdAt,
      topics: topicResults,
    };
  });

  const topicStats = Array.from(topicAccumulator.values()).map((topic) => ({
    ...topic,
    percentage:
      topic.total > 0
        ? Number(((topic.correct / topic.total) * 100).toFixed(1))
        : 0,
  }));

  const sortedTopics = [...topicStats].sort(
    (a, b) => a.percentage - b.percentage
  );

  const weakestTopic = sortedTopics[0] || null;
  const strongestTopic = sortedTopics[sortedTopics.length - 1] || null;

  const totalAttempts = attempts.length;

  const averagePercentage =
    totalAttempts > 0
      ? Number(
          (
            attempts.reduce((sum, attempt) => sum + attempt.percentage, 0) /
            totalAttempts
          ).toFixed(1)
        )
      : 0;

  return NextResponse.json({
    summary: {
      totalAttempts,
      averagePercentage,
      weakestTopic,
      strongestTopic,
    },
    topicStats,
    studentStats,
  });
}