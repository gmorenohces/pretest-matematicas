import "dotenv/config";
import { PrismaClient } from "../generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL,
});

const prisma = new PrismaClient({
  adapter,
});

async function main() {
  console.log("Limpiando respuestas, intentos y estudiantes de prueba...");

  const deletedAnswers = await prisma.answer.deleteMany({});
  const deletedAttempts = await prisma.attempt.deleteMany({});
  const deletedStudents = await prisma.student.deleteMany({});

  console.log("Respuestas eliminadas:", deletedAnswers.count);
  console.log("Intentos eliminados:", deletedAttempts.count);
  console.log("Estudiantes eliminados:", deletedStudents.count);
  console.log("Limpieza finalizada. Las preguntas se conservaron.");
}

main()
  .catch((error) => {
    console.error("Error limpiando datos:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });