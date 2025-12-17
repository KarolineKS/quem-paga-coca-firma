import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';

export const dynamic = 'force-dynamic';

// DELETE - Remover home office recorrente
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
      DELETE FROM home_office_recorrente 
      WHERE id = ${id}
    `;

    return NextResponse.json({ message: 'Home office recorrente removido com sucesso' });
  } catch (error) {
    console.error('Erro ao remover home office recorrente:', error);
    return NextResponse.json(
      { error: 'Erro ao remover home office recorrente' },
      { status: 500 }
    );
  }
}
