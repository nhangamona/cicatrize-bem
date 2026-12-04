import json
import random
import re
import string
from datetime import date
from functools import wraps

from django.conf import settings
from django.contrib.auth.hashers import check_password, make_password
from django.contrib.auth.models import User
from django.core.mail import send_mail
from django.core.signing import BadSignature, SignatureExpired, TimestampSigner
from django.db.models import Q
from django.http import JsonResponse
from django.shortcuts import get_object_or_404
from django.utils import timezone
from django.views.decorators.csrf import csrf_exempt

from .models import (
    Alerta,
    Anamnese,
    Cirurgia,
    EnvioFoto,
    EtapaAcompanhamento,
    LocalAtendimento,
    Medico,
    Mensagem,
    Notificacao,
    Paciente,
    VideoEducativo,
)
from .views import gerar_etapas_protocolo, processar_alertas_clinicos

API_TOKEN_SALT = 'cicatrize-bem-mobile-api-v1'
API_TOKEN_MAX_AGE = 60 * 60 * 24 * 30  # 30 dias
signer = TimestampSigner(salt=API_TOKEN_SALT)


# ==========================================
# Helpers de Token, CORS e Serialização
# ==========================================

def _add_cors_headers(response):
    response['Access-Control-Allow-Origin'] = '*'
    response['Access-Control-Allow-Headers'] = 'Authorization, Content-Type, Accept'
    response['Access-Control-Allow-Methods'] = 'GET, POST, PUT, PATCH, DELETE, OPTIONS'
    return response


def api_json(data, status=200):
    return _add_cors_headers(JsonResponse(data, status=status, safe=False))


def api_endpoint(methods=('GET',)):
    def decorator(view_func):
        @csrf_exempt
        @wraps(view_func)
        def wrapper(request, *args, **kwargs):
            if request.method == 'OPTIONS':
                return api_json({}, status=200)
            if request.method not in methods:
                return api_json({'error': 'Método não permitido.'}, status=405)
            return view_func(request, *args, **kwargs)
        return wrapper
    return decorator


def create_api_token(tipo, usuario_id):
    return signer.sign(f"{tipo}:{usuario_id}")


def authenticate_request(request):
    auth_header = request.headers.get('Authorization', '')
    if not auth_header.startswith('Bearer '):
        return None, None
    token = auth_header[7:].strip()
    if not token:
        return None, None
    try:
        raw = signer.unsign(token, max_age=API_TOKEN_MAX_AGE)
        tipo, usuario_id = raw.split(':', 1)
    except (BadSignature, SignatureExpired, ValueError):
        return None, None

    if tipo == 'paciente':
        usuario = Paciente.objects.select_related('servico_atendimento').filter(id=usuario_id).first()
        return ('paciente', usuario) if usuario else (None, None)
    if tipo == 'medico':
        usuario = Medico.objects.prefetch_related('locais_atendimento').filter(id=usuario_id).first()
        return ('medico', usuario) if usuario else (None, None)
    return None, None


def api_auth_required(expected_tipo=None):
    def decorator(view_func):
        @wraps(view_func)
        def wrapper(request, *args, **kwargs):
            tipo, usuario = authenticate_request(request)
            if not usuario:
                return api_json({'error': 'Sessão expirada ou não autenticada. Faça login novamente.'}, status=401)
            if expected_tipo and tipo != expected_tipo:
                return api_json({'error': 'Acesso não autorizado para este perfil.'}, status=403)
            request.api_tipo = tipo
            request.api_usuario = usuario
            return view_func(request, *args, **kwargs)
        return wrapper
    return decorator


def parse_json_body(request):
    if not request.body:
        return {}
    try:
        return json.loads(request.body.decode('utf-8'))
    except (json.JSONDecodeError, UnicodeDecodeError):
        return {}


def parse_bool(value, default=False):
    if isinstance(value, bool):
        return value
    if value is None:
        return default
    return str(value).strip().lower() in ('1', 'true', 'yes', 'sim', 'on')


def build_abs_url(request, relative_url):
    if not relative_url:
        return None
    if relative_url.startswith('http://') or relative_url.startswith('https://'):
        return relative_url
    return request.build_absolute_uri(relative_url)


def serialize_local(local):
    if not local:
        return None
    return {
        'id': str(local.id),
        'nome': local.nome,
        'municipio': local.municipio,
        'uf': local.uf,
    }


def serialize_paciente(p):
    idade = None
    if p.data_nascimento:
        hoje = date.today()
        idade = hoje.year - p.data_nascimento.year - (
            (hoje.month, hoje.day) < (p.data_nascimento.month, p.data_nascimento.day)
        )
    return {
        'id': str(p.id),
        'nome_completo': p.nome_completo,
        'cpf': p.cpf,
        'cartao_sus': p.cartao_sus or '',
        'email': p.email or '',
        'data_nascimento': p.data_nascimento.isoformat() if p.data_nascimento else None,
        'idade': idade,
        'cep': p.cep,
        'endereco': p.endereco,
        'municipio': p.municipio,
        'telefone': p.telefone,
        'servico_atendimento': serialize_local(p.servico_atendimento),
        'termo_aceito': p.termo_aceito,
        'termo_aceito_em': p.termo_aceito_em.isoformat() if p.termo_aceito_em else None,
    }


