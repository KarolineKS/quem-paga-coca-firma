'use client';

import { useEffect, useState } from 'react';
import { Shuffle } from 'lucide-react';
import { Pessoa } from '@/lib/types';

interface RotacaoData {
  ordem: Array<{
    id: number;
    pessoa_id: number;
    ordem: number;
    pessoa: Pessoa;
  }>;
}

export default function GerenciarRotacao() {
  const [rotacao, setRotacao] = useState<RotacaoData | null>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [paganteHoje, setPaganteHoje] = useState<{ id: number; nome: string } | null>(null);

  const fetchRotacao = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/rotacao', { 
        cache: 'no-store',
        headers: {
          'Cache-Control': 'no-cache',
          'Pragma': 'no-cache',
        },
      });
      if (response.ok) {
        const data = await response.json();
        console.log('[GerenciarRotacao] Dados recebidos:', data);
        console.log('[GerenciarRotacao] Tipo de dados:', typeof data);
        console.log('[GerenciarRotacao] Tem propriedade ordem?', 'ordem' in data);
        console.log('[GerenciarRotacao] Tamanho da ordem:', data.ordem?.length);
        
        // Garantir que a estrutura está correta
        if (data && data.ordem && Array.isArray(data.ordem)) {
          setRotacao(data);
        } else if (Array.isArray(data)) {
          // Se vier como array direto, transformar em objeto
          setRotacao({ ordem: data });
        } else {
          console.warn('[GerenciarRotacao] Estrutura de dados inesperada:', data);
          setRotacao(null);
        }
      } else {
        const errorData = await response.json().catch(() => ({}));
        console.error('[GerenciarRotacao] Erro na resposta:', response.status, errorData);
        setRotacao(null);
      }
    } catch (error) {
      console.error('[GerenciarRotacao] Erro ao buscar rotação:', error);
      setRotacao(null);
    } finally {
      setLoading(false);
    }
  };

  const fetchPaganteHoje = async () => {
    try {
      const response = await fetch('/api/pessoa-pagante-hoje', {
        cache: 'no-store',
        headers: { 'Cache-Control': 'no-cache' },
      });
      
      if (response.ok) {
        const data = await response.json();
        if (data.tem_rotacao && data.pessoa && data.pode_pagar) {
          setPaganteHoje({
            id: data.pessoa.id,
            nome: data.pessoa.nome,
          });
        } else {
          setPaganteHoje(null);
        }
      }
    } catch (error) {
      console.error('[GerenciarRotacao] Erro ao buscar pagante de hoje:', error);
      setPaganteHoje(null);
    }
  };

  useEffect(() => {
    fetchRotacao();
    fetchPaganteHoje();
    
    // Listener para quando a rotação for atualizada
    const handleRotacaoAtualizada = () => {
      setTimeout(() => {
        fetchRotacao();
        fetchPaganteHoje();
      }, 500);
    };
    
    window.addEventListener('rotacao-atualizada', handleRotacaoAtualizada);
    
    return () => {
      window.removeEventListener('rotacao-atualizada', handleRotacaoAtualizada);
    };
  }, []);

  const handleSortear = async () => {
    if (!confirm('Tem certeza que deseja fazer um novo sorteio? Isso irá substituir a rotação atual.')) {
      return;
    }

    setLoading(true);
    setMessage(null);

    try {
      // Fazer o sorteio
      const response = await fetch('/api/rotacao/sortear', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      const data = await response.json();

      if (response.ok) {
        setMessage({ type: 'success', text: 'Sorteio realizado com sucesso!' });
        console.log('[GerenciarRotacao] Sorteio realizado, dados retornados:', data);
        
        // Aguardar um pouco mais para garantir que o banco foi atualizado
        setTimeout(() => {
          fetchRotacao();
          window.dispatchEvent(new Event('rotacao-atualizada'));
        }, 1000);
        
        // Também tentar buscar novamente após mais tempo
        setTimeout(() => {
          fetchRotacao();
        }, 2000);
      } else {
        setMessage({ type: 'error', text: data.error || 'Erro ao fazer sorteio' });
        setRotacao(null);
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Erro ao conectar com o servidor' });
    } finally {
      setLoading(false);
    }
  };


  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-6 border-b border-gray-200">
        <div>
          <h2 className="text-xl font-semibold text-gray-900 mb-1">Rotação</h2>
          <p className="text-sm text-gray-500">Faça o sorteio para definir a ordem de quem paga</p>
        </div>
        <button
          onClick={handleSortear}
          disabled={loading}
          className="bg-coca-500 text-white px-6 py-2 rounded font-medium hover:bg-coca-600 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
        >
          <Shuffle className="w-4 h-4" />
          {rotacao && rotacao.ordem && Array.isArray(rotacao.ordem) && rotacao.ordem.length > 0 ? 'Refazer Sorteio' : 'Fazer Sorteio'}
        </button>
      </div>

      {message && (
        <div
          className={`p-4 rounded text-sm ${
            message.type === 'success'
              ? 'bg-green-50 text-green-800 border border-green-200'
              : 'bg-red-50 text-red-800 border border-red-200'
          }`}
        >
          {message.text}
        </div>
      )}

      {loading ? (
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-2 border-coca-500 border-t-transparent mx-auto"></div>
        </div>
      ) : rotacao && rotacao.ordem && Array.isArray(rotacao.ordem) && rotacao.ordem.length > 0 ? (
        <div className="border border-gray-200 rounded p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Ordem de Rotação
          </h3>
          <p className="text-sm text-gray-500 mb-4">
            A ordem abaixo define a sequência de pagamento. Quem paga em cada dia depende da data e das regras de home office, aniversário e férias.
          </p>
          <div className="space-y-2">
            {rotacao.ordem
              .filter(item => item && item.pessoa) // Filtrar itens sem pessoa
              .map((item, index) => {
                const isPaganteHoje = paganteHoje && item.pessoa?.id === paganteHoje.id;
                return (
                  <div
                    key={item.id || `item-${index}`}
                    className={`flex items-center gap-4 p-4 rounded border-l-4 ${
                      isPaganteHoje
                        ? 'bg-coca-50 border-coca-500'
                        : 'bg-white border-gray-200'
                    }`}
                  >
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold ${
                      isPaganteHoje
                        ? 'bg-coca-500 text-white'
                        : 'bg-gray-200 text-gray-700'
                    }`}>
                      {item.ordem}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <h4 className={`font-medium ${
                          isPaganteHoje ? 'text-gray-900' : 'text-gray-700'
                        }`}>
                          {item.pessoa?.nome || 'Nome não disponível'}
                        </h4>
                        {isPaganteHoje && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-coca-500 text-white">
                            Paga hoje
                          </span>
                        )}
                      </div>
                      {item.pessoa?.setor && (
                        <p className="text-sm text-gray-500">{item.pessoa.setor}</p>
                      )}
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      ) : (
        <div className="border border-gray-200 rounded p-12 text-center">
          <Shuffle className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            Nenhuma rotação definida
          </h3>
          <p className="text-gray-500 mb-6 text-sm">
            Faça o sorteio inicial para definir a ordem de rotação.
          </p>
          <button
            onClick={handleSortear}
            disabled={loading}
            className="bg-coca-500 text-white px-6 py-3 rounded font-medium hover:bg-coca-600 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors flex items-center gap-2 mx-auto"
          >
            <Shuffle className="w-4 h-4" />
            Fazer Sorteio
          </button>
        </div>
      )}
    </div>
  );
}
