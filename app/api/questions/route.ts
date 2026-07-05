import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function GET() {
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