def serialize_medico(m):
    return {
        'id': str(m.id),
        'nome_completo': m.nome_completo,
        'cpf': m.cpf,
        'email': m.email,
        'data_nascimento': m.data_nascimento.isoformat() if m.data_nascimento else None,
        'crm': m.crm,
        'uf_crm': m.uf_crm,
        'tipo_perfil': m.tipo_perfil,
        'tipo_perfil_display': m.get_tipo_perfil_display(),
        'is_active': m.is_active,
        'locais_atendimento': [serialize_local(loc) for loc in m.locais_atendimento.all()],
    }


def serialize_anamnese(anamnese):
    if not anamnese:
        return None
    return {
        'id': str(anamnese.id),
        'tem_dor': anamnese.tem_dor,
        'intensidade_dor': anamnese.intensidade_dor,
        'evolucao_dor': anamnese.evolucao_dor or '',
        'evolucao_dor_display': anamnese.get_evolucao_dor_display() if anamnese.evolucao_dor else '',
        'ferida_sangrando': anamnese.ferida_sangrando,
        'secrecao_pus': anamnese.secrecao_pus,
        'inchaco': anamnese.inchaco,
        'hematoma': anamnese.hematoma,
        'ponto_solto_ferida_abriu': anamnese.ponto_solto_ferida_abriu,
        'febre_calafrios': anamnese.febre_calafrios,
        'conseguiu_curativo': anamnese.conseguiu_curativo,
        'percepcao_geral': anamnese.percepcao_geral or '',
        'percepcao_geral_display': anamnese.get_percepcao_geral_display() if anamnese.percepcao_geral else '',
        'mensagem_opcional': anamnese.mensagem_opcional or '',
        'respondido_em': anamnese.respondido_em.isoformat() if anamnese.respondido_em else None,
    }


def serialize_etapa(request, etapa, include_details=True):
    hoje = date.today()
    dias_diff = (etapa.data_prevista - hoje).days
    status = etapa.status
    if status != 'concluido':
        if etapa.data_liberacao <= hoje:
            status = 'pendente'
        else:
            status = 'bloqueado'

    fotos = []
    anamnese_data = None
    if include_details:
        for f in etapa.fotos.all().order_by('-data_envio'):
            fotos.append({
                'id': str(f.id),
                'url': build_abs_url(request, f.get_foto_url()),
                'data_envio': f.data_envio.isoformat(),
            })
        anamnese_obj = getattr(etapa, 'anamnese', None)
        anamnese_data = serialize_anamnese(anamnese_obj)

    return {
        'id': str(etapa.id),
        'dia_pos_operatorio': etapa.dia_pos_operatorio,
        'label': f"D{etapa.dia_pos_operatorio}",
        'data_prevista': etapa.data_prevista.isoformat(),
        'data_liberacao': etapa.data_liberacao.isoformat(),
        'horario_lembrete': etapa.horario_lembrete.strftime('%H:%M') if etapa.horario_lembrete else '08:00',
        'status': status,
        'dias_diff': dias_diff,
        'data_envio_real': etapa.data_envio_real.isoformat() if etapa.data_envio_real else None,
        'parecer_medico': etapa.parecer_medico or '',
        'classificacao_cicatrizacao': etapa.classificacao_cicatrizacao or '',
        'classificacao_display': etapa.get_classificacao_cicatrizacao_display() if etapa.classificacao_cicatrizacao else '',
        'avaliado_por': etapa.avaliado_por.nome_completo if etapa.avaliado_por else None,
        'avaliado_em': etapa.avaliado_em.isoformat() if etapa.avaliado_em else None,
        'fotos': fotos,
        'anamnese': anamnese_data,
    }


def serialize_cirurgia(cirurgia):
    return {
        'id': str(cirurgia.id),
        'paciente_id': str(cirurgia.paciente_id),
        'paciente_nome': cirurgia.paciente.nome_completo,
        'paciente_municipio': cirurgia.paciente.municipio,
        'medico_id': str(cirurgia.medico_id) if cirurgia.medico_id else None,
        'medico_nome': cirurgia.medico.nome_completo if cirurgia.medico else 'Equipe Dermatologia',
        'tipo_cirurgia': cirurgia.tipo_cirurgia,
        'localizacao_lesao': cirurgia.localizacao_lesao or '',
        'local_atendimento': serialize_local(cirurgia.local_atendimento),
        'data_cirurgia': cirurgia.data_cirurgia.isoformat(),
        'status': cirurgia.status,
        'status_display': cirurgia.get_status_display(),
        'data_alta': cirurgia.data_alta.isoformat() if cirurgia.data_alta else None,
    }


