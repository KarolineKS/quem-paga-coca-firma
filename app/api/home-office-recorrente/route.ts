import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { HomeOfficeRecorrente } from '@/lib/types';

export const dynamic = 'force-dynamic';

// GET - Listar home office recorrente
export async function GET() {
  try {
    const homeOfficeRecorrente = await sql`
      SELECT * FROM home_office_recorrente 
      ORDER BY pessoa_id, dia_semana
    ` as HomeOfficeRecorrente[];

    // Buscar dados das pessoas
    const resultado = await Promise.all(
      homeOfficeRecorrente.map(async (item) => {
        const pessoas = await sql`
          SELECT id, nome FROM pessoas WHERE id = ${item.pessoa_id}
        ` as { id: number; nome: string }[];
        const [pessoa] = pessoas;
        return {
          ...item,
          pessoa: pessoa || null,
        };
      })
    );

    return NextResponse.json(resultado);
  } catch (error) {
    console.error('Erro ao buscar home office recorrente:', error);
    return NextResponse.json(
      { error: 'Erro ao buscar home office recorrente' },
      { status: 500 }
    );
  }
}

// POST - Adicionar home office recorrente
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { pessoa_id, dia_semana } = body;

    if (!pessoa_id || dia_semana === undefined) {
      return NextResponse.json(
        { error: 'pessoa_id e dia_semana são obrigatórios' },
        { status: 400 }
      );
    }

    // Validar dia da semana (0-6)
    if (dia_semana < 0 || dia_semana > 6) {
      return NextResponse.json(
        { error: 'dia_semana deve ser entre 0 (domingo) e 6 (sábado)' },
        { status: 400 }
      );
    }

    // Não permitir sábado (6) e domingo (0)
    if (dia_semana === 0 || dia_semana === 6) {
      return NextResponse.json(
        { error: 'Não é possível cadastrar home office em sábados ou domingos' },
        { status: 400 }
      );
    }

    const registros = await sql`
      INSERT INTO home_office_recorrente (pessoa_id, dia_semana)
      VALUES (${pessoa_id}, ${dia_semana})
      ON CONFLICT (pessoa_id, dia_semana) DO NOTHING
      RETURNING *
    ` as HomeOfficeRecorrente[];
    const [novoRegistro] = registros;

    if (!novoRegistro) {
      return NextResponse.json(
        { error: 'Este dia de home office recorrente já está cadastrado' },
        { status: 409 }
      );
    }

    return NextResponse.json(novoRegistro, { status: 201 });
  } catch (error: any) {
    console.error('Erro ao criar home office recorrente:', error);
    return NextResponse.json(
      { error: 'Erro ao criar home office recorrente' },
      { status: 500 }
    );
  }
}
