'use client';

import { useEffect, useState } from 'react';
import { Gift, Calendar } from 'lucide-react';
import { format, getMonth, getDate } from 'date-fns';

interface Aniversariante {
  id: number;
  nome: string;
  setor?: string;
  data_nascimento: string;
  dia: number;
}

interface AniversariantesData {
  mes: number;
  mes_formatado: string;
  aniversariantes: Aniversariante[];
}

export default function Aniversariantes() {
  const [data, setData] = useState<AniversariantesData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/aniversariantes')
      .then(res => res.json())
      .then(result => {
        setData(result);
        setLoading(false);
      })
      .catch(error => {
        console.error('Erro ao buscar aniversariantes:', error);
        setLoading(false);
      });
  }, []);

  if (loading) {
    return (
      <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-6">
        <div className="text-center py-4">
          <div className="animate-spin rounded-full h-6 w-6 border-2 border-coca-500 border-t-transparent mx-auto mb-2"></div>
          <p className="text-gray-500 text-sm">Carregando...</p>
        </div>
      </div>
    );
  }

  if (!data || data.aniversariantes.length === 0) {
    return (
      <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-6">
        <div className="flex items-center gap-3 mb-4">
          <Gift className="w-6 h-6 text-yellow-500" />
          <h2 className="text-xl font-bold text-gray-900">Aniversariantes do Mês</h2>
        </div>
        <p className="text-gray-500 text-center py-4">
          Nenhum aniversariante neste mês ({data?.mes_formatado || format(new Date(), 'MMMM yyyy')})
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden">
      <div className="bg-gradient-to-r from-yellow-50 to-yellow-100 px-6 py-4 border-b border-yellow-200">
        <div className="flex items-center gap-3">
          <Gift className="w-6 h-6 text-yellow-600" />
          <h2 className="text-xl font-bold text-gray-900">Aniversariantes do Mês</h2>
        </div>
        <p className="text-sm text-gray-600 mt-1">{data.mes_formatado}</p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-200">
              <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase">Dia</th>
              <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase">Nome</th>
              <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase">Setor</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-100">
            {data.aniversariantes.map((aniversariante) => (
              <tr key={aniversariante.id} className="hover:bg-gray-50 transition-colors">
                <td className="px-6 py-4">
                  <div className="flex items-center gap-2">
                    <div className="w-10 h-10 rounded-full bg-yellow-100 flex items-center justify-center">
                      <span className="text-sm font-bold text-yellow-700">{aniversariante.dia}</span>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-2">
                    <Gift className="w-4 h-4 text-yellow-500" />
                    <span className="text-sm font-semibold text-gray-900">{aniversariante.nome}</span>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <span className="text-sm text-gray-600">{aniversariante.setor || '-'}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