def serialize_mensagem(request, msg):
    anexo = None
    if msg.anexo_arquivo:
        anexo = build_abs_url(request, msg.anexo_arquivo.url)
    elif msg.anexo_url:
        anexo = msg.anexo_url
    return {
        'id': str(msg.id),
        'remetente_tipo': msg.remetente_tipo,
        'remetente_id': str(msg.remetente_id),
        'conteudo': msg.conteudo,
        'anexo_url': anexo,
        'is_emergencia': msg.is_emergencia,
        'enviado_em': msg.enviado_em.isoformat(),
        'lida': msg.lida,
    }


# ==========================================
# Auth & Public API
# ==========================================

@api_endpoint(methods=('POST',))
def api_login(request):
    data = parse_json_body(request)
    cpf_raw = str(data.get('cpf', '')).strip()
    cpf = re.sub(r'\D', '', cpf_raw)
    senha = str(data.get('senha', ''))

    if not cpf or not senha:
        return api_json({'error': 'Informe o CPF e a senha.'}, status=400)

    # Tenta Paciente
    paciente = Paciente.objects.select_related('servico_atendimento').filter(cpf=cpf).first()
    if paciente and check_password(senha, paciente.senha_hash):
        token = create_api_token('paciente', paciente.id)
        return api_json({
            'token': token,
            'tipo': 'paciente',
            'usuario': serialize_paciente(paciente),
        })

    # Tenta Médico
    medico = (
        Medico.objects.prefetch_related('locais_atendimento').filter(cpf=cpf).first()
        or Medico.objects.prefetch_related('locais_atendimento').filter(cpf=cpf_raw).first()
    )
    if medico:
        if not medico.is_active:
            return api_json(
                {'error': 'Seu cadastro precisa da aprovação do administrador para acessar o sistema.'},
                status=403,
            )
        if check_password(senha, medico.senha_hash) or senha == medico.senha_hash:
            token = create_api_token('medico', medico.id)
            return api_json({
                'token': token,
                'tipo': 'medico',
                'usuario': serialize_medico(medico),
            })

    return api_json({'error': 'CPF ou senha incorretos. Tente novamente.'}, status=401)


@api_endpoint(methods=('GET',))
@api_auth_required()
def api_me(request):
    if request.api_tipo == 'paciente':
        return api_json({'tipo': 'paciente', 'usuario': serialize_paciente(request.api_usuario)})
    return api_json({'tipo': 'medico', 'usuario': serialize_medico(request.api_usuario)})


@api_endpoint(methods=('GET',))
def api_locais(request):
    locais = LocalAtendimento.objects.all().order_by('nome')
    return api_json({'locais': [serialize_local(l) for l in locais]})


@api_endpoint(methods=('POST',))
def api_cadastro_medico(request):
    data = parse_json_body(request)
    nome = str(data.get('nome_completo', '')).strip()
    cpf = re.sub(r'\D', '', str(data.get('cpf', '')))
    email = str(data.get('email', '')).strip().lower()
    data_nascimento = str(data.get('data_nascimento', '')).strip()
    crm = str(data.get('crm', '')).strip()
    uf_crm = str(data.get('uf_crm', 'PA')).strip().upper()[:2]
    tipo_perfil = str(data.get('tipo_perfil', 'residente')).strip()
    senha = str(data.get('senha', ''))
    locais_ids = data.get('locais_atendimento', [])

    if not all([nome, cpf, email, data_nascimento, crm, senha]):
        return api_json({'error': 'Preencha todos os campos obrigatórios.'}, status=400)
    if len(cpf) != 11:
        return api_json({'error': 'CPF deve conter 11 dígitos.'}, status=400)
    if len(senha) < 6:
        return api_json({'error': 'A senha deve ter pelo menos 6 caracteres.'}, status=400)
    if tipo_perfil not in ('residente', 'staff'):
        return api_json({'error': 'Tipo de perfil inválido.'}, status=400)
    if Medico.objects.filter(cpf=cpf).exists():
        return api_json({'error': 'Já existe um médico cadastrado com este CPF.'}, status=400)
    if Medico.objects.filter(email=email).exists():
        return api_json({'error': 'Já existe um médico cadastrado com este e-mail.'}, status=400)

    try:
        dob = date.fromisoformat(data_nascimento)
    except ValueError:
        return api_json({'error': 'Data de nascimento inválida. Use AAAA-MM-DD.'}, status=400)

    medico = Medico.objects.create(
        nome_completo=nome,
        cpf=cpf,
        email=email,
        data_nascimento=dob,
        crm=crm,
        uf_crm=uf_crm,
        tipo_perfil=tipo_perfil,
        senha_hash=make_password(senha),
        is_active=False,
    )
    if locais_ids:
        medico.locais_atendimento.set(LocalAtendimento.objects.filter(id__in=locais_ids))

    admin_emails = list(User.objects.filter(is_superuser=True).exclude(email='').values_list('email', flat=True))
    if admin_emails:
        send_mail(
            '[Cicatrize Bem] Novo Médico Aguardando Aprovação',
            f"Novo cadastro médico via aplicativo:\n\nNome: {medico.nome_completo}\nCRM: {medico.crm}/{medico.uf_crm}\nE-mail: {medico.email}",
            getattr(settings, 'DEFAULT_FROM_EMAIL', 'nao-responda@cicatrizebem.com.br'),
            admin_emails,
            fail_silently=True,
        )

    return api_json({
        'message': 'Cadastro enviado com sucesso! Aguarde a aprovação do administrador para acessar o sistema.',
        'medico': serialize_medico(medico),
    }, status=201)


