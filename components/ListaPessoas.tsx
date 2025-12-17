'use client';

import { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { Pessoa } from '@/lib/types';

export default function ListaPessoas() {
  const [pessoas, setPessoas] = useState<Pessoa[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchPessoas = async () => {
    try {
      const response = await fetch('/api/pessoas');
      if (response.ok) {
        const data = await response.json();
        setPessoas(data);
      }
    } catch (error) {
      console.error('Erro ao buscar pessoas:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPessoas();

    const handlePessoaCadastrada = () => {
      fetchPessoas();
    };
    window.addEventListener('pessoa-cadastrada', handlePessoaCadastrada);

    return () => {
      window.removeEventListener('pessoa-cadastrada', handlePessoaCadastrada);
    };
  }, []);

  const handleDelete = async (id: number) => {
    if (!confirm('Tem certeza que deseja remover esta pessoa?')) {
      return;
    }

    try {
      const response = await fetch(`/api/pessoas/${id}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        fetchPessoas();
      } else {
        alert('Erro ao remover pessoa');
      }
    } catch (error) {
      console.error('Erro ao remover pessoa:', error);
      alert('Erro ao conectar com o servidor');
    }
  };

  if (loading) {
    return (
      <div className="text-center py-8">
        <div className="animate-spin rounded-full h-6 w-6 border-2 border-coca-500 border-t-transparent mx-auto"></div>
      </div>
    );
  }

  return (
    <div>
      <h2 className="text-xl font-semibold text-gray-900 mb-6">
        Pessoas Cadastradas ({pessoas.length})
      </h2>

      {pessoas.length === 0 ? (
        <div className="text-center py-12 text-gray-500">
          <p>Nenhuma pessoa cadastrada ainda.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {pessoas.map((pessoa) => (
            <div
              key={pessoa.id}
              className="flex items-center justify-between p-4 border border-gray-200 rounded hover:bg-gray-50 transition-colors"
            >
              <div>
                <h3 className="font-medium text-gray-900">{pessoa.nome}</h3>
                {pessoa.setor && (
                  <p className="text-sm text-gray-500 mt-0.5">{pessoa.setor}</p>
                )}
              </div>
              <button
                onClick={() => handleDelete(pessoa.id)}
                className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                title="Remover pessoa"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
