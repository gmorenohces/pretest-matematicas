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
  const control = await prisma.examControl.upsert({
    where: {
      key: "MAIN",
    },
    update: {
      title: "Test Final",
      isActive: false,
      activatedAt: null,
    },
    create: {
      key: "MAIN",
      title: "Test Final",
      isActive: false,
      activatedAt: null,
    },
  });

  console.log("Control de examen inicializado:");
  console.log(control);
}

main()
  .catch((error) => {
    console.error("Error inicializando control:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });