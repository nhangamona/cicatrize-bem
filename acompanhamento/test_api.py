import io
import json
from datetime import date

from django.contrib.auth.hashers import make_password
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import Client, TestCase
from PIL import Image

from acompanhamento.models import (
    Alerta,
    Cirurgia,
    EtapaAcompanhamento,
    LocalAtendimento,
    Medico,
    Paciente,
    VideoEducativo,
)


def make_test_image_bytes():
    buf = io.BytesIO()
    Image.new('RGB', (100, 100), color=(0, 121, 107)).save(buf, format='JPEG')
    return buf.getvalue()


class MobileAPITestCase(TestCase):
    def setUp(self):
        self.client = Client()
        self.local = LocalAtendimento.objects.create(
            nome='Serviço de Dermatologia da UEPA',
            municipio='Belém',
            uf='PA',
        )
        self.medico = Medico.objects.create(
            nome_completo='Dra. Fernanda Santos',
            cpf='11122233344',
            email='fernanda@uepa.br',
            data_nascimento=date(1985, 4, 15),
            crm='12345',
            uf_crm='PA',
            tipo_perfil='staff',
            senha_hash=make_password('senha123'),
            is_active=True,
        )
        self.medico.locais_atendimento.add(self.local)

        self.medico_pendente = Medico.objects.create(
            nome_completo='Dr. Pendente',
            cpf='55566677788',
            email='pendente@uepa.br',
            data_nascimento=date(1990, 1, 1),
            crm='99999',
            uf_crm='PA',
            tipo_perfil='residente',
            senha_hash=make_password('senha123'),
            is_active=False,
        )

        self.paciente = Paciente.objects.create(
            nome_completo='Paulo Andrade',
            cpf='12345678901',
            email='paulo@example.com',
            data_nascimento=date(1962, 5, 10),
            cep='66000000',
            endereco='Rua Principal, 100',
            municipio='Tucuruí - PA',
            telefone='(91) 98111-2222',
            servico_atendimento=self.local,
            senha_hash=make_password('123456'),
            termo_aceito=False,
        )
        self.cirurgia = Cirurgia.objects.create(
            paciente=self.paciente,
            medico=self.medico,
            tipo_cirurgia='Retalho de avanço frontal',
            localizacao_lesao='Região frontal',
            data_cirurgia=date.today(),
            local_atendimento=self.local,
            status='em_acompanhamento',
        )
        self.etapa = EtapaAcompanhamento.objects.create(
            cirurgia=self.cirurgia,
            dia_pos_operatorio=0,
            data_prevista=date.today(),
            data_liberacao=date.today(),
            status='pendente',
        )
        self.video = VideoEducativo.objects.create(
            titulo='Como fazer o curativo',
            descricao='Passo a passo do curativo pós-operatório.',
            categoria='curativos',
            url_video='https://www.youtube.com/watch?v=dQw4w9WgXcQ',
            duracao_segundos=125,
        )

    def _login(self, cpf, senha):
        res = self.client.post(
            '/api/auth/login/',
            data=json.dumps({'cpf': cpf, 'senha': senha}),
            content_type='application/json',
        )
        return res, res.json()

    def test_auth_and_permissions(self):
        # Pending doctor gets 403
        res, body = self._login('555.666.777-88', 'senha123')
        self.assertEqual(res.status_code, 403)
        self.assertIn('aprovação', body['error'])

        # Unauthenticated dashboard fails with 401
        res = self.client.get('/api/paciente/dashboard/')
        self.assertEqual(res.status_code, 401)

        # Patient login succeeds
        res, body = self._login('123.456.789-01', '123456')
        self.assertEqual(res.status_code, 200)
        self.assertEqual(body['tipo'], 'paciente')
        token = body['token']

        # Patient cannot access doctor endpoint (403)
        res = self.client.get('/api/medico/dashboard/', HTTP_AUTHORIZATION=f'Bearer {token}')
        self.assertEqual(res.status_code, 403)

    def test_patient_full_flow(self):
        _, login_data = self._login('12345678901', '123456')
        headers = {'HTTP_AUTHORIZATION': f"Bearer {login_data['token']}"}

        # Accept TCLE
        res = self.client.post('/api/paciente/termo/', **headers)
        self.assertEqual(res.status_code, 200)
        self.assertTrue(res.json()['usuario']['termo_aceito'])

        # Dashboard
        res = self.client.get('/api/paciente/dashboard/', **headers)
        self.assertEqual(res.status_code, 200)
        dash = res.json()
        self.assertEqual(len(dash['etapas']), 1)
        self.assertEqual(dash['proxima_etapa']['label'], 'D0')

        # Upload photo + anamnese with clinical alert trigger (febre + dor 8)
        img = SimpleUploadedFile('ferida.jpg', make_test_image_bytes(), content_type='image/jpeg')
        res = self.client.post(
            f'/api/paciente/etapas/{self.etapa.id}/enviar/',
            data={
                'foto': img,
                'intensidade_dor': '8',
                'evolucao_dor': 'piorando',
                'febre_calafrios': 'true',
                'ferida_sangrando': 'false',
                'conseguiu_curativo': 'true',
                'percepcao_geral': 'pior',
                'mensagem_opcional': 'Estou sentindo bastante dor hoje.',
            },
            **headers,
        )
        self.assertEqual(res.status_code, 201)
        self.assertEqual(res.json()['etapa']['status'], 'concluido')
        self.assertGreaterEqual(Alerta.objects.filter(etapa=self.etapa, status='pendente').count(), 2)

        # Videos
        res = self.client.get('/api/paciente/videos/?categoria=curativos', **headers)
        self.assertEqual(res.status_code, 200)
        self.assertEqual(len(res.json()['videos']), 1)

        # Chat
        res = self.client.post(
            '/api/paciente/mensagens/',
            data=json.dumps({'conteudo': 'Posso molhar o curativo?'}),
            content_type='application/json',
            **headers,
        )
        self.assertEqual(res.status_code, 201)
        res = self.client.get('/api/paciente/mensagens/', **headers)
        self.assertEqual(res.status_code, 200)
        self.assertGreaterEqual(len(res.json()['mensagens']), 2)

    def test_doctor_full_flow(self):
        # First patient submits D0
        _, p_login = self._login('12345678901', '123456')
        img = SimpleUploadedFile('ferida.jpg', make_test_image_bytes(), content_type='image/jpeg')
        self.client.post(
            f'/api/paciente/etapas/{self.etapa.id}/enviar/',
            data={'foto': img, 'intensidade_dor': '7', 'febre_calafrios': 'true'},
            HTTP_AUTHORIZATION=f"Bearer {p_login['token']}",
        )

        # Doctor login
        res, m_login = self._login('11122233344', 'senha123')
        self.assertEqual(res.status_code, 200)
        headers = {'HTTP_AUTHORIZATION': f"Bearer {m_login['token']}"}

        # Dashboard
        res = self.client.get('/api/medico/dashboard/', **headers)
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.json()['totais']['a_avaliar'], 1)
        self.assertGreaterEqual(res.json()['alertas_count'], 1)

        # Evaluate stage
        res = self.client.get(f'/api/medico/avaliacao/{self.etapa.id}/', **headers)
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.json()['anamnese'] if 'anamnese' in res.json() else res.json()['etapa']['anamnese']['intensidade_dor'], 7)

        res = self.client.post(
            f'/api/medico/avaliacao/{self.etapa.id}/',
            data=json.dumps({'resposta': 'Boa cicatrização, manter curativo.', 'classificacao_cicatrizacao': 'favoravel'}),
            content_type='application/json',
            **headers,
        )
        self.assertEqual(res.status_code, 200)
        self.assertEqual(Alerta.objects.filter(etapa=self.etapa, status='pendente').count(), 0)

        # Register new patient + surgery
        res = self.client.post(
            '/api/medico/pacientes/',
            data=json.dumps({
                'nome_completo': 'Maria Silva',
                'cpf': '98765432100',
                'data_nascimento': '1975-08-20',
                'cep': '66050000',
                'endereco': 'Av. Almirante Barroso, 500',
                'municipio': 'Belém',
                'telefone': '(91) 99999-0000',
                'servico_atendimento': str(self.local.id),
            }),
            content_type='application/json',
            **headers,
        )
        self.assertEqual(res.status_code, 201)
        new_patient_id = res.json()['paciente']['id']
        self.assertEqual(len(res.json()['senha_gerada']), 6)

        res = self.client.post(
            '/api/medico/cirurgias/',
            data=json.dumps({
                'paciente_id': new_patient_id,
                'tipo_cirurgia': 'Exérese de CBC nasal',
                'localizacao_lesao': 'Asa nasal direita',
                'data_cirurgia': date.today().isoformat(),
            }),
            content_type='application/json',
            **headers,
        )
        self.assertEqual(res.status_code, 201)
        new_cirurgia_id = res.json()['cirurgia']['id']
        self.assertEqual(EtapaAcompanhamento.objects.filter(cirurgia_id=new_cirurgia_id).count(), 5)

        # Discharge (alta)
        res = self.client.post(f'/api/medico/cirurgias/{new_cirurgia_id}/alta/', **headers)
        self.assertEqual(res.status_code, 200)
