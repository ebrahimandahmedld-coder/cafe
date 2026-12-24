import { PrismaClient } from '@prisma/client';

const db = new PrismaClient();

/** يمنح دور المدير لحساب مسجل. الاستخدام: pnpm make-admin you@mail.com */
async function main(): Promise<void> {
  const email = process.argv.at(-1)?.toLowerCase();
  const { count } = await db.user.updateMany({ where: { email }, data: { role: 'ADMIN' } });
  console.log(count ? 'Done' : 'User not found, register first');
}
main().finally(() => db.$disconnect());
