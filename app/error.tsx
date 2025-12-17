'use client';

import { useEffect } from 'react';
import CocaIcon from '@/components/CocaIcon';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Erro:', error);
  }, [error]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-white p-6">
      <div className="max-w-md w-full bg-red-50 border-2 border-red-200 rounded-lg p-6 text-center">
        <div className="flex items-center justify-center mb-4">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center p-3">
            <CocaIcon className="w-full h-full" />
          </div>
        </div>
        <h2 className="text-xl font-bold text-red-800 mb-2">Ops! Algo deu errado</h2>
        <p className="text-red-600 mb-4 text-sm">
          {error.message || 'Ocorreu um erro inesperado'}
        </p>
        <button
          onClick={reset}
          className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-medium"
        >
          Tentar Novamente
        </button>
      </div>
    </div>
  );
}