# ==========================================
# Portal do Paciente API
# ==========================================

@api_endpoint(methods=('POST',))
@api_auth_required('paciente')
def api_paciente_termo(request):
    paciente = request.api_usuario
    paciente.termo_aceito = True
    paciente.termo_aceito_em = timezone.now()
    paciente.save(update_fields=['termo_aceito', 'termo_aceito_em'])
    return api_json({
        'message': 'Termo aceito com sucesso.',
        'usuario': serialize_paciente(paciente),
    })


@api_endpoint(methods=('GET',))
@api_auth_required('paciente')
def api_paciente_dashboard(request):
    paciente = request.api_usuario
    cirurgia = (
        Cirurgia.objects.select_related('paciente', 'medico', 'local_atendimento')
        .filter(paciente=paciente)
        .exclude(status='arquivado')
        .order_by('-data_cirurgia')
        .first()
    )

    etapas_data = []
    proxima_etapa = None
    dias_restantes = None

    if cirurgia:
        todas_etapas = (
            cirurgia.etapas.all()
            .select_related('avaliado_por', 'anamnese')
            .prefetch_related('fotos')
            .order_by('dia_pos_operatorio')
        )
        for etapa in todas_etapas:
            e_dict = serialize_etapa(request, etapa, include_details=True)
            etapas_data.append(e_dict)
            if proxima_etapa is None and e_dict['status'] != 'concluido':
                proxima_etapa = e_dict
                dias_restantes = max(0, e_dict['dias_diff'])

    notificacoes_count = Notificacao.objects.filter(
        destinatario_tipo='paciente', destinatario_id=paciente.id, lida=False
    ).count()

    return api_json({
        'paciente': serialize_paciente(paciente),
        'cirurgia': serialize_cirurgia(cirurgia) if cirurgia else None,
        'proxima_etapa': proxima_etapa,
        'dias_restantes': dias_restantes,
        'etapas': etapas_data,
        'notificacoes_count': notificacoes_count,
    })


@api_endpoint(methods=('POST',))
@api_auth_required('paciente')
def api_paciente_enviar_etapa(request, etapa_id):
    paciente = request.api_usuario
    etapa = get_object_or_404(EtapaAcompanhamento, id=etapa_id, cirurgia__paciente=paciente)

    foto_file = request.FILES.get('foto')
    if not foto_file:
        return api_json({'error': 'Envie uma foto da ferida operatória.'}, status=400)

    post_data = request.POST
    try:
        intensidade_dor = max(0, min(10, int(post_data.get('intensidade_dor', 0))))
    except (ValueError, TypeError):
        intensidade_dor = 0

    evolucao_dor = post_data.get('evolucao_dor') or None
    if evolucao_dor not in ('melhorando', 'piorando'):
        evolucao_dor = None

    percepcao_geral = post_data.get('percepcao_geral') or 'igual'
    if percepcao_geral not in ('melhor', 'igual', 'pior'):
        percepcao_geral = 'igual'

    mensagem_opcional = str(post_data.get('mensagem_opcional', '')).strip()[:200]

    EnvioFoto.objects.create(etapa=etapa, imagem=foto_file, url_foto='')

    anamnese, _ = Anamnese.objects.update_or_create(
        etapa=etapa,
        defaults={
            'tem_dor': intensidade_dor > 0,
            'intensidade_dor': intensidade_dor,
            'evolucao_dor': evolucao_dor,
            'ferida_sangrando': parse_bool(post_data.get('ferida_sangrando')),
            'secrecao_pus': parse_bool(post_data.get('secrecao_pus')),
            'inchaco': parse_bool(post_data.get('inchaco')),
            'hematoma': parse_bool(post_data.get('hematoma')),
            'ponto_solto_ferida_abriu': parse_bool(post_data.get('ponto_solto_ferida_abriu')),
            'febre_calafrios': parse_bool(post_data.get('febre_calafrios')),
            'conseguiu_curativo': parse_bool(post_data.get('conseguiu_curativo'), default=True),
            'percepcao_geral': percepcao_geral,
            'mensagem_opcional': mensagem_opcional,
        },
    )

    etapa.status = 'concluido'
    etapa.data_envio_real = timezone.now()
    etapa.save(update_fields=['status', 'data_envio_real'])

    processar_alertas_clinicos(anamnese)

    if mensagem_opcional:
        Mensagem.objects.create(
            cirurgia=etapa.cirurgia,
            remetente_tipo='paciente',
            remetente_id=paciente.id,
            conteudo=mensagem_opcional,
        )

    return api_json({
        'message': f"Fotos e respostas do D{etapa.dia_pos_operatorio} enviadas com sucesso!",
        'etapa': serialize_etapa(request, etapa, include_details=True),
    }, status=201)


