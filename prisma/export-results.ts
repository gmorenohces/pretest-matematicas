import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { PrismaClient } from "../generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL,
});

const prisma = new PrismaClient({
  adapter,
});

function csvEscape(value: unknown) {
  if (value === null || value === undefined) return "";

  const text = String(value).replace(/"/g, '""');

  if (text.includes(",") || text.includes("\n") || text.includes('"')) {
    return `"${text}"`;
  }

  return text;
}

async function main() {
  const attempts = await prisma.attempt.findMany({
    orderBy: {
      createdAt: "asc",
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
              questionType: true,
              text: true,
              correctOption: true,
            },
          },
        },
        orderBy: {
          question: {
            order: "asc",
          },
        },
      },
    },
  });

  const rows: Record<string, unknown>[] = [];

  for (const attempt of attempts) {
    const baseRow: Record<string, unknown> = {
      documento: attempt.student.document,
      puntaje: attempt.score,
      total: attempt.total,
      porcentaje: attempt.percentage,
      fecha_presentacion: attempt.createdAt.toISOString(),
    };

    const topicStats = new Map<string, { correct: number; total: number }>();

    for (const answer of attempt.answers) {
      const topic = answer.question.topic;

      if (!topicStats.has(topic)) {
        topicStats.set(topic, {
          correct: 0,
          total: 0,
        });
      }

      const stat = topicStats.get(topic)!;
      stat.total += 1;

      if (answer.isCorrect) {
        stat.correct += 1;
      }

      baseRow[`P${answer.question.order}_tema`] = answer.question.topic;
      baseRow[`P${answer.question.order}_respuesta`] =
        answer.selectedOption === "Z" ? "Sin responder" : answer.selectedOption;
      baseRow[`P${answer.question.order}_correcta`] =
        answer.question.correctOption;
      baseRow[`P${answer.question.order}_resultado`] = answer.isCorrect
        ? "Correcta"
        : "Incorrecta";
    }

    for (const [topic, stat] of topicStats.entries()) {
      const key = topic
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-zA-Z0-9]+/g, "_")
        .replace(/^_|_$/g, "")
        .toLowerCase();

      baseRow[`${key}_correctas`] = stat.correct;
      baseRow[`${key}_total`] = stat.total;
      baseRow[`${key}_porcentaje`] =
        stat.total > 0
          ? Number(((stat.correct / stat.total) * 100).toFixed(1))
          : 0;
    }

    rows.push(baseRow);
  }

  const exportDir = path.join(process.cwd(), "exports");

  if (!fs.existsSync(exportDir)) {
    fs.mkdirSync(exportDir);
  }

  const filePath = path.join(exportDir, "resultados_pretest.csv");

  const headers = Array.from(
    rows.reduce((set, row) => {
      Object.keys(row).forEach((key) => set.add(key));
      return set;
    }, new Set<string>()),
  );

  const csv = [
    headers.join(","),
    ...rows.map((row) =>
      headers.map((header) => csvEscape(row[header])).join(","),
    ),
  ].join("\n");

  fs.writeFileSync(filePath, csv, "utf8");

  console.log("Exportación finalizada.");
  console.log("Intentos exportados:", attempts.length);
  console.log("Archivo generado:", filePath);
}

main()
  .catch((error) => {
    console.error("Error exportando resultados:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
