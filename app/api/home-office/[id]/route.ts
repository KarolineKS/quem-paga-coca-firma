import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';

export const dynamic = 'force-dynamic';

// DELETE - Remover dia de home office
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
      DELETE FROM dias_home_office 
      WHERE id = ${id}
    `;

    return NextResponse.json({ message: 'Dia de home office removido com sucesso' });
  } catch (error) {
    console.error('Erro ao remover dia de home office:', error);
    return NextResponse.json(
      { error: 'Erro ao remover dia de home office' },
      { status: 500 }
    );
  }
}
