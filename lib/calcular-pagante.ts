import { format, getDate, getDay, getMonth, isWeekend, addDays } from 'date-fns';
import { Pessoa, OrdemRotacao, HomeOfficeRecorrente } from '@/lib/types';

interface PessoaPagante {
  pessoa: Pessoa;
  ordem: number;
  podePagar: boolean;
  motivo?: string;
  dataPagamentoReal?: string | null;
}

interface Verificacoes {
  hoRecorrentePorPessoa: Map<number, Set<number>>;
  hoPorPessoa: Map<number, Set<string>>;
  feriasPorPessoa: Map<number, Set<string>>;
}

/**
 * Verifica se uma pessoa pode pagar em uma data específica
 */
function pessoaPodePagar(
  pessoa: Pessoa,
  data: Date,
  verificacoes: Verificacoes
): { pode: boolean; motivo?: string } {
  const dataFormatada = format(data, 'yyyy-MM-dd');
  const diaDaSemana = getDay(data);
  const diaDoMes = getDate(data);
  const mes = getMonth(data) + 1;

  // Verificar home office recorrente
  const estaEmHORecorrente = verificacoes.hoRecorrentePorPessoa.has(pessoa.id) &&
    verificacoes.hoRecorrentePorPessoa.get(pessoa.id)!.has(diaDaSemana);

  // Verificar home office específico
  const estaEmHOSpecifico = verificacoes.hoPorPessoa.has(pessoa.id) &&
    verificacoes.hoPorPessoa.get(pessoa.id)!.has(dataFormatada);

  // Verificar férias
  const estaEmFerias = verificacoes.feriasPorPessoa.has(pessoa.id) &&
    verificacoes.feriasPorPessoa.get(pessoa.id)!.has(dataFormatada);

  // Verificar aniversário
  let estaEmAniversario = false;
  if (pessoa.data_nascimento) {
    const dataNasc = new Date(pessoa.data_nascimento);
    estaEmAniversario = getDate(dataNasc) === diaDoMes && getMonth(dataNasc) + 1 === mes;
  }

  const impedida = estaEmHORecorrente || estaEmHOSpecifico || estaEmFerias || estaEmAniversario;

  if (!impedida) {
    return { pode: true };
  }

  // Determinar motivo
  let motivo = '';
  if (estaEmAniversario) {
    motivo = 'Aniversário';
  } else if (estaEmFerias) {
    motivo = 'Férias';
  } else if (estaEmHORecorrente) {
    motivo = 'Home office recorrente';
  } else if (estaEmHOSpecifico) {
    motivo = 'Home office específico';
  }

  return { pode: false, motivo };
}

/**
 * Encontra quando as férias de uma pessoa terminam
 * Retorna a última data de férias consecutiva após dataInicio
 */
function encontrarFimFerias(
  pessoa: Pessoa,
  dataInicio: Date,
  verificacoes: Verificacoes
): Date | null {
  if (!verificacoes.feriasPorPessoa.has(pessoa.id)) {
    return null;
  }

  const ferias = Array.from(verificacoes.feriasPorPessoa.get(pessoa.id)!)
    .map(d => new Date(d + 'T00:00:00'))
    .sort((a, b) => a.getTime() - b.getTime());

  const dataInicioStr = format(dataInicio, 'yyyy-MM-dd');
  
  // Encontrar período consecutivo de férias que começa em ou após dataInicio
  let ultimaDataFerias: Date | null = null;
  let primeiraDataFerias: Date | null = null;

  for (const dataFeria of ferias) {
    const dataFeriaStr = format(dataFeria, 'yyyy-MM-dd');
    
    // Se esta data de férias está em ou após a data de início
    if (dataFeriaStr >= dataInicioStr) {
      // Se é a primeira data de férias do período
      if (!primeiraDataFerias) {
        primeiraDataFerias = dataFeria;
        ultimaDataFerias = dataFeria;
      } 
      // Se é consecutiva à última data encontrada
      else if (ultimaDataFerias && 
               dataFeriaStr === format(addDays(ultimaDataFerias, 1), 'yyyy-MM-dd')) {
        ultimaDataFerias = dataFeria;
      }
      // Se não é consecutiva, paramos (encontramos o fim do período)
      else {
        break;
      }
    }
  }

  return ultimaDataFerias;
}