@api_endpoint(methods=('GET',))
@api_auth_required('paciente')
def api_paciente_videos(request):
    categoria = request.GET.get('categoria', 'todos')
    videos = VideoEducativo.objects.all()
    if categoria and categoria != 'todos':
        videos = videos.filter(categoria=categoria)

    return api_json({
        'videos': [
            {
                'id': str(v.id),
                'titulo': v.titulo,
                'descricao': v.descricao,
                'categoria': v.categoria,
                'categoria_display': v.get_categoria_display(),
                'url_video': v.url_video,
                'thumbnail_url': v.thumbnail_url or '',
                'duracao_segundos': v.duracao_segundos,
                'duracao_formatada': v.duracao_formatada,
            }
            for v in videos
        ]
    })


@api_endpoint(methods=('GET', 'POST'))
@api_auth_required('paciente')
def api_paciente_mensagens(request):
    paciente = request.api_usuario
    cirurgia = (
        Cirurgia.objects.select_related('paciente', 'medico', 'local_atendimento')
        .filter(paciente=paciente)
        .exclude(status='arquivado')
        .order_by('-data_cirurgia')
        .first()
    )

    if not cirurgia:
        return api_json({'cirurgia': None, 'mensagens': []})

    if request.method == 'POST':
        if request.content_type and 'multipart/form-data' in request.content_type:
            conteudo = str(request.POST.get('conteudo', '')).strip()
            arquivo = request.FILES.get('anexo')
            is_emergencia = parse_bool(request.POST.get('is_emergencia'))
        else:
            body = parse_json_body(request)
            conteudo = str(body.get('conteudo', '')).strip()
            arquivo = None
            is_emergencia = parse_bool(body.get('is_emergencia'))

        if not conteudo and not arquivo:
            return api_json({'error': 'Digite uma mensagem ou anexe uma imagem.'}, status=400)

        msg = Mensagem.objects.create(
            cirurgia=cirurgia,
            remetente_tipo='paciente',
            remetente_id=paciente.id,
            conteudo=conteudo or '(Arquivo anexado)',
            anexo_arquivo=arquivo,
            is_emergencia=is_emergencia,
        )
        if cirurgia.medico:
            Notificacao.objects.create(
                destinatario_tipo='medico',
                destinatario_id=cirurgia.medico.id,
                tipo='nova_mensagem',
                conteudo=f"Nova mensagem de {paciente.nome_completo}",
            )
        return api_json({'mensagem': serialize_mensagem(request, msg)}, status=201)

    mensagens = cirurgia.mensagens.all().order_by('enviado_em')
    return api_json({
        'cirurgia': serialize_cirurgia(cirurgia),
        'mensagens': [serialize_mensagem(request, m) for m in mensagens],
    })


# ==========================================
# Portal do Médico API
# ==========================================

