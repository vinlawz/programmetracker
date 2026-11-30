import { PrismaClient } from "@prisma/client";

// Single shared Prisma instance across the app to avoid exhausting DB connections.
export const prisma = new PrismaClient();
