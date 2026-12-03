import { PrismaClient } from "@prisma/client";

// Single shared Prisma instance across the app (and warm serverless invocations)
// to avoid exhausting DB connections.
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma = globalForPrisma.prisma ?? new PrismaClient();
globalForPrisma.prisma = prisma;
