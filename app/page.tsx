'use client';

import { useEffect, useState } from 'react';
import CadastroPessoa from '@/components/CadastroPessoa';
import ListaPessoas from '@/components/ListaPessoas';
import GerenciarHomeOffice from '@/components/GerenciarHomeOffice';
import GerenciarRotacao from '@/components/GerenciarRotacao';
import QuemPagaCoca from '@/components/QuemPagaCoca';
import Aniversariantes from '@/components/Aniversariantes';
import { Users, Calendar, TrendingUp, Shuffle, Gift } from 'lucide-react';
import CocaIcon from '@/components/CocaIcon';

export default function Home() {
  const [activeTab, setActiveTab] = useState<'pessoas' | 'home-office' | 'rotacao' | 'quem-paga' | 'aniversariantes'>('quem-paga');
  const [dbInitialized, setDbInitialized] = useState(false);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    // Inicializar banco em background, mas liberar interface imediatamente
    setDbInitialized(true);
    
    // Inicializar banco de dados em background (não bloqueia a UI)
    fetch('/api/init', {
      cache: 'no-store',
    }).catch((error) => {
      console.error('Erro ao inicializar banco (não crítico):', error);
    });
  }, []);

  // Tratamento de erro global
  useEffect(() => {
    const handleError = (event: ErrorEvent) => {
      console.error('Erro capturado:', event.error);
      setHasError(true);
    };

    window.addEventListener('error', handleError);
    return () => window.removeEventListener('error', handleError);
  }, []);

  // Se ainda não inicializou, mostrar loading
  if (!dbInitialized) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="text-center">
          <div className="animate-spin rounded-full h-10 w-10 border-2 border-coca-500 border-t-transparent mx-auto mb-4"></div>
          <p className="text-gray-500 text-sm">Conectando...</p>
          <p className="text-gray-400 text-xs mt-2">Aguarde alguns segundos...</p>
        </div>
      </div>
    );
  }

  // Se houver erro, mostrar mensagem
  if (hasError) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white p-6">
        <div className="max-w-md w-full bg-red-50 border-2 border-red-200 rounded-lg p-6 text-center">
          <h2 className="text-xl font-bold text-red-800 mb-2">Erro ao carregar</h2>
          <p className="text-red-600 mb-4 text-sm">
            Ocorreu um erro ao carregar a aplicação. Tente recarregar a página.
          </p>
          <button
            onClick={() => window.location.reload()}
            className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-medium"
          >
            Recarregar Página
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white">
      <div className="max-w-6xl mx-auto px-6 py-12">
        {/* Header */}
        <header className="mb-12 text-center">
          <div className="flex items-center justify-center gap-3 mb-3">
            <div className="w-12 h-12 flex items-center justify-center">
              <CocaIcon className="w-full h-full" />
            </div>
            <h1 className="text-3xl font-bold text-gray-900 tracking-tight">
              Quem Paga a Coquinha da Firma
            </h1>
          </div>
        </header>

        {/* Tabs */}
        <div className="mb-8 border-b border-gray-200">
          <div className="flex flex-wrap gap-1">
            <button
              onClick={() => setActiveTab('quem-paga')}
              className={`px-6 py-3 text-sm font-medium transition-all ${
                activeTab === 'quem-paga'
                  ? 'text-coca-500 border-b-2 border-coca-500'
                  : 'text-gray-500 hover:text-gray-900'
              }`}
            >
              Quem Paga
            </button>
            <button
              onClick={() => setActiveTab('rotacao')}
              className={`px-6 py-3 text-sm font-medium transition-all ${
                activeTab === 'rotacao'
                  ? 'text-coca-500 border-b-2 border-coca-500'
                  : 'text-gray-500 hover:text-gray-900'
              }`}
            >
              Rotação
            </button>
            <button
              onClick={() => setActiveTab('pessoas')}
              className={`px-6 py-3 text-sm font-medium transition-all ${
                activeTab === 'pessoas'
                  ? 'text-coca-500 border-b-2 border-coca-500'
                  : 'text-gray-500 hover:text-gray-900'
              }`}
            >
              Pessoas
            </button>
            <button
              onClick={() => setActiveTab('home-office')}
              className={`px-6 py-3 text-sm font-medium transition-all ${
                activeTab === 'home-office'
                  ? 'text-coca-500 border-b-2 border-coca-500'
                  : 'text-gray-500 hover:text-gray-900'
              }`}
            >
              Home Office
            </button>
            <button
              onClick={() => setActiveTab('aniversariantes')}
              className={`px-6 py-3 text-sm font-medium transition-all ${
                activeTab === 'aniversariantes'
                  ? 'text-coca-500 border-b-2 border-coca-500'
                  : 'text-gray-500 hover:text-gray-900'
              }`}
            >
              <div className="flex items-center gap-2">
                <Gift className="w-4 h-4" />
                Aniversariantes
              </div>
            </button>
          </div>
        </div>

        {/* Content */}
        <div>
          {activeTab === 'quem-paga' && (
            <div>
              <QuemPagaCoca />
            </div>
          )}
          {activeTab === 'rotacao' && <GerenciarRotacao />}
          {activeTab === 'pessoas' && (
            <div className="space-y-6">
              <CadastroPessoa />
              <ListaPessoas />
            </div>
          )}
          {activeTab === 'home-office' && <GerenciarHomeOffice />}
          {activeTab === 'aniversariantes' && <Aniversariantes />}
        </div>
      </div>
    </div>
  );
}
