'use client';

import { useEffect, useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight, Home, Gift } from 'lucide-react';
import { format, startOfWeek, addWeeks, subWeeks } from 'date-fns';
import AniversarianteHoje from './AniversarianteHoje';
import CocaIcon from './CocaIcon';

interface DiaSemana {
  data: string;
  data_formatada: string;
  dia_semana: number;
  dia_semana_nome: string;
  pessoa: { id: number; nome: string; setor?: string } | null;
  ordem_rotacao: number | null;
  em_home_office?: boolean;
  motivo_home_office?: string;
  pode_pagar?: boolean;
  data_pagamento_real?: string | null;
}

interface SemanaData {
  tem_rotacao: boolean;
  semana: {
    inicio: string;
    fim: string;
    inicio_formatado: string;
    fim_formatado: string;
  };
  dias: DiaSemana[];
  mensagem?: string;
}

export default function QuemPagaCoca() {
  const [pessoaPaganteHoje, setPessoaPaganteHoje] = useState<{
    tem_rotacao: boolean;
    data_formatada?: string;
    dia_semana?: string;
    pessoa?: { nome: string; setor?: string } | null;
    mensagem?: string;
    pode_pagar?: boolean;
    motivo_home_office?: string;
    data_pagamento_real?: string | null;
  } | null>(null);
  const [semanaData, setSemanaData] = useState<SemanaData | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingHoje, setLoadingHoje] = useState(false);
  const [dataInicioSemana, setDataInicioSemana] = useState(() => startOfWeek(new Date(), { weekStartsOn: 1 }));

  const fetchPessoaPaganteHoje = async () => {
    setLoadingHoje(true);
    try {
      const response = await fetch('/api/pessoa-pagante-hoje', {
        cache: 'no-store',
        headers: { 'Cache-Control': 'no-cache' },
      });
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Erro ao buscar dados' }));
        setPessoaPaganteHoje({
          tem_rotacao: false,
          mensagem: errorData.mensagem || errorData.error || 'Erro ao buscar quem paga hoje.',
        });
        return;
      }
      
      const result = await response.json();
      setPessoaPaganteHoje(result);
    } catch (error: any) {
      setPessoaPaganteHoje({
        tem_rotacao: false,
        mensagem: `Erro: ${error.message || 'Não foi possível conectar ao servidor'}`,
      });
    } finally {
      setLoadingHoje(false);
    }
  };

  const fetchSemana = async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/pessoa-pagante-semana?data_inicio=${format(dataInicioSemana, 'yyyy-MM-dd')}`, {
        cache: 'no-store',
        headers: { 'Cache-Control': 'no-cache' },
      });
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Erro ao buscar dados' }));
        setSemanaData({
          tem_rotacao: false,
          mensagem: errorData.mensagem || errorData.error || 'Erro ao carregar dados da semana',
          semana: {
            inicio: format(dataInicioSemana, 'yyyy-MM-dd'),
            fim: format(dataInicioSemana, 'yyyy-MM-dd'),
            inicio_formatado: format(dataInicioSemana, 'dd/MM'),
            fim_formatado: format(dataInicioSemana, 'dd/MM/yyyy'),
          },
          dias: [],
        });
        return;
      }
      
      const result = await response.json();
      setSemanaData(result);
    } catch (error: any) {
      setSemanaData({
        tem_rotacao: false,
        mensagem: `Erro: ${error.message || 'Não foi possível conectar ao servidor'}`,
        semana: {
          inicio: format(dataInicioSemana, 'yyyy-MM-dd'),
          fim: format(dataInicioSemana, 'yyyy-MM-dd'),
          inicio_formatado: format(dataInicioSemana, 'dd/MM'),
          fim_formatado: format(dataInicioSemana, 'dd/MM/yyyy'),
        },
        dias: [],
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPessoaPaganteHoje();
    fetchSemana();
    
    const handleRotacaoAtualizada = () => {
      setTimeout(() => {
        fetchPessoaPaganteHoje();
        fetchSemana();
      }, 300);
    };
    window.addEventListener('rotacao-atualizada', handleRotacaoAtualizada);

    return () => {
      window.removeEventListener('rotacao-atualizada', handleRotacaoAtualizada);
    };
  }, [dataInicioSemana]);

  const handleSemanaAnterior = () => {
    setDataInicioSemana(subWeeks(dataInicioSemana, 1));
  };

  const handleSemanaProxima = () => {
    setDataInicioSemana(addWeeks(dataInicioSemana, 1));
  };

  const handleHoje = () => {
    setDataInicioSemana(startOfWeek(new Date(), { weekStartsOn: 1 }));
  };

  const hoje = new Date();
  const hojeFormatado = format(hoje, 'yyyy-MM-dd');

  return (
    <div className="space-y-6">
      {/* Aniversariante do dia */}
      <AniversarianteHoje />

      {/* Card Grande: Quem paga HOJE */}
      <div className="bg-white rounded-xl shadow-lg border-2 border-coca-500 overflow-hidden">
        <div className="bg-gradient-to-r from-coca-500 to-coca-600 px-6 py-4">
          <div className="flex items-center gap-3">
            <Calendar className="w-6 h-6 text-white" />
            <div>
              <p className="text-white text-lg font-semibold">
                {pessoaPaganteHoje?.data_formatada || format(hoje, 'dd/MM/yyyy')}
                {pessoaPaganteHoje?.dia_semana && ` • ${pessoaPaganteHoje.dia_semana}`}
              </p>
            </div>
          </div>
        </div>
        
        <div className="p-8">
          {loadingHoje ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-2 border-coca-500 border-t-transparent mx-auto mb-3"></div>
              <p className="text-gray-500 text-sm">Carregando...</p>
            </div>
          ) : pessoaPaganteHoje?.tem_rotacao && pessoaPaganteHoje.pessoa ? (
            pessoaPaganteHoje.pode_pagar ? (
              <div className="text-center">
                <div className="inline-flex items-center justify-center w-24 h-24 bg-coca-100 rounded-full mb-6 p-4">
                  <CocaIcon className="w-full h-full" />
                </div>
                <h2 className="text-3xl font-bold text-gray-900 mb-3">
                  {pessoaPaganteHoje.pessoa.nome}
                </h2>
                <p className="text-xl text-coca-600 font-semibold mb-2">
                  Paga a coca hoje! 
                </p>
                {pessoaPaganteHoje.pessoa.setor && (
                  <p className="text-sm text-gray-500">
                    {pessoaPaganteHoje.pessoa.setor}
                  </p>
                )}
              </div>
            ) : (
              <div className="text-center">
                <div className="inline-flex items-center justify-center w-24 h-24 bg-orange-100 rounded-full mb-6">
                  <Home className="w-12 h-12 text-orange-600" />
                </div>
                <h2 className="text-2xl font-bold text-gray-900 mb-2">
                  {pessoaPaganteHoje.pessoa.nome}
                </h2>
                <p className="text-lg text-orange-600 font-semibold mb-2">
                  Não paga hoje
                </p>
                <p className="text-sm text-gray-600 mb-2">
                  Motivo: {pessoaPaganteHoje.motivo_home_office}
                </p>
                {pessoaPaganteHoje.data_pagamento_real && (
                  <p className="text-sm text-gray-500">
                    Paga em: {pessoaPaganteHoje.data_pagamento_real}
                  </p>
                )}
              </div>
            )
          ) : (
            <div className="text-center py-8">
              <p className="text-gray-500">
                {pessoaPaganteHoje?.mensagem || 'Nenhuma rotação definida. Faça o sorteio na aba Rotação.'}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Tabela da Semana */}
      <div className="bg-white rounded-lg shadow border border-gray-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-gray-900">
            Semana de {semanaData?.semana.inicio_formatado} a {semanaData?.semana.fim_formatado}
          </h3>
          <div className="flex items-center gap-2">
            <button
              onClick={handleSemanaAnterior}
              className="p-2 hover:bg-gray-100 rounded transition-colors"
            >
              <ChevronLeft className="w-5 h-5 text-gray-600" />
            </button>
            <button
              onClick={handleHoje}
              className="px-4 py-1 bg-coca-500 text-white text-sm rounded font-medium hover:bg-coca-600 transition-colors"
            >
              Hoje
            </button>
            <button
              onClick={handleSemanaProxima}
              className="p-2 hover:bg-gray-100 rounded transition-colors"
            >
              <ChevronRight className="w-5 h-5 text-gray-600" />
            </button>
          </div>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-2 border-coca-500 border-t-transparent mx-auto mb-3"></div>
            <p className="text-gray-500 text-sm">Carregando...</p>
          </div>
        ) : semanaData?.tem_rotacao && semanaData.dias.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Dia</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Quem Paga</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Dia de Home</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {semanaData.dias.map((dia) => {
                  const isHoje = dia.data === hojeFormatado;
                  return (
                    <tr
                      key={dia.data}
                      className={isHoje ? 'bg-coca-50' : ''}
                    >
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900">
                          {dia.dia_semana_nome}
                        </div>
                        <div className="text-sm text-gray-500">
                          {dia.data_formatada}
                          {isHoje && <span className="ml-2 text-coca-600 font-semibold">HOJE</span>}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {dia.pessoa ? (
                          <div className="text-sm font-medium text-gray-900">
                            {dia.pessoa.nome}
                          </div>
                        ) : (
                          <span className="text-sm text-gray-400">-</span>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {dia.em_home_office ? (
                          <div>
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-orange-100 text-orange-800">
                              {dia.motivo_home_office}
                            </span>
                            {dia.data_pagamento_real && (
                              <div className="text-xs text-gray-500 mt-1">
                                Paga em: {dia.data_pagamento_real}
                              </div>
                            )}
                          </div>
                        ) : (
                          <span className="text-sm text-gray-400">-</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center py-12">
            <p className="text-gray-500">
              {semanaData?.mensagem || 'Nenhuma rotação definida. Faça o sorteio na aba Rotação.'}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
