import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { Pessoa } from '@/lib/types';

export const dynamic = 'force-dynamic';

// GET - Listar todas as pessoas
export async function GET() {
  try {
    const pessoas = await sql`
      SELECT * FROM pessoas 
      WHERE ativo = true 
      ORDER BY nome ASC
    ` as Pessoa[];
    return NextResponse.json(pessoas);
  } catch (error) {
    console.error('Erro ao buscar pessoas:', error);
    return NextResponse.json(
      { error: 'Erro ao buscar pessoas' },
      { status: 500 }
    );
  }
}

// POST - Criar nova pessoa
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { nome, setor, data_nascimento } = body;

    if (!nome || nome.trim() === '') {
      return NextResponse.json(
        { error: 'Nome é obrigatório' },
        { status: 400 }
      );
    }

    const pessoas = await sql`
      INSERT INTO pessoas (nome, setor, data_nascimento)
      VALUES (${nome.trim()}, ${setor?.trim() || null}, ${data_nascimento || null})
      RETURNING *
    ` as Pessoa[];
    const [novaPessoa] = pessoas;

    return NextResponse.json(novaPessoa, { status: 201 });
  } catch (error: any) {
    console.error('Erro ao criar pessoa:', error);
    return NextResponse.json(
      { error: 'Erro ao criar pessoa' },
      { status: 500 }
    );
  }
}
