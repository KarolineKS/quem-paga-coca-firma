import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🔄 Resetando banco de dados...');
  
  // Deletar todas as tabelas na ordem correta (respeitando foreign keys)
  await prisma.$executeRawUnsafe('DROP TABLE IF EXISTS "home_office_recorrente" CASCADE');
  await prisma.$executeRawUnsafe('DROP TABLE IF EXISTS "ferias" CASCADE');
  await prisma.$executeRawUnsafe('DROP TABLE IF EXISTS "ordem_rotacao" CASCADE');
  await prisma.$executeRawUnsafe('DROP TABLE IF EXISTS "dias_home_office" CASCADE');
  await prisma.$executeRawUnsafe('DROP TABLE IF EXISTS "pessoas" CASCADE');
  
  console.log('✅ Tabelas removidas');
  console.log('📦 Aplicando migrations...');
}

main()
  .catch((e) => {
    console.error('❌ Erro:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
