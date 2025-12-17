import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { OrdemRotacao, Pessoa } from '@/lib/types';

export const dynamic = 'force-dynamic';

// GET - Buscar ordem de rotação atual
export async function GET(request: NextRequest) {
  try {
    // Primeiro verificar quantos registros existem
    const count = await sql`
      SELECT COUNT(*) as total FROM ordem_rotacao
    ` as { total: number }[];
    console.log('[rotacao/GET] Total de registros na tabela ordem_rotacao:', Number(count[0]?.total || 0));
    
    // Buscar todas as rotações
    const rotacao = await sql`
      SELECT * FROM ordem_rotacao 
      ORDER BY ordem ASC, id ASC
    ` as OrdemRotacao[];

    console.log('[rotacao/GET] Rotação encontrada no banco:', rotacao.length, 'itens');
    if (rotacao.length > 0) {
      console.log('[rotacao/GET] Primeiros itens:', rotacao.slice(0, 3).map(r => ({ id: r.id, pessoa_id: r.pessoa_id, ordem: r.ordem })));
    }

    // Remover duplicatas manualmente (manter apenas a primeira ocorrência de cada ordem)
    const rotacaoUnica = rotacao.reduce((acc, item) => {
      if (!acc.find(r => r.ordem === item.ordem)) {
        acc.push(item);
      }
      return acc;
    }, [] as OrdemRotacao[]);

    // Ordenar por ordem
    rotacaoUnica.sort((a, b) => a.ordem - b.ordem);

    console.log('[rotacao/GET] Rotação única após remoção de duplicatas:', rotacaoUnica.length, 'itens');

    // Buscar dados das pessoas
    const rotacaoComPessoas = await Promise.all(
      rotacaoUnica.map(async (item) => {
        const pessoas = await sql`
          SELECT * FROM pessoas WHERE id = ${item.pessoa_id}
        ` as Pessoa[];
        const [pessoa] = pessoas;
        if (!pessoa) {
          console.warn(`[rotacao/GET] Pessoa com id ${item.pessoa_id} não encontrada`);
          return null;
        }
        return {
          ...item,
          pessoa,
        };
      })
    );

    // Filtrar itens nulos (pessoas não encontradas)
    const rotacaoFiltrada = rotacaoComPessoas.filter(item => item !== null);

    console.log('[rotacao/GET] Retornando', rotacaoFiltrada.length, 'itens com pessoas (de', rotacaoComPessoas.length, 'total)');

    return NextResponse.json({
      ordem: rotacaoFiltrada,
    });
  } catch (error: any) {
    console.error('[rotacao/GET] Erro ao buscar rotação:', error);
    console.error('[rotacao/GET] Stack:', error.stack);
    return NextResponse.json(
      { error: 'Erro ao buscar rotação', detalhes: error.message },
      { status: 500 }
    );
  }
}
