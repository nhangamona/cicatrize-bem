from django.contrib import admin
from .models import (
    LocalAtendimento, Medico, Paciente, Cirurgia,
    EtapaAcompanhamento, EnvioFoto, Anamnese, Alerta,
    Mensagem, Notificacao, VideoEducativo,
)

from django.contrib.auth.hashers import make_password
import re

@admin.register(Medico)
class MedicoAdmin(admin.ModelAdmin):
    list_display = ('nome_completo', 'cpf', 'crm', 'is_active', 'criado_em')
    list_filter = ('is_active', 'tipo_perfil')
    search_fields = ('nome_completo', 'cpf', 'crm')

    def save_model(self, request, obj, form, change):
        # Remove pontos e traços do CPF
        if obj.cpf:
            obj.cpf = re.sub(r'\D', '', obj.cpf)
        
        # Criptografa a senha se ela não estiver já criptografada (pbkdf2_)
        if obj.senha_hash and not obj.senha_hash.startswith('pbkdf2_'):
            obj.senha_hash = make_password(obj.senha_hash)
            
        super().save_model(request, obj, form, change)

admin.site.register(LocalAtendimento)
admin.site.register(Paciente)
admin.site.register(Cirurgia)
admin.site.register(EtapaAcompanhamento)
admin.site.register(EnvioFoto)
admin.site.register(Anamnese)
admin.site.register(Alerta)
admin.site.register(Mensagem)
admin.site.register(Notificacao)
admin.site.register(VideoEducativo)