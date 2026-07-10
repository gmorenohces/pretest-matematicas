-- CreateTable
CREATE TABLE "ExamControl" (
    "key" TEXT NOT NULL,
    "title" TEXT NOT NULL DEFAULT 'Test Final',
    "isActive" BOOLEAN NOT NULL DEFAULT false,
    "activatedAt" TIMESTAMP(3),
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ExamControl_pkey" PRIMARY KEY ("key")
);
