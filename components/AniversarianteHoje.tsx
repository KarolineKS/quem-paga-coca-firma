'use client';

import { useEffect, useState } from 'react';
import { Gift, Calendar } from 'lucide-react';

interface Aniversariante {
  id: number;
  nome: string;
  setor?: string;
  data_nascimento?: string;
}

interface AniversarianteData {
  tem_aniversariante: boolean;
  aniversariantes: Aniversariante[];
  data: string;
}

export default function AniversarianteHoje() {
  const [data, setData] = useState<AniversarianteData | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchAniversariante = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/aniversariante-hoje');
      if (response.ok) {
        const result = await response.json();
        setData(result);
      }
    } catch (error) {
      console.error('Erro ao buscar aniversariante:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAniversariante();
  }, []);

  if (loading) {
    return null;
  }

  if (!data || !data.tem_aniversariante || data.aniversariantes.length === 0) {
    return null;
  }

  return (
    <div className="border-l-4 border-yellow-500 bg-yellow-50 rounded-lg p-6 mb-6">
      <div className="flex items-start gap-4">
        <div className="w-12 h-12 bg-yellow-500 rounded-full flex items-center justify-center flex-shrink-0">
          <Gift className="w-6 h-6 text-white" />
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-2">
            <Calendar className="w-4 h-4 text-gray-500" />
            <p className="text-sm text-gray-600">
              Aniversariante{data.aniversariantes.length > 1 ? 's' : ''} do dia
            </p>
          </div>
          <div className="space-y-1">
            {data.aniversariantes.map((aniversariante) => (
              <div key={aniversariante.id}>
                <h3 className="text-lg font-bold text-yellow-700">
                  🎉 {aniversariante.nome}
                  {aniversariante.setor && (
                    <span className="text-sm font-normal text-gray-600 ml-2">
                      ({aniversariante.setor})
                    </span>
                  )}
                </h3>
                <p className="text-xs text-gray-500 mt-0.5">
                  Não precisa pagar a coca hoje! 🎂
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
