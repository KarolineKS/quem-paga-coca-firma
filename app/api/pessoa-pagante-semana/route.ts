import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { Pessoa, OrdemRotacao, HomeOfficeRecorrente } from '@/lib/types';
import { format, getDay, startOfWeek, endOfWeek, eachDayOfInterval, isWeekend, startOfMonth, addDays } from 'date-fns';
import { calcularPessoaPagante } from '@/lib/calcular-pagante';

export const dynamic = 'force-dynamic';

/**
 * Retorna quem paga cada dia útil da semana (Seg-Sex)
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const dataInicio = searchParams.get('data_inicio');
    
    const hoje = dataInicio ? new Date(dataInicio + 'T00:00:00') : new Date();
    const inicioSemana = startOfWeek(hoje, { weekStartsOn: 1 });
    const fimSemana = endOfWeek(hoje, { weekStartsOn: 1 });

    // Buscar rotação com tratamento de erro
    let rotacao: OrdemRotacao[] = [];
    try {
      rotacao = await sql`
        SELECT * FROM ordem_rotacao 
        ORDER BY ordem ASC
      ` as OrdemRotacao[];
    } catch (dbError: any) {
      console.error('[pessoa-pagante-semana] Erro ao buscar rotação:', dbError);
      return NextResponse.json({
        tem_rotacao: false,
        mensagem: `Erro ao conectar com banco de dados: ${dbError.message || 'Erro desconhecido'}`,
        semana: {
          inicio: format(inicioSemana, 'yyyy-MM-dd'),
          fim: format(fimSemana, 'yyyy-MM-dd'),
          inicio_formatado: format(inicioSemana, 'dd/MM'),
          fim_formatado: format(fimSemana, 'dd/MM/yyyy'),
        },
        dias: [],
      }, { status: 500 });
    }

    // Remover duplicatas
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
        mensagem: 'Nenhuma rotação definida. Faça o sorteio na aba Rotação.',
        semana: {
          inicio: format(inicioSemana, 'yyyy-MM-dd'),
          fim: format(fimSemana, 'yyyy-MM-dd'),
          inicio_formatado: format(inicioSemana, 'dd/MM'),
          fim_formatado: format(fimSemana, 'dd/MM/yyyy'),
        },
        dias: [],
      });
    }

    // Buscar pessoas com tratamento de erro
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
        console.error(`[pessoa-pagante-semana] Erro ao buscar pessoa ${item.pessoa_id}:`, error);
        // Continuar mesmo se uma pessoa falhar
      }
    }

    if (pessoasMap.size === 0) {
      return NextResponse.json({
        tem_rotacao: false,
        mensagem: 'Nenhuma pessoa ativa encontrada na rotação.',
        semana: {
          inicio: format(inicioSemana, 'yyyy-MM-dd'),
          fim: format(fimSemana, 'yyyy-MM-dd'),
          inicio_formatado: format(inicioSemana, 'dd/MM'),
          fim_formatado: format(fimSemana, 'dd/MM/yyyy'),
        },
        dias: [],
      });
    }

    // Buscar home office recorrente com tratamento de erro
    let homeOfficeRecorrente: HomeOfficeRecorrente[] = [];
    try {
      homeOfficeRecorrente = await sql`
        SELECT * FROM home_office_recorrente
      ` as HomeOfficeRecorrente[];
    } catch (error: any) {
      console.error('[pessoa-pagante-semana] Erro ao buscar HO recorrente:', error);
    }
    
    let diasHomeOffice: { pessoa_id: number; data: string }[] = [];
    try {
      diasHomeOffice = await sql`
        SELECT pessoa_id, data FROM dias_home_office 
        WHERE data >= ${format(inicioSemana, 'yyyy-MM-dd')} AND data <= ${format(fimSemana, 'yyyy-MM-dd')}
      ` as { pessoa_id: number; data: string }[];
    } catch (error: any) {
      console.error('[pessoa-pagante-semana] Erro ao buscar dias HO:', error);
    }

    let ferias: { pessoa_id: number; data: string }[] = [];
    try {
      ferias = await sql`
        SELECT pessoa_id, data FROM ferias 
        WHERE data >= ${format(inicioSemana, 'yyyy-MM-dd')} AND data <= ${format(fimSemana, 'yyyy-MM-dd')}
      ` as { pessoa_id: number; data: string }[];
    } catch (error: any) {
      console.error('[pessoa-pagante-semana] Erro ao buscar férias:', error);
    }

    // Criar mapas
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

    // Calcular dias úteis do mês atual
    const inicioMes = startOfMonth(hoje);
    const todosDiasMes = eachDayOfInterval({ 
      start: inicioMes, 
      end: new Date(inicioMes.getFullYear(), inicioMes.getMonth() + 1, 0) 
    });
    const diasUteisMes = todosDiasMes.filter(dia => !isWeekend(dia));
    
    // Apenas dias úteis da semana (Seg-Sex)
    const diasSemana = eachDayOfInterval({ start: inicioSemana, end: fimSemana });
    const diasUteisSemana = diasSemana.filter(dia => !isWeekend(dia));
    
    // Mapear dias da semana para português
    const diasSemanaPt = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
    
    const diasComPessoa = diasUteisSemana.map((dia) => {
      const dataFormatada = format(dia, 'yyyy-MM-dd');
      const diaDaSemana = getDay(dia);
      
      // Qual é o índice do dia útil no mês?
      const indiceDiaUtil = diasUteisMes.findIndex(diaUtil => format(diaUtil, 'yyyy-MM-dd') === dataFormatada);
      
      if (indiceDiaUtil === -1) {
        return {
          data: dataFormatada,
          data_formatada: format(dia, 'dd/MM'),
          dia_semana: diaDaSemana,
          dia_semana_nome: diasSemanaPt[diaDaSemana] || 'desconhecido',
          pessoa: null,
          ordem_rotacao: null,
          em_home_office: false,
          motivo_home_office: '',
          pode_pagar: false,
          data_pagamento_real: null,
        };
      }
      
      // Calcular quem deve pagar neste dia (com lógica de passar para próxima se impedida)
      const verificacoes = {
        hoRecorrentePorPessoa,
        hoPorPessoa,
        feriasPorPessoa,
      };

      const pessoaPagante = calcularPessoaPagante(
        dia,
        rotacaoUnica,
        pessoasMap,
        verificacoes,
        indiceDiaUtil
      );

      if (!pessoaPagante) {
        return {
          data: dataFormatada,
          data_formatada: format(dia, 'dd/MM'),
          dia_semana: diaDaSemana,
          dia_semana_nome: diasSemanaPt[diaDaSemana] || 'desconhecido',
          pessoa: null,
          ordem_rotacao: null,
          em_home_office: false,
          motivo_home_office: '',
          pode_pagar: false,
          data_pagamento_real: null,
        };
      }

      return {
        data: dataFormatada,
        data_formatada: format(dia, 'dd/MM'),
        dia_semana: diaDaSemana,
        dia_semana_nome: diasSemanaPt[diaDaSemana] || 'desconhecido',
        pessoa: {
          id: pessoaPagante.pessoa.id,
          nome: pessoaPagante.pessoa.nome,
          setor: pessoaPagante.pessoa.setor,
        },
        ordem_rotacao: pessoaPagante.ordem,
        em_home_office: !pessoaPagante.podePagar,
        motivo_home_office: pessoaPagante.motivo || '',
        pode_pagar: pessoaPagante.podePagar,
        data_pagamento_real: pessoaPagante.dataPagamentoReal || null,
      };
    });

    return NextResponse.json({
      tem_rotacao: true,
      semana: {
        inicio: format(inicioSemana, 'yyyy-MM-dd'),
        fim: format(fimSemana, 'yyyy-MM-dd'),
        inicio_formatado: format(inicioSemana, 'dd/MM'),
        fim_formatado: format(fimSemana, 'dd/MM/yyyy'),
      },
      dias: diasComPessoa,
    });
  } catch (error: any) {
    console.error('[pessoa-pagante-semana] Erro:', error);
    console.error('[pessoa-pagante-semana] Stack:', error.stack);
    return NextResponse.json(
      { 
        tem_rotacao: false,
        mensagem: `Erro: ${error.message || 'Erro desconhecido'}`,
        erro_detalhes: process.env.NODE_ENV === 'development' ? error.stack : undefined,
        semana: {
          inicio: format(startOfWeek(new Date(), { weekStartsOn: 1 }), 'yyyy-MM-dd'),
          fim: format(endOfWeek(new Date(), { weekStartsOn: 1 }), 'yyyy-MM-dd'),
          inicio_formatado: format(startOfWeek(new Date(), { weekStartsOn: 1 }), 'dd/MM'),
          fim_formatado: format(endOfWeek(new Date(), { weekStartsOn: 1 }), 'dd/MM/yyyy'),
        },
        dias: [],
      },
      { status: 500 }
    );
  }
}
