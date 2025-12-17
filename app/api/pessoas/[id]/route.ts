import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { Pessoa } from '@/lib/types';

export const dynamic = 'force-dynamic';

// DELETE - Desativar pessoa
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const id = parseInt(params.id);

    if (isNaN(id)) {
      return NextResponse.json(
        { error: 'ID inválido' },
        { status: 400 }
      );
    }

    await sql`
      UPDATE pessoas 
      SET ativo = false 
      WHERE id = ${id}
    `;

    return NextResponse.json({ message: 'Pessoa desativada com sucesso' });
  } catch (error) {
    console.error('Erro ao desativar pessoa:', error);
    return NextResponse.json(
      { error: 'Erro ao desativar pessoa' },
      { status: 500 }
    );
  }
}
