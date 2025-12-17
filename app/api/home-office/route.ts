import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { DiaHomeOffice } from '@/lib/types';
import { isWeekend, parse } from 'date-fns';

export const dynamic = 'force-dynamic';

// GET - Listar dias de home office
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const pessoaId = searchParams.get('pessoa_id');
    const dataInicio = searchParams.get('data_inicio');
    const dataFim = searchParams.get('data_fim');

    let dias: DiaHomeOffice[];
    
    if (pessoaId) {
      dias = await sql`
        SELECT * FROM dias_home_office 
        WHERE pessoa_id = ${parseInt(pessoaId)}
        ORDER BY data DESC
      ` as DiaHomeOffice[];
    } else if (dataInicio && dataFim) {
      dias = await sql`
        SELECT * FROM dias_home_office 
        WHERE data >= ${dataInicio} AND data <= ${dataFim}
        ORDER BY data DESC
      ` as DiaHomeOffice[];
    } else {
      dias = await sql`
        SELECT * FROM dias_home_office 
        ORDER BY data DESC
      ` as DiaHomeOffice[];
    }
    return NextResponse.json(dias);
  } catch (error) {
    console.error('Erro ao buscar dias de home office:', error);
    return NextResponse.json(
      { error: 'Erro ao buscar dias de home office' },
      { status: 500 }
    );
  }
}

// POST - Adicionar dia de home office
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

    // Validar se não é sábado ou domingo
    const dataDia = parse(data, 'yyyy-MM-dd', new Date());
    if (isWeekend(dataDia)) {
      return NextResponse.json(
        { error: 'Não é possível cadastrar home office em sábados ou domingos' },
        { status: 400 }
      );
    }

    const registros = await sql`
      INSERT INTO dias_home_office (pessoa_id, data)
      VALUES (${pessoa_id}, ${data})
      ON CONFLICT (pessoa_id, data) DO NOTHING
      RETURNING *
    ` as DiaHomeOffice[];
    const [novoDia] = registros;

    if (!novoDia) {
      return NextResponse.json(
        { error: 'Este dia de home office já está cadastrado' },
        { status: 409 }
      );
    }

    return NextResponse.json(novoDia, { status: 201 });
  } catch (error: any) {
    console.error('Erro ao criar dia de home office:', error);
    return NextResponse.json(
      { error: 'Erro ao criar dia de home office' },
      { status: 500 }
    );
  }
}