@api_endpoint(methods=('GET',))
@api_auth_required('medico')
def api_medico_dashboard(request):
    medico = request.api_usuario
    busca = request.GET.get('busca', '').strip()
    ordem = request.GET.get('ordem', 'data_cirurgia')

    cirurgias = Cirurgia.objects.all().select_related('paciente', 'medico', 'local_atendimento').prefetch_related('etapas')
    if busca:
        cirurgias = cirurgias.filter(
            Q(paciente__nome_completo__icontains=busca)
            | Q(tipo_cirurgia__icontains=busca)
            | Q(paciente__municipio__icontains=busca)
        )

    if ordem == 'nome_paciente':
        cirurgias = cirurgias.order_by('paciente__nome_completo')
    elif ordem == 'nome_cirurgiao':
        cirurgias = cirurgias.order_by('medico__nome_completo')
    else:
        cirurgias = cirurgias.order_by('-data_cirurgia')

    a_ser_avaliados = []
    em_acompanhamento = []
    altas = []
    hoje = date.today()

    for c in cirurgias:
        if c.status == 'arquivado':
            continue
        etapa_recente = (
            c.etapas.filter(status='concluido', parecer_medico__isnull=True)
            .order_by('-dia_pos_operatorio')
            .first()
        )
        etapa_atrasada = c.etapas.filter(status='pendente', data_prevista__lt=hoje).first()
        if etapa_atrasada:
            dias_atraso = (hoje - etapa_atrasada.data_prevista).days
            status_label = f"Atrasado {dias_atraso} dia{'s' if dias_atraso > 1 else ''}"
            status_tipo = 'atrasado'
        else:
            status_label = 'Em dia'
            status_tipo = 'em_dia'

        item = serialize_cirurgia(c)
        item['status_label'] = status_label
        item['status_tipo'] = status_tipo
        item['etapa_pendente_id'] = str(etapa_recente.id) if etapa_recente else None
        item['etapa_pendente_label'] = f"D{etapa_recente.dia_pos_operatorio}" if etapa_recente else None

        if c.status == 'alta':
            altas.append(item)
        elif c.status == 'a_ser_avaliado' or etapa_recente:
            a_ser_avaliados.append(item)
        elif c.status == 'em_acompanhamento':
            em_acompanhamento.append(item)

    notificacoes_count = Notificacao.objects.filter(
        destinatario_tipo='medico', destinatario_id=medico.id, lida=False
    ).count()
    alertas_count = Alerta.objects.filter(status='pendente').count()

    return api_json({
        'medico': serialize_medico(medico),
        'a_ser_avaliados': a_ser_avaliados,
        'em_acompanhamento': em_acompanhamento,
        'altas': altas,
        'totais': {
            'a_avaliar': len(a_ser_avaliados),
            'em_acompanhamento': len(em_acompanhamento),
            'altas': len(altas),
        },
        'notificacoes_count': notificacoes_count,
        'alertas_count': alertas_count,
    })


@api_endpoint(methods=('GET', 'POST'))
@api_auth_required('medico')
def api_medico_avaliacao(request, etapa_id):
    medico = request.api_usuario
    etapa = get_object_or_404(
        EtapaAcompanhamento.objects.select_related(
            'cirurgia__paciente',
            'cirurgia__medico',
            'cirurgia__local_atendimento',
            'avaliado_por',
        ).prefetch_related('fotos', 'alertas'),
        id=etapa_id,
    )
    cirurgia = etapa.cirurgia
    paciente = cirurgia.paciente

    if request.method == 'POST':
        body = parse_json_body(request)
        resposta_texto = str(body.get('resposta', '')).strip()
        classificacao = str(body.get('classificacao_cicatrizacao', 'favoravel')).strip()
        if classificacao not in ('favoravel', 'atencao', 'complicacao'):
            classificacao = 'favoravel'
        if not resposta_texto:
            return api_json({'error': 'Escreva o parecer/orientação para o paciente.'}, status=400)

        etapa.parecer_medico = resposta_texto
        etapa.classificacao_cicatrizacao = classificacao
        etapa.avaliado_por = medico
        etapa.avaliado_em = timezone.now()
        etapa.save()

        Mensagem.objects.create(
            cirurgia=cirurgia,
            remetente_tipo='medico',
            remetente_id=medico.id,
            conteudo=resposta_texto,
        )
        Notificacao.objects.create(
            destinatario_tipo='paciente',
            destinatario_id=paciente.id,
            tipo='resposta_medico',
            conteudo=f"A equipe médica avaliou o seu D{etapa.dia_pos_operatorio}. Veja as orientações.",
        )
        etapa.alertas.filter(status='pendente').update(status='resolvido')
        cirurgia.status = 'em_acompanhamento'
        cirurgia.save(update_fields=['status'])

        return api_json({
            'message': f"Avaliação registrada e enviada para {paciente.nome_completo}!",
            'etapa': serialize_etapa(request, etapa, include_details=True),
        })

    ultima_msg = cirurgia.mensagens.filter(remetente_tipo='paciente').order_by('-enviado_em').first()
    alertas = [
        {
            'id': str(a.id),
            'tipo': a.tipo,
            'tipo_display': a.get_tipo_display(),
            'status': a.status,
            'criado_em': a.criado_em.isoformat(),
        }
        for a in etapa.alertas.all()
    ]

    return api_json({
        'etapa': serialize_etapa(request, etapa, include_details=True),
        'cirurgia': serialize_cirurgia(cirurgia),
        'paciente': serialize_paciente(paciente),
        'ultima_mensagem': serialize_mensagem(request, ultima_msg) if ultima_msg else None,
        'alertas': alertas,
    })


