import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { Pessoa } from '@/lib/types';
import { format, getMonth, getDate } from 'date-fns';

export const dynamic = 'force-dynamic';

/**
 * Buscar todos os aniversariantes do mês atual
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const mes = searchParams.get('mes'); // formato: YYYY-MM (opcional, usa mês atual se não fornecido)
    
    const hoje = mes ? new Date(mes + '-01') : new Date();
    const mesAtual = getMonth(hoje) + 1;
    
    // Buscar todas as pessoas ativas
    const pessoas = await sql`
      SELECT * FROM pessoas 
      WHERE ativo = true AND data_nascimento IS NOT NULL
      ORDER BY nome ASC
    ` as Pessoa[];
    
    // Filtrar aniversariantes do mês
    const aniversariantes = pessoas.filter(pessoa => {
      if (!pessoa.data_nascimento) return false;
      const dataNasc = new Date(pessoa.data_nascimento);
      const mesNascimento = getMonth(dataNasc) + 1;
      return mesNascimento === mesAtual;
    });
    
    // Ordenar por dia do mês
    aniversariantes.sort((a, b) => {
      if (!a.data_nascimento || !b.data_nascimento) return 0;
      const diaA = getDate(new Date(a.data_nascimento));
      const diaB = getDate(new Date(b.data_nascimento));
      return diaA - diaB;
    });

    return NextResponse.json({
      mes: mesAtual,
      mes_formatado: format(hoje, 'MMMM yyyy'),
      aniversariantes: aniversariantes.map(p => ({
        id: p.id,
        nome: p.nome,
        setor: p.setor,
        data_nascimento: p.data_nascimento,
        dia: p.data_nascimento ? getDate(new Date(p.data_nascimento)) : null,
      })),
    });
  } catch (error: any) {
    console.error('Erro ao buscar aniversariantes:', error);
    return NextResponse.json(
      { 
        mes: getMonth(new Date()) + 1,
        mes_formatado: format(new Date(), 'MMMM yyyy'),
        aniversariantes: [],
        error: error.message,
      },
      { status: 500 }
    );
  }
}
