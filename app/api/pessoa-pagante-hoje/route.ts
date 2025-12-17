import { NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { Pessoa, OrdemRotacao, HomeOfficeRecorrente } from '@/lib/types';
import { format, getDay, isWeekend, addDays, startOfMonth } from 'date-fns';
import { calcularPessoaPagante } from '@/lib/calcular-pagante';

export const dynamic = 'force-dynamic';

/**
 * Retorna quem paga hoje
 */
export async function GET() {
  try {
    const hoje = new Date();
    
    if (isWeekend(hoje)) {
      return NextResponse.json({ 
        tem_rotacao: false, 
        mensagem: 'Fim de semana - ninguém paga' 
      });
    }

    // Buscar rotação com tratamento de erro
    let rotacao: OrdemRotacao[] = [];
    try {
      rotacao = await sql`
        SELECT * FROM ordem_rotacao 
        ORDER BY ordem ASC
      ` as OrdemRotacao[];
    } catch (dbError: any) {
      console.error('[pessoa-pagante-hoje] Erro ao buscar rotação:', dbError);
      return NextResponse.json({ 
        tem_rotacao: false, 
        mensagem: `Erro ao conectar com banco de dados: ${dbError.message || 'Erro desconhecido'}` 
      }, { status: 500 });
    }

    if (rotacao.length === 0) {
      return NextResponse.json({ 
        tem_rotacao: false, 
        mensagem: 'Nenhuma rotação definida. Faça o sorteio na aba Rotação.' 
      });
    }

    // Calcular qual dia útil do mês é hoje
    const inicioMes = startOfMonth(hoje);
    const diasUteis = [];
    for (let d = new Date(inicioMes); d <= hoje; d = addDays(d, 1)) {
      if (!isWeekend(d)) {
        diasUteis.push(new Date(d));
      }
    }
    const indiceDiaUtil = diasUteis.length - 1; // -1 porque array começa em 0

    // Remover duplicatas da rotação
    const rotacaoUnica = rotacao.reduce((acc, item) => {
      if (!acc.find(r => r.ordem === item.ordem)) {
        acc.push(item);
      }
      return acc;
    }, [] as OrdemRotacao[]);
    rotacaoUnica.sort((a, b) => a.ordem - b.ordem);

    if (rotacaoUnica.length === 0) {
      return NextResponse.json({ 
        tem_rotacao: false, 
        mensagem: 'Nenhuma rotação válida encontrada. Faça o sorteio na aba Rotação.' 
      });
    }

    // Buscar todas as pessoas ativas
    const pessoasMap = new Map<number, Pessoa>();
    for (const item of rotacaoUnica) {
      try {
        const pessoas = await sql`
          SELECT * FROM pessoas WHERE id = ${item.pessoa_id} AND ativo = true
        ` as Pessoa[];
        const pessoa = pessoas[0];
        if (pessoa) {
          pessoasMap.set(pessoa.id, pessoa);
        }
      } catch (error: any) {
        console.error(`[pessoa-pagante-hoje] Erro ao buscar pessoa ${item.pessoa_id}:`, error);
      }
    }

    if (pessoasMap.size === 0) {
      return NextResponse.json({ 
        tem_rotacao: false, 
        mensagem: 'Nenhuma pessoa ativa encontrada na rotação.' 
      });
    }

    // Buscar verificações (home office, férias, etc)
    let homeOfficeRecorrente: HomeOfficeRecorrente[] = [];
    try {
      homeOfficeRecorrente = await sql`
        SELECT * FROM home_office_recorrente
      ` as HomeOfficeRecorrente[];
    } catch (error: any) {
      console.error('[pessoa-pagante-hoje] Erro ao buscar HO recorrente:', error);
    }

    let diasHomeOffice: { pessoa_id: number; data: string }[] = [];
    try {
      diasHomeOffice = await sql`
        SELECT pessoa_id, data FROM dias_home_office
      ` as { pessoa_id: number; data: string }[];
    } catch (error: any) {
      console.error('[pessoa-pagante-hoje] Erro ao buscar dias HO:', error);
    }

    let ferias: { pessoa_id: number; data: string }[] = [];
    try {
      ferias = await sql`
        SELECT pessoa_id, data FROM ferias
      ` as { pessoa_id: number; data: string }[];
    } catch (error: any) {
      console.error('[pessoa-pagante-hoje] Erro ao buscar férias:', error);
    }

    // Criar mapas de verificação
    const hoRecorrentePorPessoa = new Map<number, Set<number>>();
    homeOfficeRecorrente.forEach((item) => {
      if (!hoRecorrentePorPessoa.has(item.pessoa_id)) {
        hoRecorrentePorPessoa.set(item.pessoa_id, new Set());
      }
      hoRecorrentePorPessoa.get(item.pessoa_id)!.add(item.dia_semana);
    });

    const hoPorPessoa = new Map<number, Set<string>>();
    diasHomeOffice.forEach((dia) => {
      if (!hoPorPessoa.has(dia.pessoa_id)) {
        hoPorPessoa.set(dia.pessoa_id, new Set());
      }
      hoPorPessoa.get(dia.pessoa_id)!.add(dia.data);
    });

    const feriasPorPessoa = new Map<number, Set<string>>();
    ferias.forEach((feria) => {
      if (!feriasPorPessoa.has(feria.pessoa_id)) {
        feriasPorPessoa.set(feria.pessoa_id, new Set());
      }
      feriasPorPessoa.get(feria.pessoa_id)!.add(feria.data);
    });

    const verificacoes = {
      hoRecorrentePorPessoa,
      hoPorPessoa,
      feriasPorPessoa,
    };

    // Calcular quem deve pagar (com lógica de passar para próxima se impedida)
    const pessoaPagante = calcularPessoaPagante(
      hoje,
      rotacaoUnica,
      pessoasMap,
      verificacoes,
      indiceDiaUtil
    );

    if (!pessoaPagante) {
      return NextResponse.json({ 
        tem_rotacao: false, 
        mensagem: 'Não foi possível determinar quem deve pagar hoje.' 
      });
    }

    // Mapear dias da semana para português
    const diasSemanaPt = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];
    const diaSemanaNome = diasSemanaPt[getDay(hoje)];
    const dataFormatada = format(hoje, 'yyyy-MM-dd');
    
    return NextResponse.json({
      tem_rotacao: true,
      data: dataFormatada,
      data_formatada: format(hoje, 'dd/MM/yyyy'),
      dia_semana: diaSemanaNome,
      pessoa: {
        id: pessoaPagante.pessoa.id,
        nome: pessoaPagante.pessoa.nome,
        setor: pessoaPagante.pessoa.setor,
      },
      em_home_office: !pessoaPagante.podePagar,
      motivo_home_office: pessoaPagante.motivo || '',
      pode_pagar: pessoaPagante.podePagar,
      data_pagamento_real: pessoaPagante.dataPagamentoReal || null,
    });
  } catch (error: any) {
    console.error('[pessoa-pagante-hoje] Erro:', error);
    console.error('[pessoa-pagante-hoje] Stack:', error.stack);
    return NextResponse.json({ 
      tem_rotacao: false, 
      mensagem: `Erro: ${error.message || 'Erro desconhecido'}`,
      erro_detalhes: process.env.NODE_ENV === 'development' ? error.stack : undefined
    }, { status: 500 });
  }
}
