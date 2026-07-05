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
  const students = await prisma.student.count();
  const questions = await prisma.question.count();
  const attempts = await prisma.attempt.count();
  const answers = await prisma.answer.count();

  console.log("Students:", students);
  console.log("Questions:", questions);
  console.log("Attempts:", attempts);
  console.log("Answers:", answers);
}

main()
  .catch((error) => {
    console.error(error);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
