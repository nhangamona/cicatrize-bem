import Constants from 'expo-constants';
import type {
  AlertaClinico,
  Cirurgia,
  Etapa,
  LocalAtendimento,
  Medico,
  MedicoDashboardResponse,
  Mensagem,
  Paciente,
  PacienteDashboardResponse,
  VideoEducativo,
} from '../types';

const DEFAULT_API_URL =
  process.env.EXPO_PUBLIC_API_URL ||
  (Constants.expoConfig?.extra?.apiUrl as string | undefined) ||
  'https://cicatrizebem.pythonanywhere.com';

export const API_BASE_URL = DEFAULT_API_URL.replace(/\/$/, '');

let currentToken: string | null = null;

export function setApiToken(token: string | null) {
  currentToken = token;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(
  path: string,
  options: {
    method?: 'GET' | 'POST';
    body?: Record<string, unknown> | FormData;
    isFormData?: boolean;
  } = {}
): Promise<T> {
  const { method = 'GET', body, isFormData = false } = options;
  const headers: Record<string, string> = {
    Accept: 'application/json',
  };
  if (currentToken) {
    headers.Authorization = `Bearer ${currentToken}`;
  }
  if (body && !isFormData) {
    headers['Content-Type'] = 'application/json';
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body ? (isFormData ? (body as FormData) : JSON.stringify(body)) : undefined,
    });
  } catch {
    throw new ApiError(
      'Não foi possível conectar ao servidor. Verifique sua conexão com a internet e tente novamente.',
      0
    );
  }

  let data: any = {};
  try {
    data = await response.json();
  } catch {
    data = {};
  }

  if (!response.ok) {
    throw new ApiError(
      data?.error || 'Ocorreu um erro ao se comunicar com o servidor.',
      response.status
    );
  }

  return data as T;
}

export const api = {
  // Auth & Public
  login: (cpf: string, senha: string) =>
    request<{ token: string; tipo: 'paciente' | 'medico'; usuario: Paciente | Medico }>(
      '/api/auth/login/',
      { method: 'POST', body: { cpf, senha } }
    ),

  me: () =>
    request<{ tipo: 'paciente' | 'medico'; usuario: Paciente | Medico }>('/api/auth/me/'),

  locais: () => request<{ locais: LocalAtendimento[] }>('/api/locais/'),

  cadastroMedico: (payload: {
    nome_completo: string;
    cpf: string;
    email: string;
    data_nascimento: string;
    crm: string;
    uf_crm: string;
    tipo_perfil: 'residente' | 'staff';
    senha: string;
    locais_atendimento: string[];
  }) =>
    request<{ message: string; medico: Medico }>('/api/auth/cadastro-medico/', {
      method: 'POST',
      body: payload,
    }),

  // Paciente
  aceitarTermo: () =>
    request<{ message: string; usuario: Paciente }>('/api/paciente/termo/', { method: 'POST' }),

  pacienteDashboard: () => request<PacienteDashboardResponse>('/api/paciente/dashboard/'),

  pacienteEnviarEtapa: (etapaId: string, formData: FormData) =>
    request<{ message: string; etapa: Etapa }>(`/api/paciente/etapas/${etapaId}/enviar/`, {
      method: 'POST',
      body: formData,
      isFormData: true,
    }),

  pacienteVideos: (categoria = 'todos') =>
    request<{ videos: VideoEducativo[] }>(
      `/api/paciente/videos/?categoria=${encodeURIComponent(categoria)}`
    ),

  pacienteMensagens: () =>
    request<{ cirurgia: Cirurgia | null; mensagens: Mensagem[] }>('/api/paciente/mensagens/'),

  pacienteEnviarMensagem: (payload: { conteudo: string; is_emergencia?: boolean }) =>
    request<{ mensagem: Mensagem }>('/api/paciente/mensagens/', {
      method: 'POST',
      body: payload,
    }),

  // Médico
  medicoDashboard: (busca = '', ordem = 'data_cirurgia') =>
    request<MedicoDashboardResponse>(
      `/api/medico/dashboard/?busca=${encodeURIComponent(busca)}&ordem=${encodeURIComponent(ordem)}`
    ),

  medicoAvaliacao: (etapaId: string) =>
    request<{
      etapa: Etapa;
      cirurgia: Cirurgia;
      paciente: Paciente;
      ultima_mensagem: Mensagem | null;
      alertas: { id: string; tipo: string; tipo_display: string; status: string }[];
    }>(`/api/medico/avaliacao/${etapaId}/`),

  medicoEnviarAvaliacao: (
    etapaId: string,
    payload: { resposta: string; classificacao_cicatrizacao: 'favoravel' | 'atencao' | 'complicacao' }
  ) =>
    request<{ message: string; etapa: Etapa }>(`/api/medico/avaliacao/${etapaId}/`, {
      method: 'POST',
      body: payload,
    }),

  medicoAlertas: () => request<{ alertas: AlertaClinico[] }>('/api/medico/alertas/'),

  medicoResolverAlerta: (alertaId: string) =>
    request<{ message: string }>(`/api/medico/alertas/${alertaId}/resolver/`, { method: 'POST' }),

  medicoPacientes: (busca = '') =>
    request<{ pacientes: Paciente[] }>(
      `/api/medico/pacientes/?busca=${encodeURIComponent(busca)}`
    ),

  medicoCriarPaciente: (payload: {
    nome_completo: string;
    cpf: string;
    cartao_sus?: string;
    email?: string;
    data_nascimento: string;
    cep: string;
    endereco: string;
    municipio: string;
    telefone: string;
    servico_atendimento?: string;
  }) =>
    request<{ message: string; senha_gerada: string; paciente: Paciente }>(
      '/api/medico/pacientes/',
      { method: 'POST', body: payload }
    ),

  medicoPacienteHistorico: (pacienteId: string) =>
    request<{ paciente: Paciente; cirurgias: Cirurgia[] }>(
      `/api/medico/pacientes/${pacienteId}/`
    ),

  medicoCriarCirurgia: (payload: {
    paciente_id: string;
    tipo_cirurgia: string;
    localizacao_lesao?: string;
    local_atendimento_id?: string;
    data_cirurgia: string;
  }) =>
    request<{ message: string; cirurgia: Cirurgia }>('/api/medico/cirurgias/', {
      method: 'POST',
      body: payload,
    }),

  medicoDarAlta: (cirurgiaId: string) =>
    request<{ message: string }>(`/api/medico/cirurgias/${cirurgiaId}/alta/`, { method: 'POST' }),

  medicoArquivar: (cirurgiaId: string) =>
    request<{ message: string }>(`/api/medico/cirurgias/${cirurgiaId}/arquivar/`, {
      method: 'POST',
    }),

  medicoMensagens: () =>
    request<{ conversas: { cirurgia: Cirurgia; ultima_mensagem: Mensagem | null }[] }>(
      '/api/medico/mensagens/'
    ),

  medicoChat: (cirurgiaId: string) =>
    request<{ cirurgia: Cirurgia; paciente: Paciente; mensagens: Mensagem[] }>(
      `/api/medico/mensagens/${cirurgiaId}/`
    ),

  medicoEnviarMensagem: (cirurgiaId: string, conteudo: string) =>
    request<{ mensagem: Mensagem }>(`/api/medico/mensagens/${cirurgiaId}/`, {
      method: 'POST',
      body: { conteudo },
    }),
};
