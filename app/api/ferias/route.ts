import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { Ferias } from '@/lib/types';

export const dynamic = 'force-dynamic';

// GET - Buscar todas as férias
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const pessoaId = searchParams.get('pessoa_id');
    
    let ferias;
    if (pessoaId) {
      ferias = await sql`
        SELECT * FROM ferias 
        WHERE pessoa_id = ${parseInt(pessoaId)}
        ORDER BY data ASC
      ` as Ferias[];
    } else {
      ferias = await sql`
        SELECT * FROM ferias 
        ORDER BY data ASC
      ` as Ferias[];
    }

    return NextResponse.json({ ferias });
  } catch (error) {
    console.error('Erro ao buscar férias:', error);
    return NextResponse.json(
      { error: 'Erro ao buscar férias' },
      { status: 500 }
    );
  }
}

// POST - Adicionar férias
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { pessoa_id, data } = body;

    if (!pessoa_id || !data) {
      return NextResponse.json(
        { error: 'pessoa_id e data são obrigatórios' },
        { status: 400 }
      );
    }

    await sql`
      INSERT INTO ferias (pessoa_id, data)
      VALUES (${pessoa_id}, ${data})
      ON CONFLICT (pessoa_id, data) DO NOTHING
    `;

    return NextResponse.json({ message: 'Férias adicionada com sucesso' });
  } catch (error) {
    console.error('Erro ao adicionar férias:', error);
    return NextResponse.json(
      { error: 'Erro ao adicionar férias' },
      { status: 500 }
    );
  }
}

// DELETE - Remover férias
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json(
        { error: 'id é obrigatório' },
        { status: 400 }
      );
    }

    await sql`DELETE FROM ferias WHERE id = ${parseInt(id)}`;

    return NextResponse.json({ message: 'Férias removida com sucesso' });
  } catch (error) {
    console.error('Erro ao remover férias:', error);
    return NextResponse.json(
      { error: 'Erro ao remover férias' },
      { status: 500 }
    );
  }
}