@api_endpoint(methods=('GET',))
@api_auth_required('medico')
def api_medico_alertas(request):
    alertas = (
        Alerta.objects.filter(status='pendente')
        .select_related('etapa__cirurgia__paciente', 'etapa__cirurgia__medico')
        .order_by('-criado_em')
    )
    return api_json({
        'alertas': [
            {
                'id': str(a.id),
                'tipo': a.tipo,
                'tipo_display': a.get_tipo_display(),
                'status': a.status,
                'criado_em': a.criado_em.isoformat(),
                'etapa_id': str(a.etapa_id),
                'etapa_label': f"D{a.etapa.dia_pos_operatorio}",
                'cirurgia_id': str(a.etapa.cirurgia_id),
                'tipo_cirurgia': a.etapa.cirurgia.tipo_cirurgia,
                'paciente_id': str(a.etapa.cirurgia.paciente_id),
                'paciente_nome': a.etapa.cirurgia.paciente.nome_completo,
                'paciente_telefone': a.etapa.cirurgia.paciente.telefone,
            }
            for a in alertas
        ]
    })


@api_endpoint(methods=('POST',))
@api_auth_required('medico')
def api_medico_resolver_alerta(request, alerta_id):
    alerta = get_object_or_404(Alerta, id=alerta_id)
    alerta.status = 'resolvido'
    alerta.save(update_fields=['status'])
    return api_json({'message': f"Alerta de {alerta.get_tipo_display()} resolvido."})


@api_endpoint(methods=('GET', 'POST'))
@api_auth_required('medico')
def api_medico_pacientes(request):
    if request.method == 'POST':
        body = parse_json_body(request)
        nome = str(body.get('nome_completo', '')).strip()
        cpf = re.sub(r'\D', '', str(body.get('cpf', '')))
        cartao_sus = re.sub(r'\D', '', str(body.get('cartao_sus', ''))) or None
        email = str(body.get('email', '')).strip().lower() or None
        data_nascimento = str(body.get('data_nascimento', '')).strip()
        cep = re.sub(r'\D', '', str(body.get('cep', '')))[:8]
        endereco = str(body.get('endereco', '')).strip()
        municipio = str(body.get('municipio', '')).strip()
        telefone = str(body.get('telefone', '')).strip()
        local_id = body.get('servico_atendimento')

        if not all([nome, cpf, data_nascimento, cep, endereco, municipio, telefone]):
            return api_json({'error': 'Preencha todos os campos obrigatórios do paciente.'}, status=400)
        if len(cpf) != 11:
            return api_json({'error': 'CPF deve conter 11 dígitos.'}, status=400)
        if Paciente.objects.filter(cpf=cpf).exists():
            return api_json({'error': 'Já existe um paciente cadastrado com este CPF.'}, status=400)

        try:
            dob = date.fromisoformat(data_nascimento)
        except ValueError:
            return api_json({'error': 'Data de nascimento inválida. Use AAAA-MM-DD.'}, status=400)

        local = LocalAtendimento.objects.filter(id=local_id).first() if local_id else None
        senha_gerada = ''.join(random.choices(string.digits, k=6))

        paciente = Paciente.objects.create(
            nome_completo=nome,
            cpf=cpf,
            cartao_sus=cartao_sus,
            email=email,
            data_nascimento=dob,
            cep=cep,
            endereco=endereco,
            municipio=municipio,
            telefone=telefone,
            servico_atendimento=local,
            senha_hash=make_password(senha_gerada),
        )

        if paciente.email:
            send_mail(
                'Seu acesso ao Cicatrize Bem',
                f"Olá, {paciente.nome_completo}!\n\nSeu cadastro no aplicativo Cicatrize Bem foi realizado.\nCPF: {paciente.cpf}\nSenha: {senha_gerada}",
                getattr(settings, 'DEFAULT_FROM_EMAIL', 'nao-responda@cicatrizebem.com.br'),
                [paciente.email],
                fail_silently=True,
            )

        return api_json({
            'message': f"Paciente {paciente.nome_completo} cadastrado com sucesso!",
            'senha_gerada': senha_gerada,
            'paciente': serialize_paciente(paciente),
        }, status=201)

    busca = request.GET.get('busca', '').strip()
    pacientes = Paciente.objects.select_related('servico_atendimento').all().order_by('nome_completo')
    if busca:
        pacientes = pacientes.filter(
            Q(nome_completo__icontains=busca) | Q(cpf__icontains=re.sub(r'\D', '', busca)) | Q(municipio__icontains=busca)
        )
    return api_json({'pacientes': [serialize_paciente(p) for p in pacientes]})


@api_endpoint(methods=('GET',))
@api_auth_required('medico')
def api_medico_paciente_historico(request, paciente_id):
    paciente = get_object_or_404(Paciente.objects.select_related('servico_atendimento'), id=paciente_id)
    cirurgias = (
        paciente.cirurgias.all()
        .select_related('medico', 'local_atendimento')
        .prefetch_related('etapas__fotos', 'etapas__anamnese')
        .order_by('-data_cirurgia')
    )
    cirurgias_data = []
    for c in cirurgias:
        c_dict = serialize_cirurgia(c)
        c_dict['etapas'] = [
            serialize_etapa(request, e, include_details=True)
            for e in c.etapas.all().order_by('dia_pos_operatorio')
        ]
        cirurgias_data.append(c_dict)

    return api_json({
        'paciente': serialize_paciente(paciente),
        'cirurgias': cirurgias_data,
    })