/**
 * Encontra o próximo dia útil disponível para uma pessoa
 * Se estiver de férias, espera até as férias terminarem
 */
function encontrarProximoDiaDisponivel(
  pessoa: Pessoa,
  dataInicio: Date,
  verificacoes: Verificacoes,
  maxTentativas: number = 60
): string | null {
  // Se está de férias, encontrar quando as férias terminam
  const fimFerias = encontrarFimFerias(pessoa, dataInicio, verificacoes);
  let proximoDia = fimFerias ? addDays(fimFerias, 1) : addDays(dataInicio, 1);
  let tentativas = 0;

  while (tentativas < maxTentativas) {
    if (!isWeekend(proximoDia)) {
      const { pode } = pessoaPodePagar(pessoa, proximoDia, verificacoes);
      if (pode) {
        return format(proximoDia, 'dd/MM/yyyy');
      }
    }
    proximoDia = addDays(proximoDia, 1);
    tentativas++;
  }

  return null;
}

/**
 * Calcula quem deve pagar em uma data específica
 * Se a pessoa da vez está impedida, passa para a próxima da lista
 */
export function calcularPessoaPagante(
  data: Date,
  rotacao: OrdemRotacao[],
  pessoasMap: Map<number, Pessoa>,
  verificacoes: Verificacoes,
  indiceDiaUtil: number
): PessoaPagante | null {
  if (rotacao.length === 0 || pessoasMap.size === 0) {
    return null;
  }

  // Qual pessoa deveria pagar baseado na rotação?
  const indicePessoaOriginal = indiceDiaUtil % rotacao.length;
  let indicePessoaAtual = indicePessoaOriginal;
  let tentativas = 0;

  // Tentar encontrar alguém que possa pagar
  while (tentativas < rotacao.length) {
    const pessoaRotacao = rotacao[indicePessoaAtual];
    if (!pessoaRotacao) {
      break;
    }

    const pessoa = pessoasMap.get(pessoaRotacao.pessoa_id);
    if (!pessoa) {
      indicePessoaAtual = (indicePessoaAtual + 1) % rotacao.length;
      tentativas++;
      continue;
    }

    const { pode, motivo } = pessoaPodePagar(pessoa, data, verificacoes);

    if (pode) {
      // Esta pessoa pode pagar!
      return {
        pessoa,
        ordem: pessoaRotacao.ordem,
        podePagar: true,
      };
    }

    // Esta pessoa não pode pagar, tentar a próxima
    indicePessoaAtual = (indicePessoaAtual + 1) % rotacao.length;
    tentativas++;
  }

  // Se chegou aqui, ninguém pode pagar (improvável, mas possível)
  // Retornar a pessoa original com informação de que não pode pagar
  const pessoaRotacaoOriginal = rotacao[indicePessoaOriginal];
  if (!pessoaRotacaoOriginal) {
    return null;
  }

  const pessoaOriginal = pessoasMap.get(pessoaRotacaoOriginal.pessoa_id);
  if (!pessoaOriginal) {
    return null;
  }

  const { motivo } = pessoaPodePagar(pessoaOriginal, data, verificacoes);
  const dataPagamentoReal = encontrarProximoDiaDisponivel(
    pessoaOriginal,
    data,
    verificacoes
  );

  return {
    pessoa: pessoaOriginal,
    ordem: pessoaRotacaoOriginal.ordem,
    podePagar: false,
    motivo,
    dataPagamentoReal,
  };
}
