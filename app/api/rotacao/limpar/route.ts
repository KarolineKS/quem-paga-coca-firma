import { NextResponse } from 'next/server';
import { sql } from '@/lib/db';

export const dynamic = 'force-dynamic';

// POST - Limpar duplicatas da rotação
export async function POST() {
  try {
    // Remover duplicatas mantendo apenas o primeiro registro de cada ordem
    await sql`
      DELETE FROM ordem_rotacao 
      WHERE id NOT IN (
        SELECT MIN(id) 
        FROM ordem_rotacao 
        GROUP BY ordem
      )
    `;

    return NextResponse.json({ 
      message: 'Duplicatas removidas com sucesso',
      count: 'Verifique a rotação'
    });
  } catch (error: any) {
    console.error('Erro ao limpar duplicatas:', error);
    return NextResponse.json(
      { error: 'Erro ao limpar duplicatas', detalhes: error.message },
      { status: 500 }
    );
  }
}
