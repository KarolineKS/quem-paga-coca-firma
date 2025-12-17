import { neon } from '@neondatabase/serverless';

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL não está definida nas variáveis de ambiente');
}

export const sql = neon(process.env.DATABASE_URL);

// Inicializar o banco de dados
export async function initDatabase() {
  try {
    // Criar tabela de pessoas
    await sql`
      CREATE TABLE IF NOT EXISTS pessoas (
        id SERIAL PRIMARY KEY,
        nome VARCHAR(255) NOT NULL,
        setor VARCHAR(255),
        data_nascimento DATE,
        ativo BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `;

    // Adicionar coluna setor se não existir (migração)
    // PostgreSQL não suporta IF NOT EXISTS em ADD COLUMN, então verificamos primeiro
    try {
      const colunaSetor = await sql`
        SELECT column_name 
        FROM information_schema.columns 
        WHERE table_name = 'pessoas' AND column_name = 'setor'
      ` as { column_name: string }[];
      if (colunaSetor.length === 0) {
        await sql`ALTER TABLE pessoas ADD COLUMN setor VARCHAR(255)`;
      }
    } catch (error: any) {
      // Ignorar erro se a coluna já existir (código 42701 = duplicate column)
      if (error.code !== '42701' && !error.message?.includes('already exists') && !error.message?.includes('duplicate')) {
        console.warn('Aviso ao adicionar coluna setor:', error.message);
      }
    }

    // Adicionar coluna data_nascimento se não existir (migração)
    try {
      const colunaDataNasc = await sql`
        SELECT column_name 
        FROM information_schema.columns 
        WHERE table_name = 'pessoas' AND column_name = 'data_nascimento'
      ` as { column_name: string }[];
      if (colunaDataNasc.length === 0) {
        await sql`ALTER TABLE pessoas ADD COLUMN data_nascimento DATE`;
      }
    } catch (error: any) {
      // Ignorar erro se a coluna já existir (código 42701 = duplicate column)
      if (error.code !== '42701' && !error.message?.includes('already exists') && !error.message?.includes('duplicate')) {
        console.warn('Aviso ao adicionar coluna data_nascimento:', error.message);
      }
    }

    // Criar tabela de dias de home office
    await sql`
      CREATE TABLE IF NOT EXISTS dias_home_office (
        id SERIAL PRIMARY KEY,
        pessoa_id INTEGER NOT NULL REFERENCES pessoas(id) ON DELETE CASCADE,
        data DATE NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(pessoa_id, data)
      )
    `;

    // Criar índices para melhor performance
    await sql`
      CREATE INDEX IF NOT EXISTS idx_dias_home_office_pessoa 
      ON dias_home_office(pessoa_id)
    `;

    await sql`
      CREATE INDEX IF NOT EXISTS idx_dias_home_office_data 
      ON dias_home_office(data)
    `;

    // Criar tabela de ordem de rotação (simplificada - sem mês/ano)
    await sql`
      CREATE TABLE IF NOT EXISTS ordem_rotacao (
        id SERIAL PRIMARY KEY,
        pessoa_id INTEGER NOT NULL REFERENCES pessoas(id) ON DELETE CASCADE,
        ordem INTEGER NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `;

    // Remover constraint UNIQUE se existir (para permitir duplicatas temporárias)
    // Comentado temporariamente para evitar travamentos - pode ser removida manualmente no banco se necessário
    // try {
    //   const constraintExists = await sql`
    //     SELECT constraint_name 
    //     FROM information_schema.table_constraints 
    //     WHERE table_name = 'ordem_rotacao' 
    //     AND constraint_type = 'UNIQUE'
    //     AND constraint_name LIKE '%ordem%'
    //   ` as { constraint_name: string }[];
    //   
    //   if (constraintExists.length > 0) {
    //     const constraintName = constraintExists[0].constraint_name;
    //     await sql.unsafe(`ALTER TABLE ordem_rotacao DROP CONSTRAINT "${constraintName}"`);
    //     console.log(`Constraint ${constraintName} removida`);
    //   }
    // } catch (error: any) {
    //   console.log('Constraint UNIQUE não existe ou não pôde ser removida (não crítico)');
    // }

    // Criar tabela de férias (dias específicos onde pessoa não paga)
    await sql`
      CREATE TABLE IF NOT EXISTS ferias (
        id SERIAL PRIMARY KEY,
        pessoa_id INTEGER NOT NULL REFERENCES pessoas(id) ON DELETE CASCADE,
        data DATE NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(pessoa_id, data)
      )
    `;

    // Criar índice para melhor performance
    await sql`
      CREATE INDEX IF NOT EXISTS idx_ferias_pessoa 
      ON ferias(pessoa_id)
    `;

    await sql`
      CREATE INDEX IF NOT EXISTS idx_ferias_data 
      ON ferias(data)
    `;

    // Criar tabela de home office recorrente (dia da semana)
    await sql`
      CREATE TABLE IF NOT EXISTS home_office_recorrente (
        id SERIAL PRIMARY KEY,
        pessoa_id INTEGER NOT NULL REFERENCES pessoas(id) ON DELETE CASCADE,
        dia_semana INTEGER NOT NULL CHECK (dia_semana >= 0 AND dia_semana <= 6),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(pessoa_id, dia_semana)
      )
    `;

    // Criar índice para melhor performance
    await sql`
      CREATE INDEX IF NOT EXISTS idx_home_office_recorrente_pessoa 
      ON home_office_recorrente(pessoa_id)
    `;

    console.log('Banco de dados inicializado com sucesso');
  } catch (error) {
    console.error('Erro ao inicializar banco de dados:', error);
    throw error;
  }
}
