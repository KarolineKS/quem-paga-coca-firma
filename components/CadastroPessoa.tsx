'use client';

import { useState } from 'react';
import { UserPlus } from 'lucide-react';

export default function CadastroPessoa() {
  const [nome, setNome] = useState('');
  const [setor, setSetor] = useState('');
  const [dataNascimento, setDataNascimento] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);

    try {
      const response = await fetch('/api/pessoas', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          nome, 
          setor: setor || null,
          data_nascimento: dataNascimento || null,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setMessage({ type: 'success', text: 'Pessoa cadastrada com sucesso!' });
        setNome('');
        setSetor('');
        setDataNascimento('');
        window.dispatchEvent(new Event('pessoa-cadastrada'));
      } else {
        setMessage({ type: 'error', text: data.error || 'Erro ao cadastrar pessoa' });
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Erro ao conectar com o servidor' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mb-8 pb-8 border-b border-gray-200">
      <h2 className="text-xl font-semibold text-gray-900 mb-6">Cadastrar Pessoa</h2>

      <form onSubmit={handleSubmit} className="space-y-4 max-w-md">
        <div>
          <label htmlFor="nome" className="block text-sm font-medium text-gray-700 mb-1.5">
            Nome *
          </label>
          <input
            type="text"
            id="nome"
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            required
            className="w-full px-4 py-2.5 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-coca-500 focus:border-transparent"
            placeholder="Nome completo"
          />
        </div>

        <div>
          <label htmlFor="setor" className="block text-sm font-medium text-gray-700 mb-1.5">
            Setor
          </label>
          <input
            type="text"
            id="setor"
            value={setor}
            onChange={(e) => setSetor(e.target.value)}
            className="w-full px-4 py-2.5 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-coca-500 focus:border-transparent"
            placeholder="Ex: TI, RH, Financeiro..."
          />
        </div>

        <div>
          <label htmlFor="data_nascimento" className="block text-sm font-medium text-gray-700 mb-1.5">
            Data de Nascimento (opcional)
          </label>
          <input
            type="date"
            id="data_nascimento"
            value={dataNascimento}
            onChange={(e) => setDataNascimento(e.target.value)}
            className="w-full px-4 py-2.5 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-coca-500 focus:border-transparent"
          />
          <p className="text-xs text-gray-500 mt-1">
            Para não pagar no dia do aniversário
          </p>
        </div>

        {message && (
          <div
            className={`p-3 rounded text-sm ${
              message.type === 'success'
                ? 'bg-green-50 text-green-800 border border-green-200'
                : 'bg-red-50 text-red-800 border border-red-200'
            }`}
          >
            {message.text}
          </div>
        )}

        <button
          type="submit"
          disabled={loading || !nome.trim()}
          className="w-full bg-coca-500 text-white py-2.5 px-4 rounded font-medium hover:bg-coca-600 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
        >
          {loading ? (
            <>
              <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
              Cadastrando...
            </>
          ) : (
            <>
              <UserPlus className="w-4 h-4" />
              Cadastrar
            </>
          )}
        </button>
      </form>
    </div>
  );
}
