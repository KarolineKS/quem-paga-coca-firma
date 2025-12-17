import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { Pessoa } from '@/lib/types';
import { format, getMonth, getDate } from 'date-fns';

export const dynamic = 'force-dynamic';

// GET - Buscar aniversariante do dia
export async function GET() {
  try {
    const hoje = new Date();
    const dia = getDate(hoje);
    const mes = getMonth(hoje) + 1; // getMonth retorna 0-11, precisamos 1-12

    // Buscar pessoas que fazem aniversário hoje
    // Verificar se a coluna data_nascimento existe antes de fazer a query
    let aniversariantes: Pessoa[] = [];
    try {
      aniversariantes = await sql`
        SELECT * FROM pessoas 
        WHERE ativo = true 
          AND data_nascimento IS NOT NULL
          AND EXTRACT(DAY FROM data_nascimento) = ${dia}
          AND EXTRACT(MONTH FROM data_nascimento) = ${mes}
        ORDER BY nome ASC
      ` as Pessoa[];
    } catch (error: any) {
      // Se a coluna não existir, retornar array vazio
      if (error.message?.includes('does not exist') || error.code === '42703' || error.message?.includes('column') && error.message?.includes('does not exist')) {
        console.warn('Coluna data_nascimento não existe ainda. Retornando array vazio.');
        return NextResponse.json({
          tem_aniversariante: false,
          aniversariantes: [],
          data: format(hoje, 'dd/MM/yyyy'),
        });
      }
      throw error;
    }

    return NextResponse.json({
      tem_aniversariante: aniversariantes.length > 0,
      aniversariantes: aniversariantes.map(p => ({
        id: p.id,
        nome: p.nome,
        setor: p.setor,
        data_nascimento: p.data_nascimento,
      })),
      data: format(hoje, 'dd/MM/yyyy'),
    });
  } catch (error) {
    console.error('Erro ao buscar aniversariante:', error);
    return NextResponse.json(
      { error: 'Erro ao buscar aniversariante' },
      { status: 500 }
    );
  }
}