@api_endpoint(methods=('POST',))
@api_auth_required('medico')
def api_medico_nova_cirurgia(request):
    medico = request.api_usuario
    body = parse_json_body(request)
    paciente_id = body.get('paciente_id')
    tipo_cirurgia = str(body.get('tipo_cirurgia', '')).strip()
    localizacao_lesao = str(body.get('localizacao_lesao', '')).strip()
    local_id = body.get('local_atendimento_id')
    data_cirurgia_str = str(body.get('data_cirurgia', '')).strip()

    if not all([paciente_id, tipo_cirurgia, data_cirurgia_str]):
        return api_json({'error': 'Informe paciente, tipo de cirurgia e data da cirurgia.'}, status=400)

    paciente = get_object_or_404(Paciente, id=paciente_id)
    try:
        dt_cirurgia = date.fromisoformat(data_cirurgia_str)
    except ValueError:
        return api_json({'error': 'Data da cirurgia inválida. Use AAAA-MM-DD.'}, status=400)

    local = LocalAtendimento.objects.filter(id=local_id).first() if local_id else paciente.servico_atendimento

    cirurgia = Cirurgia.objects.create(
        paciente=paciente,
        medico=medico,
        tipo_cirurgia=tipo_cirurgia,
        localizacao_lesao=localizacao_lesao,
        local_atendimento=local,
        data_cirurgia=dt_cirurgia,
        status='em_acompanhamento',
    )
    gerar_etapas_protocolo(cirurgia)

    return api_json({
        'message': f"Cirurgia cadastrada e protocolo D0–D28 gerado para {paciente.nome_completo}!",
        'cirurgia': serialize_cirurgia(cirurgia),
    }, status=201)


@api_endpoint(methods=('POST',))
@api_auth_required('medico')
def api_medico_dar_alta(request, cirurgia_id):
    cirurgia = get_object_or_404(Cirurgia, id=cirurgia_id)
    cirurgia.status = 'alta'
    cirurgia.data_alta = date.today()
    cirurgia.save(update_fields=['status', 'data_alta'])
    return api_json({'message': f"Alta concedida para {cirurgia.paciente.nome_completo}!"})


@api_endpoint(methods=('POST',))
@api_auth_required('medico')
def api_medico_arquivar(request, cirurgia_id):
    cirurgia = get_object_or_404(Cirurgia, id=cirurgia_id)
    cirurgia.status = 'arquivado'
    cirurgia.save(update_fields=['status'])
    return api_json({'message': 'Cirurgia arquivada.'})


@api_endpoint(methods=('GET',))
@api_auth_required('medico')
def api_medico_mensagens(request):
    cirurgias = (
        Cirurgia.objects.filter(mensagens__isnull=False)
        .distinct()
        .select_related('paciente', 'medico', 'local_atendimento')
        .order_by('-criado_em')
    )
    conversas = []
    for c in cirurgias:
        ultima = c.mensagens.order_by('-enviado_em').first()
        conversas.append({
            'cirurgia': serialize_cirurgia(c),
            'ultima_mensagem': serialize_mensagem(request, ultima) if ultima else None,
        })
    return api_json({'conversas': conversas})


@api_endpoint(methods=('GET', 'POST'))
@api_auth_required('medico')
def api_medico_chat(request, cirurgia_id):
    medico = request.api_usuario
    cirurgia = get_object_or_404(Cirurgia.objects.select_related('paciente', 'medico', 'local_atendimento'), id=cirurgia_id)

    if request.method == 'POST':
        if request.content_type and 'multipart/form-data' in request.content_type:
            conteudo = str(request.POST.get('conteudo', '')).strip()
            arquivo = request.FILES.get('anexo')
        else:
            body = parse_json_body(request)
            conteudo = str(body.get('conteudo', '')).strip()
            arquivo = None

        if not conteudo and not arquivo:
            return api_json({'error': 'Digite uma mensagem ou anexe um arquivo.'}, status=400)

        msg = Mensagem.objects.create(
            cirurgia=cirurgia,
            remetente_tipo='medico',
            remetente_id=medico.id,
            conteudo=conteudo or '(Arquivo anexado)',
            anexo_arquivo=arquivo,
        )
        Notificacao.objects.create(
            destinatario_tipo='paciente',
            destinatario_id=cirurgia.paciente.id,
            tipo='nova_mensagem',
            conteudo='Nova mensagem da equipe médica.',
        )
        return api_json({'mensagem': serialize_mensagem(request, msg)}, status=201)

    mensagens = cirurgia.mensagens.all().order_by('enviado_em')
    return api_json({
        'cirurgia': serialize_cirurgia(cirurgia),
        'paciente': serialize_paciente(cirurgia.paciente),
        'mensagens': [serialize_mensagem(request, m) for m in mensagens],
    })
