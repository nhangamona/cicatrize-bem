from django.urls import path
from . import api_views

app_name = 'acompanhamento_api'

urlpatterns = [
    # Auth & Public
    path('auth/login/', api_views.api_login, name='login'),
    path('auth/me/', api_views.api_me, name='me'),
    path('auth/cadastro-medico/', api_views.api_cadastro_medico, name='cadastro_medico'),
    path('locais/', api_views.api_locais, name='locais'),

    # Paciente
    path('paciente/termo/', api_views.api_paciente_termo, name='paciente_termo'),
    path('paciente/dashboard/', api_views.api_paciente_dashboard, name='paciente_dashboard'),
    path('paciente/etapas/<uuid:etapa_id>/enviar/', api_views.api_paciente_enviar_etapa, name='paciente_enviar_etapa'),
    path('paciente/videos/', api_views.api_paciente_videos, name='paciente_videos'),
    path('paciente/mensagens/', api_views.api_paciente_mensagens, name='paciente_mensagens'),

    # Médico
    path('medico/dashboard/', api_views.api_medico_dashboard, name='medico_dashboard'),
    path('medico/avaliacao/<uuid:etapa_id>/', api_views.api_medico_avaliacao, name='medico_avaliacao'),
    path('medico/alertas/', api_views.api_medico_alertas, name='medico_alertas'),
    path('medico/alertas/<uuid:alerta_id>/resolver/', api_views.api_medico_resolver_alerta, name='medico_resolver_alerta'),
    path('medico/pacientes/', api_views.api_medico_pacientes, name='medico_pacientes'),
    path('medico/pacientes/<uuid:paciente_id>/', api_views.api_medico_paciente_historico, name='medico_paciente_historico'),
    path('medico/cirurgias/', api_views.api_medico_nova_cirurgia, name='medico_nova_cirurgia'),
    path('medico/cirurgias/<uuid:cirurgia_id>/alta/', api_views.api_medico_dar_alta, name='medico_dar_alta'),
    path('medico/cirurgias/<uuid:cirurgia_id>/arquivar/', api_views.api_medico_arquivar, name='medico_arquivar'),
    path('medico/mensagens/', api_views.api_medico_mensagens, name='medico_mensagens'),
    path('medico/mensagens/<uuid:cirurgia_id>/', api_views.api_medico_chat, name='medico_chat'),
]
