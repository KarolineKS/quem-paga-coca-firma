export interface Pessoa {
  id: number;
  nome: string;
  setor?: string;
  data_nascimento?: string; // YYYY-MM-DD
  ativo: boolean;
  created_at: string;
}

export interface DiaHomeOffice {
  id: number;
  pessoa_id: number;
  data: string; // YYYY-MM-DD
  created_at: string;
}

export interface PessoaComDiasHome extends Pessoa {
  dias_home_office: DiaHomeOffice[];
  total_dias_home: number;
}

export interface QuemPagaCoca {
  pessoa: Pessoa;
  dias_presente: number;
  total_dias: number;
  porcentagem_presente: number;
  deve_pagar: boolean;
  ordem_rotacao?: number;
}

export interface OrdemRotacao {
  id: number;
  pessoa_id: number;
  ordem: number;
  created_at: string;
}

export interface Ferias {
  id: number;
  pessoa_id: number;
  data: string; // YYYY-MM-DD
  created_at: string;
}

export interface HomeOfficeRecorrente {
  id: number;
  pessoa_id: number;
  dia_semana: number; // 0 = domingo, 1 = segunda, ..., 6 = sábado
  created_at: string;
}
