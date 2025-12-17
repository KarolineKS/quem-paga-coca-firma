'use client';

import { useEffect, useState } from 'react';
import { Plus, X, Calendar } from 'lucide-react';
import { Pessoa, DiaHomeOffice, HomeOfficeRecorrente } from '@/lib/types';
import { format, isWeekend, parse } from 'date-fns';

const diasSemana = [
  { valor: 1, nome: 'Segunda-feira' },
  { valor: 2, nome: 'Terça-feira' },
  { valor: 3, nome: 'Quarta-feira' },
  { valor: 4, nome: 'Quinta-feira' },
  { valor: 5, nome: 'Sexta-feira' },
];

export default function GerenciarHomeOffice() {
  const [pessoas, setPessoas] = useState<Pessoa[]>([]);
  const [diasHomeOffice, setDiasHomeOffice] = useState<DiaHomeOffice[]>([]);
  const [homeOfficeRecorrente, setHomeOfficeRecorrente] = useState<(HomeOfficeRecorrente & { pessoa?: Pessoa })[]>([]);
  const [selectedPessoa, setSelectedPessoa] = useState<number | ''>('');
  const [selectedDiaSemana, setSelectedDiaSemana] = useState<number | ''>('');
  const [data, setData] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [activeTab, setActiveTab] = useState<'recorrente' | 'especifico' | 'ferias' | 'tabela'>('tabela');
  const [ferias, setFerias] = useState<Array<{ id: number; pessoa_id: number; data: string; pessoa?: Pessoa }>>([]);
  const [dataFerias, setDataFerias] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    fetchPessoas();
    fetchDiasHomeOffice();
    fetchHomeOfficeRecorrente();
  }, []);

  useEffect(() => {
    if (pessoas.length > 0) {
      fetchFerias();
    }
  }, [pessoas]);

  const fetchFerias = async () => {
    try {
      const response = await fetch('/api/ferias');
      if (response.ok) {
        const data = await response.json();
        const feriasComPessoas = data.ferias.map((feria: { id: number; pessoa_id: number; data: string }) => {
          const pessoa = pessoas.find(p => p.id === feria.pessoa_id);
          return { ...feria, pessoa };
        });
        setFerias(feriasComPessoas);
      }
    } catch (error) {
      console.error('Erro ao buscar férias:', error);
    }
  };

  const handleSubmitFerias = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);

    if (!selectedPessoa || !dataFerias) {
      setMessage({ type: 'error', text: 'Selecione uma pessoa e uma data' });
      return;
    }

    try {
      const response = await fetch('/api/ferias', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          pessoa_id: selectedPessoa,
          data: dataFerias,
        }),
      });

      const result = await response.json();

      if (response.ok) {
        setMessage({ type: 'success', text: 'Férias cadastrada com sucesso!' });
        setDataFerias(format(new Date(), 'yyyy-MM-dd'));
        fetchFerias();
        window.dispatchEvent(new Event('rotacao-atualizada'));
      } else {
        setMessage({ type: 'error', text: result.error || 'Erro ao cadastrar férias' });
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Erro ao conectar com o servidor' });
    }
  };

  const handleDeleteFerias = async (id: number) => {
    if (!confirm('Tem certeza que deseja remover esta férias?')) {
      return;
    }

    try {
      const response = await fetch(`/api/ferias?id=${id}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        fetchFerias();
        window.dispatchEvent(new Event('rotacao-atualizada'));
      } else {
        alert('Erro ao remover férias');
      }
    } catch (error) {
      console.error('Erro ao remover férias:', error);
      alert('Erro ao conectar com o servidor');
    }
  };

  const fetchPessoas = async () => {
    try {
      const response = await fetch('/api/pessoas');
      if (response.ok) {
        const data = await response.json();
        setPessoas(data);
      }
    } catch (error) {
      console.error('Erro ao buscar pessoas:', error);
    }
  };

  const fetchDiasHomeOffice = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/home-office');
      if (response.ok) {
        const data = await response.json();
        setDiasHomeOffice(data);
      }
    } catch (error) {
      console.error('Erro ao buscar dias de home office:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchHomeOfficeRecorrente = async () => {
    try {
      const response = await fetch('/api/home-office-recorrente');
      if (response.ok) {
        const data = await response.json();
        setHomeOfficeRecorrente(data);
      }
    } catch (error) {
      console.error('Erro ao buscar home office recorrente:', error);
    }
  };

  const handleSubmitRecorrente = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);

    if (!selectedPessoa || !selectedDiaSemana) {
      setMessage({ type: 'error', text: 'Selecione uma pessoa e um dia da semana' });
      return;
    }

    try {
      const response = await fetch('/api/home-office-recorrente', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          pessoa_id: selectedPessoa,
          dia_semana: selectedDiaSemana,
        }),
      });

      const result = await response.json();

      if (response.ok) {
        setMessage({ type: 'success', text: 'Home office recorrente cadastrado com sucesso!' });
        setSelectedDiaSemana('');
        fetchHomeOfficeRecorrente();
      } else {
        setMessage({ type: 'error', text: result.error || 'Erro ao cadastrar home office recorrente' });
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Erro ao conectar com o servidor' });
    }
  };

  const handleSubmitEspecifico = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);

    if (!selectedPessoa) {
      setMessage({ type: 'error', text: 'Selecione uma pessoa' });
      return;
    }

    const dataSelecionada = parse(data, 'yyyy-MM-dd', new Date());
    if (isWeekend(dataSelecionada)) {
      setMessage({ 
        type: 'error', 
        text: 'Não é possível cadastrar home office em sábados ou domingos. Selecione um dia útil.' 
      });
      return;
    }

    try {
      const response = await fetch('/api/home-office', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          pessoa_id: selectedPessoa,
          data: data,
        }),
      });

      const result = await response.json();

      if (response.ok) {
        setMessage({ type: 'success', text: 'Dia de home office cadastrado com sucesso!' });
        setData(format(new Date(), 'yyyy-MM-dd'));
        fetchDiasHomeOffice();
      } else {
        setMessage({ type: 'error', text: result.error || 'Erro ao cadastrar dia de home office' });
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Erro ao conectar com o servidor' });
    }
  };

  const handleDeleteRecorrente = async (id: number) => {
    if (!confirm('Tem certeza que deseja remover este home office recorrente?')) {
      return;
    }

    try {
      const response = await fetch(`/api/home-office-recorrente/${id}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        fetchHomeOfficeRecorrente();
      } else {
        alert('Erro ao remover home office recorrente');
      }
    } catch (error) {
      console.error('Erro ao remover home office recorrente:', error);
      alert('Erro ao conectar com o servidor');
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Tem certeza que deseja remover este dia de home office?')) {
      return;
    }

    try {
      const response = await fetch(`/api/home-office/${id}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        fetchDiasHomeOffice();
      } else {
        alert('Erro ao remover dia de home office');
      }
    } catch (error) {
      console.error('Erro ao remover dia de home office:', error);
      alert('Erro ao conectar com o servidor');
    }
  };

  const getPessoaNome = (pessoaId: number) => {
    return pessoas.find((p) => p.id === pessoaId)?.nome || 'Desconhecido';
  };

  const diasPorPessoa = diasHomeOffice.reduce((acc, dia) => {
    if (!acc[dia.pessoa_id]) {
      acc[dia.pessoa_id] = [];
    }
    acc[dia.pessoa_id].push(dia);
    return acc;
  }, {} as Record<number, DiaHomeOffice[]>);

  const homeOfficeRecorrentePorPessoa = homeOfficeRecorrente.reduce((acc, item) => {
    if (!acc[item.pessoa_id]) {
      acc[item.pessoa_id] = [];
    }
    acc[item.pessoa_id].push(item);
    return acc;
  }, {} as Record<number, (HomeOfficeRecorrente & { pessoa?: Pessoa })[]>);

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-xl font-semibold text-gray-900 mb-1">Home Office</h2>
        <p className="text-sm text-gray-500">Gerencie os dias de home office das pessoas</p>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <div className="flex gap-1 flex-wrap">
          <button
            onClick={() => setActiveTab('tabela')}
            className={`px-6 py-3 text-sm font-medium transition-all ${
              activeTab === 'tabela'
                ? 'text-coca-500 border-b-2 border-coca-500'
                : 'text-gray-500 hover:text-gray-900'
            }`}
          >
            Tabela
          </button>
          <button
            onClick={() => setActiveTab('recorrente')}
            className={`px-6 py-3 text-sm font-medium transition-all ${
              activeTab === 'recorrente'
                ? 'text-coca-500 border-b-2 border-coca-500'
                : 'text-gray-500 hover:text-gray-900'
            }`}
          >
            Home Office Recorrente
          </button>
          <button
            onClick={() => setActiveTab('especifico')}
            className={`px-6 py-3 text-sm font-medium transition-all ${
              activeTab === 'especifico'
                ? 'text-coca-500 border-b-2 border-coca-500'
                : 'text-gray-500 hover:text-gray-900'
            }`}
          >
            Home Office Específico
          </button>
          <button
            onClick={() => setActiveTab('ferias')}
            className={`px-6 py-3 text-sm font-medium transition-all ${
              activeTab === 'ferias'
                ? 'text-coca-500 border-b-2 border-coca-500'
                : 'text-gray-500 hover:text-gray-900'
            }`}
          >
            Férias
          </button>
        </div>
      </div>

      {/* Formulário Recorrente */}
      {activeTab === 'recorrente' && (
        <>
          <div className="border border-gray-200 rounded p-6">
            <form onSubmit={handleSubmitRecorrente} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="pessoa-recorrente" className="block text-sm font-medium text-gray-700 mb-1.5">
                    Pessoa *
                  </label>
                  <select
                    id="pessoa-recorrente"
                    value={selectedPessoa}
                    onChange={(e) => setSelectedPessoa(e.target.value ? parseInt(e.target.value) : '')}
                    required
                    className="w-full px-4 py-2.5 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-coca-500 focus:border-transparent"
                  >
                    <option value="">Selecione uma pessoa</option>
                    {pessoas.map((pessoa) => (
                      <option key={pessoa.id} value={pessoa.id}>
                        {pessoa.nome}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="dia-semana" className="block text-sm font-medium text-gray-700 mb-1.5">
                    Dia da Semana *
                  </label>
                  <select
                    id="dia-semana"
                    value={selectedDiaSemana}
                    onChange={(e) => setSelectedDiaSemana(e.target.value ? parseInt(e.target.value) : '')}
                    required
                    className="w-full px-4 py-2.5 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-coca-500 focus:border-transparent"
                  >
                    <option value="">Selecione um dia</option>
                    {diasSemana.map((dia) => (
                      <option key={dia.valor} value={dia.valor}>
                        {dia.nome}
                      </option>
                    ))}
                  </select>
                </div>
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
                disabled={!selectedPessoa || !selectedDiaSemana}
                className="bg-coca-500 text-white py-2.5 px-6 rounded font-medium hover:bg-coca-600 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
              >
                <Plus className="w-4 h-4" />
                Adicionar
              </button>
            </form>
          </div>

          {/* Lista de home office recorrente */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Home Office Recorrente ({homeOfficeRecorrente.length})
            </h3>

            {homeOfficeRecorrente.length === 0 ? (
              <div className="text-center py-12 text-gray-500">
                <Calendar className="w-12 h-12 mx-auto mb-2 opacity-50" />
                <p>Nenhum home office recorrente cadastrado ainda.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {Object.entries(homeOfficeRecorrentePorPessoa).map(([pessoaId, itens]) => (
                  <div
                    key={pessoaId}
                    className="border border-gray-200 rounded p-4"
                  >
                    <h4 className="font-medium text-gray-900 mb-3">
                      {getPessoaNome(parseInt(pessoaId))}
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {itens.map((item) => {
                        const diaSemana = diasSemana.find(d => d.valor === item.dia_semana);
                        return (
                          <div
                            key={item.id}
                            className="bg-coca-50 border border-coca-200 rounded px-3 py-1.5 flex items-center gap-2 text-sm"
                          >
                            <span className="text-gray-700">
                              Toda {diaSemana?.nome.toLowerCase()}
                            </span>
                            <button
                              onClick={() => handleDeleteRecorrente(item.id)}
                              className="text-gray-400 hover:text-red-600 transition-colors"
                              title="Remover"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}

      {/* Formulário Data Específica */}
      {activeTab === 'especifico' && (
        <>
          <div className="border border-gray-200 rounded p-6">
            <form onSubmit={handleSubmitEspecifico} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="pessoa-especifico" className="block text-sm font-medium text-gray-700 mb-1.5">
                    Pessoa *
                  </label>
                  <select
                    id="pessoa-especifico"
                    value={selectedPessoa}
                    onChange={(e) => setSelectedPessoa(e.target.value ? parseInt(e.target.value) : '')}
                    required
                    className="w-full px-4 py-2.5 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-coca-500 focus:border-transparent"
                  >
                    <option value="">Selecione uma pessoa</option>
                    {pessoas.map((pessoa) => (
                      <option key={pessoa.id} value={pessoa.id}>
                        {pessoa.nome}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="data" className="block text-sm font-medium text-gray-700 mb-1.5">
                    Data * (apenas dias úteis)
                  </label>
                  <input
                    type="date"
                    id="data"
                    value={data}
                    onChange={(e) => {
                      const novaData = e.target.value;
                      if (novaData) {
                        try {
                          const dataSelecionada = parse(novaData, 'yyyy-MM-dd', new Date());
                          if (isWeekend(dataSelecionada)) {
                            setMessage({ 
                              type: 'error', 
                              text: 'Por favor, selecione um dia útil (segunda a sexta). Sábados e domingos não são permitidos.' 
                            });
                            return;
                          }
                          setMessage(null);
                          setData(novaData);
                        } catch {
                          setData(novaData);
                        }
                      } else {
                        setData(novaData);
                      }
                    }}
                    required
                    className="w-full px-4 py-2.5 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-coca-500 focus:border-transparent"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Apenas dias úteis (segunda a sexta-feira)
                  </p>
                </div>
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
                disabled={!selectedPessoa}
                className="bg-coca-500 text-white py-2.5 px-6 rounded font-medium hover:bg-coca-600 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
              >
                <Plus className="w-4 h-4" />
                Adicionar
              </button>
            </form>
          </div>

          {/* Lista de dias específicos */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Dias Específicos ({diasHomeOffice.length})
            </h3>

            {loading ? (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-6 w-6 border-2 border-coca-500 border-t-transparent mx-auto"></div>
              </div>
            ) : diasHomeOffice.length === 0 ? (
              <div className="text-center py-12 text-gray-500">
                <p>Nenhum dia específico cadastrado ainda.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {Object.entries(diasPorPessoa).map(([pessoaId, dias]) => (
                  <div
                    key={pessoaId}
                    className="border border-gray-200 rounded p-4"
                  >
                    <h4 className="font-medium text-gray-900 mb-3">
                      {getPessoaNome(parseInt(pessoaId))}
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {dias
                        .sort((a, b) => new Date(b.data).getTime() - new Date(a.data).getTime())
                        .map((dia) => {
                          const dataDia = new Date(dia.data);
                          const isFimSemana = isWeekend(dataDia);
                          return (
                            <div
                              key={dia.id}
                              className={`rounded px-3 py-1.5 flex items-center gap-2 text-sm ${
                                isFimSemana
                                  ? 'bg-yellow-50 border border-yellow-300 text-yellow-800'
                                  : 'bg-gray-50 border border-gray-200 text-gray-700'
                              }`}
                            >
                              <span>
                                {format(dataDia, 'dd/MM/yyyy')}
                                {isFimSemana && ' (fim de semana)'}
                              </span>
                              <button
                                onClick={() => handleDelete(dia.id)}
                                className="text-gray-400 hover:text-red-600 transition-colors"
                                title="Remover"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </div>
                          );
                        })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}

      {/* Tab Férias */}
      {activeTab === 'ferias' && (
        <>
          <div className="border border-gray-200 rounded p-6">
            <form onSubmit={handleSubmitFerias} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="pessoa-ferias" className="block text-sm font-medium text-gray-700 mb-1.5">
                    Pessoa *
                  </label>
                  <select
                    id="pessoa-ferias"
                    value={selectedPessoa}
                    onChange={(e) => setSelectedPessoa(e.target.value ? parseInt(e.target.value) : '')}
                    required
                    className="w-full px-4 py-2.5 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-coca-500 focus:border-transparent"
                  >
                    <option value="">Selecione uma pessoa</option>
                    {pessoas.map((pessoa) => (
                      <option key={pessoa.id} value={pessoa.id}>
                        {pessoa.nome}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="data-ferias" className="block text-sm font-medium text-gray-700 mb-1.5">
                    Data *
                  </label>
                  <input
                    type="date"
                    id="data-ferias"
                    value={dataFerias}
                    onChange={(e) => setDataFerias(e.target.value)}
                    required
                    className="w-full px-4 py-2.5 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-coca-500 focus:border-transparent"
                  />
                </div>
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
                disabled={!selectedPessoa}
                className="bg-coca-500 text-white py-2.5 px-6 rounded font-medium hover:bg-coca-600 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
              >
                <Plus className="w-4 h-4" />
                Adicionar Férias
              </button>
            </form>
          </div>

          {/* Lista de férias */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Férias Cadastradas ({ferias.length})
            </h3>

            {ferias.length === 0 ? (
              <div className="text-center py-12 text-gray-500">
                <Calendar className="w-12 h-12 mx-auto mb-2 opacity-50" />
                <p>Nenhuma férias cadastrada ainda.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {Object.entries(
                  ferias.reduce((acc, feria) => {
                    if (!acc[feria.pessoa_id]) {
                      acc[feria.pessoa_id] = [];
                    }
                    acc[feria.pessoa_id].push(feria);
                    return acc;
                  }, {} as Record<number, typeof ferias>)
                ).map(([pessoaId, feriasPessoa]) => (
                  <div
                    key={pessoaId}
                    className="border border-gray-200 rounded p-4"
                  >
                    <h4 className="font-medium text-gray-900 mb-3">
                      {getPessoaNome(parseInt(pessoaId))}
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {feriasPessoa
                        .sort((a, b) => new Date(a.data).getTime() - new Date(b.data).getTime())
                        .map((feria) => (
                          <div
                            key={feria.id}
                            className="bg-red-50 border border-red-200 text-red-800 rounded px-3 py-1.5 flex items-center gap-2 text-sm"
                          >
                            <span>{format(new Date(feria.data), 'dd/MM/yyyy')}</span>
                            <button
                              onClick={() => handleDeleteFerias(feria.id)}
                              className="text-red-400 hover:text-red-600 transition-colors"
                              title="Remover"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}

      {/* Tab Tabela */}
      {activeTab === 'tabela' && (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr className="bg-gray-50">
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-b">Pessoa</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-b">Home Office Recorrente</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-b">Home Office Específico</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-b">Férias</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {pessoas.filter(p => p.ativo).map((pessoa) => {
                const hoRecorrente = homeOfficeRecorrentePorPessoa[pessoa.id] || [];
                const diasEspecificos = diasPorPessoa[pessoa.id] || [];
                const feriasPessoa = ferias.filter(f => f.pessoa_id === pessoa.id);
                
                return (
                  <tr key={pessoa.id}>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">{pessoa.nome}</div>
                      {pessoa.setor && <div className="text-sm text-gray-500">{pessoa.setor}</div>}
                    </td>
                    <td className="px-6 py-4">
                      {hoRecorrente.length > 0 ? (
                        <div className="flex flex-wrap gap-1">
                          {hoRecorrente.map((ho) => {
                            const diaNome = diasSemana.find(d => d.valor === ho.dia_semana)?.nome || '';
                            return (
                              <span key={ho.id} className="inline-flex items-center px-2 py-1 rounded text-xs font-medium bg-blue-100 text-blue-800">
                                {diaNome}
                              </span>
                            );
                          })}
                        </div>
                      ) : (
                        <span className="text-sm text-gray-400">-</span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      {diasEspecificos.length > 0 ? (
                        <div className="flex flex-wrap gap-1">
                          {diasEspecificos.slice(0, 5).map((dia) => (
                            <span key={dia.id} className="inline-flex items-center px-2 py-1 rounded text-xs font-medium bg-green-100 text-green-800">
                              {format(new Date(dia.data), 'dd/MM')}
                            </span>
                          ))}
                          {diasEspecificos.length > 5 && (
                            <span className="text-xs text-gray-500">+{diasEspecificos.length - 5}</span>
                          )}
                        </div>
                      ) : (
                        <span className="text-sm text-gray-400">-</span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      {feriasPessoa.length > 0 ? (
                        <div className="flex flex-wrap gap-1">
                          {feriasPessoa.slice(0, 5).map((feria) => (
                            <span key={feria.id} className="inline-flex items-center px-2 py-1 rounded text-xs font-medium bg-red-100 text-red-800">
                              {format(new Date(feria.data), 'dd/MM')}
                            </span>
                          ))}
                          {feriasPessoa.length > 5 && (
                            <span className="text-xs text-gray-500">+{feriasPessoa.length - 5}</span>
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
      )}
    </div>
  );
}
