import { NextResponse } from 'next/server';
import { sql } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    // Testar conexão básica
    const result = await sql`SELECT 1 as test` as { test: number }[];
    
    // Testar se as tabelas existem
    const pessoas = await sql`
      SELECT COUNT(*) as count FROM pessoas WHERE ativo = true
    ` as { count: string | number }[];
    
    const rotacao = await sql`
      SELECT COUNT(*) as count FROM ordem_rotacao
    ` as { count: string | number }[];
    
    const rotacaoMes = await sql`
      SELECT DISTINCT mes_ano FROM ordem_rotacao ORDER BY mes_ano DESC LIMIT 5
    ` as { mes_ano: string }[];
    
    return NextResponse.json({
      conexao: 'OK',
      pessoas_ativas: pessoas[0]?.count || 0,
      total_rotacoes: rotacao[0]?.count || 0,
      meses_com_rotacao: rotacaoMes.map(r => r.mes_ano),
      mensagem: 'Conexão com banco de dados funcionando',
    });
  } catch (error: any) {
    console.error('Erro ao testar banco:', error);
    return NextResponse.json(
      {
        conexao: 'ERRO',
        erro: error.message || 'Erro desconhecido',
        codigo: error.code,
        detalhes: error.toString(),
      },
      { status: 500 }
    );
  }
}
