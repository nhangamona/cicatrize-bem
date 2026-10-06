from django.urls import path
from . import views

app_name = 'acompanhamento'

urlpatterns = [
    path('', views.home_redirect, name='home'),
    path('login/', views.login_view, name='login'),
    path('logout/', views.logout_view, name='logout'),
    path('medico/paciente/novo/', views.medico_novo_paciente, name='medico_novo_paciente'),
    path('cadastro/medico/', views.cadastro_medico, name='cadastro_medico'),
    
    # Paciente
    path('paciente/', views.paciente_dashboard, name='paciente_dashboard'),
    path('paciente/termo/', views.paciente_termo, name='paciente_termo'),
    path('paciente/etapa/<uuid:etapa_id>/enviar/', views.paciente_enviar_etapa, name='paciente_enviar_etapa'),
    path('paciente/videos/', views.paciente_videos, name='paciente_videos'),
    path('paciente/mensagens/', views.paciente_mensagens, name='paciente_mensagens'),
    path('paciente/perfil/', views.paciente_perfil, name='paciente_perfil'),

    # Médico
    path('medico/', views.medico_dashboard, name='medico_dashboard'),
    path('medico/avaliacao/<uuid:etapa_id>/', views.medico_avaliacao, name='medico_avaliacao'),
    path('medico/cirurgia/nova/', views.medico_nova_cirurgia, name='medico_nova_cirurgia'),
    path('medico/pacientes/', views.medico_pacientes, name='medico_pacientes'),
    path('medico/pacientes/<uuid:paciente_id>/', views.medico_paciente_historico, name='medico_paciente_historico'),
    path('medico/mensagens/', views.medico_mensagens, name='medico_mensagens'),
    path('medico/mensagens/<uuid:cirurgia_id>/', views.medico_mensagens_chat, name='medico_mensagens_chat'),
    path('medico/alertas/', views.medico_alertas, name='medico_alertas'),
    path('medico/perfil/', views.medico_perfil, name='medico_perfil'),
    path('medico/alta/<uuid:cirurgia_id>/', views.medico_dar_alta, name='medico_dar_alta'),
    path('medico/arquivar/<uuid:cirurgia_id>/', views.medico_arquivar, name='medico_arquivar'),

    # PWA
    path('sw.js', views.service_worker_view, name='service_worker'),
    path('manifest.json', views.manifest_view, name='manifest'),
]
