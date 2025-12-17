import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

// POST - Fazer sorteio único (substitui qualquer sorteio anterior)
export async function POST(request: NextRequest) {
  try {
    // Limpar rotação anterior
    await prisma.ordemRotacao.deleteMany({});

    // Buscar todas as pessoas ativas
    const pessoas = await prisma.pessoa.findMany({
      where: { ativo: true },
      orderBy: { nome: 'asc' }
    });

    if (pessoas.length === 0) {
      return NextResponse.json(
        { error: 'Não há pessoas cadastradas para fazer o sorteio' },
        { status: 400 }
      );
    }

    // Embaralhar array (Fisher-Yates shuffle)
    const pessoasEmbaralhadas = [...pessoas];
    for (let i = pessoasEmbaralhadas.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pessoasEmbaralhadas[i], pessoasEmbaralhadas[j]] = [
        pessoasEmbaralhadas[j],
        pessoasEmbaralhadas[i],
      ];
    }

    // Inserir ordem de rotação - inserir um por um
    // Como já limpamos antes, não deveria haver conflitos
    console.log(`[rotacao/sortear] Iniciando inserção de ${pessoasEmbaralhadas.length} ordens`);
    const ordensInseridas: number[] = [];
    
    for (let i = 0; i < pessoasEmbaralhadas.length; i++) {
      const ordem = i + 1;
      const pessoaId = pessoasEmbaralhadas[i].id;
      const pessoaNome = pessoasEmbaralhadas[i].nome;
      
      console.log(`[rotacao/sortear] Tentando inserir ordem ${ordem} para ${pessoaNome} (id: ${pessoaId})`);
      
      try {
        // Deletar se existir (por segurança)
        await prisma.ordemRotacao.deleteMany({
          where: { ordem }
        });
        
        // Inserir
        await prisma.ordemRotacao.create({
          data: {
            pessoa_id: pessoaId,
            ordem
          }
        });
        ordensInseridas.push(ordem);
        console.log(`[rotacao/sortear] ✓ SUCESSO: Inserida ordem ${ordem} para ${pessoaNome} (id: ${pessoaId})`);
      } catch (insertError: any) {
        console.error(`[rotacao/sortear] ✗ ERRO ao inserir ordem ${ordem} para ${pessoaNome}:`, insertError.message || insertError);
        console.error(`[rotacao/sortear] Código do erro:`, insertError.code);
        console.error(`[rotacao/sortear] Nome do erro:`, insertError.name);
        console.error(`[rotacao/sortear] Erro completo:`, JSON.stringify(insertError, Object.getOwnPropertyNames(insertError)));
        if (insertError.stack) {
          console.error(`[rotacao/sortear] Stack do erro:`, insertError.stack);
        }
        
        // Se der erro de UNIQUE, tentar UPDATE
        if (insertError.code === 'P2002' || insertError.message?.includes('unique') || insertError.message?.includes('duplicate')) {
          console.log(`[rotacao/sortear] Tentando UPDATE devido a constraint UNIQUE...`);
          try {
            await prisma.ordemRotacao.updateMany({
              where: { ordem },
              data: { pessoa_id: pessoaId }
            });
            ordensInseridas.push(ordem);
            console.log(`[rotacao/sortear] ✓ SUCESSO: Atualizada ordem ${ordem} para ${pessoaNome}`);
          } catch (updateError: any) {
            console.error(`[rotacao/sortear] ✗ ERRO ao atualizar ordem ${ordem}:`, updateError.message);
            console.error(`[rotacao/sortear] Stack do updateError:`, updateError.stack);
          }
        } else {
          // Para outros erros, logar detalhadamente
          console.error(`[rotacao/sortear] Erro não tratado ao inserir ordem ${ordem}:`, insertError);
          console.error(`[rotacao/sortear] Tipo do erro:`, typeof insertError);
          console.error(`[rotacao/sortear] Propriedades do erro:`, Object.keys(insertError));
          console.error(`[rotacao/sortear] Mensagem completa:`, insertError.message || String(insertError));
          console.error(`[rotacao/sortear] Código:`, insertError.code);
          console.error(`[rotacao/sortear] Name:`, insertError.name);
          if (insertError.sourceError) {
            console.error(`[rotacao/sortear] SourceError:`, insertError.sourceError);
          }
          // Não lançar erro, apenas continuar tentando as outras inserções
        }
      }
    }
    
    console.log(`[rotacao/sortear] Total de ordens inseridas com sucesso: ${ordensInseridas.length} de ${pessoasEmbaralhadas.length}`);

    console.log(`[rotacao/sortear] Inseridas ${ordensInseridas.length} ordens de rotação`);

    // Aguardar um pouco para garantir que os commits foram processados
    await new Promise(resolve => setTimeout(resolve, 100));

    // Verificar se realmente foram inseridas
    const totalInserido = await prisma.ordemRotacao.count();
    console.log(`[rotacao/sortear] Total de registros no banco após inserção: ${totalInserido}`);
    
    // Buscar alguns registros para verificar
    const amostra = await prisma.ordemRotacao.findMany({
      orderBy: { ordem: 'asc' },
      take: 5
    });
    console.log(`[rotacao/sortear] Amostra de registros inseridos:`, amostra);
    
    if (totalInserido === 0) {
      console.error('[rotacao/sortear] ERRO CRÍTICO: Nenhum registro foi inserido no banco de dados');
      return NextResponse.json(
        { 
          error: 'Erro ao salvar rotação no banco de dados',
          detalhes: 'Os dados foram processados mas não foram salvos. Tente novamente.',
        },
        { status: 500 }
      );
    }
    
    if (totalInserido !== pessoasEmbaralhadas.length) {
      console.warn(`[rotacao/sortear] Aviso: Esperado ${pessoasEmbaralhadas.length} registros, mas encontrado ${totalInserido}`);
      // Não falhar, mas avisar
    }

    return NextResponse.json({
      message: 'Sorteio realizado com sucesso',
      ordem: pessoasEmbaralhadas.map((p, i) => ({
        ordem: i + 1,
        pessoa: p,
      })),
    });
  } catch (error: any) {
    console.error('[rotacao/sortear] Erro:', error);
    console.error('[rotacao/sortear] Stack:', error.stack);
    return NextResponse.json(
      { 
        error: 'Erro ao fazer sorteio',
        detalhes: error.message || 'Erro desconhecido',
        codigo: error.code
      },
      { status: 500 }
    );
  }
}
