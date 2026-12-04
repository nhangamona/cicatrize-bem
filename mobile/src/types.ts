export interface LocalAtendimento {
  id: string;
  nome: string;
  municipio: string;
  uf: string;
}

export interface Paciente {
  id: string;
  nome_completo: string;
  cpf: string;
  cartao_sus: string;
  email: string;
  data_nascimento: string | null;
  idade: number | null;
  cep: string;
  endereco: string;
  municipio: string;
  telefone: string;
  servico_atendimento: LocalAtendimento | null;
  termo_aceito: boolean;
  termo_aceito_em: string | null;
}

export interface Medico {
  id: string;
  nome_completo: string;
  cpf: string;
  email: string;
  data_nascimento: string | null;
  crm: string;
  uf_crm: string;
  tipo_perfil: 'residente' | 'staff';
  tipo_perfil_display: string;
  is_active: boolean;
  locais_atendimento: LocalAtendimento[];
}

export interface FotoEnvio {
  id: string;
  url: string | null;
  data_envio: string;
}

export interface Anamnese {
  id: string;
  tem_dor: boolean;
  intensidade_dor: number;
  evolucao_dor: string;
  evolucao_dor_display: string;
  ferida_sangrando: boolean;
  secrecao_pus: boolean;
  inchaco: boolean;
  hematoma: boolean;
  ponto_solto_ferida_abriu: boolean;
  febre_calafrios: boolean;
  conseguiu_curativo: boolean;
  percepcao_geral: string;
  percepcao_geral_display: string;
  mensagem_opcional: string;
  respondido_em: string | null;
}

export interface Etapa {
  id: string;
  dia_pos_operatorio: number;
  label: string;
  data_prevista: string;
  data_liberacao: string;
  horario_lembrete: string;
  status: 'bloqueado' | 'pendente' | 'atrasado' | 'concluido';
  dias_diff: number;
  data_envio_real: string | null;
  parecer_medico: string;
  classificacao_cicatrizacao: '' | 'favoravel' | 'atencao' | 'complicacao';
  classificacao_display: string;
  avaliado_por: string | null;
  avaliado_em: string | null;
  fotos: FotoEnvio[];
  anamnese: Anamnese | null;
}

export interface Cirurgia {
  id: string;
  paciente_id: string;
  paciente_nome: string;
  paciente_municipio: string;
  medico_id: string | null;
  medico_nome: string;
  tipo_cirurgia: string;
  localizacao_lesao: string;
  local_atendimento: LocalAtendimento | null;
  data_cirurgia: string;
  status: 'a_ser_avaliado' | 'em_acompanhamento' | 'alta' | 'arquivado';
  status_display: string;
  data_alta: string | null;
  status_label?: string;
  status_tipo?: 'em_dia' | 'atrasado';
  etapa_pendente_id?: string | null;
  etapa_pendente_label?: string | null;
  etapas?: Etapa[];
}

export interface Mensagem {
  id: string;
  remetente_tipo: 'paciente' | 'medico';
  remetente_id: string;
  conteudo: string;
  anexo_url: string | null;
  is_emergencia: boolean;
  enviado_em: string;
  lida: boolean;
}

export interface VideoEducativo {
  id: string;
  titulo: string;
  descricao: string;
  categoria: 'curativos' | 'cuidados' | 'complicacoes' | 'outros';
  categoria_display: string;
  url_video: string;
  thumbnail_url: string;
  duracao_segundos: number;
  duracao_formatada: string;
}

export interface AlertaClinico {
  id: string;
  tipo: string;
  tipo_display: string;
  status: string;
  criado_em: string;
  etapa_id: string;
  etapa_label: string;
  cirurgia_id: string;
  tipo_cirurgia: string;
  paciente_id: string;
  paciente_nome: string;
  paciente_telefone: string;
}

export interface PacienteDashboardResponse {
  paciente: Paciente;
  cirurgia: Cirurgia | null;
  proxima_etapa: Etapa | null;
  dias_restantes: number | null;
  etapas: Etapa[];
  notificacoes_count: number;
}

export interface MedicoDashboardResponse {
  medico: Medico;
  a_ser_avaliados: Cirurgia[];
  em_acompanhamento: Cirurgia[];
  altas: Cirurgia[];
  totais: {
    a_avaliar: number;
    em_acompanhamento: number;
    altas: number;
  };
  notificacoes_count: number;
  alertas_count: number;
}
