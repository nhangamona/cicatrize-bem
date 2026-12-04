import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { api } from '../../services/api';
import { colors, radius } from '../../theme';
import type { Cirurgia, Etapa, Mensagem, Paciente } from '../../types';
import { formatDateBR } from '../../utils/format';

export default function MedicoAvaliacaoScreen({
  route,
  navigation,
}: {
  route: { params: { etapaId: string } };
  navigation: any;
}) {
  const { etapaId } = route.params;
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [etapa, setEtapa] = useState<Etapa | null>(null);
  const [cirurgia, setCirurgia] = useState<Cirurgia | null>(null);
  const [paciente, setPaciente] = useState<Paciente | null>(null);
  const [ultimaMensagem, setUltimaMensagem] = useState<Mensagem | null>(null);
  const [classificacao, setClassificacao] = useState<'favoravel' | 'atencao' | 'complicacao'>('favoravel');
  const [resposta, setResposta] = useState('');

  useEffect(() => {
    api
      .medicoAvaliacao(etapaId)
      .then((res) => {
        setEtapa(res.etapa);
        setCirurgia(res.cirurgia);
        setPaciente(res.paciente);
        setUltimaMensagem(res.ultima_mensagem);
        if (res.etapa.classificacao_cicatrizacao) {
          setClassificacao(res.etapa.classificacao_cicatrizacao);
        }
        if (res.etapa.parecer_medico) {
          setResposta(res.etapa.parecer_medico);
        }
      })
      .catch((err) => Alert.alert('Erro', err?.message || 'Não foi possível carregar avaliação.'))
      .finally(() => setLoading(false));
  }, [etapaId]);

  const handleEnviarAvaliacao = async () => {
    if (!resposta.trim()) {
      Alert.alert('Parecer obrigatório', 'Escreva as orientações para o paciente antes de enviar.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.medicoEnviarAvaliacao(etapaId, {
        resposta: resposta.trim(),
        classificacao_cicatrizacao: classificacao,
      });
      Alert.alert('Avaliação salva', res.message, [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (err: any) {
      Alert.alert('Erro', err?.message || 'Não foi possível registrar a avaliação.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAlta = () => {
    if (!cirurgia) return;
    Alert.alert(
      'Conceder alta pós-operatória',
      `Deseja encerrar o acompanhamento e conceder alta para ${paciente?.nome_completo}?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Confirmar Alta',
          onPress: async () => {
            try {
              const res = await api.medicoDarAlta(cirurgia.id);
              Alert.alert('Alta registrada', res.message, [
                { text: 'OK', onPress: () => navigation.goBack() },
              ]);
            } catch (err: any) {
              Alert.alert('Erro', err?.message || 'Erro ao conceder alta.');
            }
          },
        },
      ]
    );
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  const fotoUrl = etapa?.fotos?.[0]?.url;
  const anamnese = etapa?.anamnese;

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      {/* Dados do paciente */}
      <View style={styles.card}>
        <Text style={styles.patientName}>
          {paciente?.nome_completo} {paciente?.idade ? `(${paciente.idade} anos)` : ''}
        </Text>
        <Text style={styles.meta}>
          {cirurgia?.tipo_cirurgia} • {etapa?.label} ({formatDateBR(etapa?.data_prevista)})
        </Text>
        <Text style={styles.meta}>
          {paciente?.municipio} • Tel: {paciente?.telefone}
        </Text>
      </View>

      {/* Foto enviada */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Fotografia enviada ({etapa?.label})</Text>
        {fotoUrl ? (
          <Image source={{ uri: fotoUrl }} style={styles.woundPhoto} resizeMode="contain" />
        ) : (
          <Text style={styles.meta}>Nenhuma foto anexada nesta etapa.</Text>
        )}
      </View>

      {/* Anamnese */}
      {anamnese && (
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Anamnese informada pelo paciente</Text>
          <View style={styles.tagsWrap}>
            <SymptomTag
              label={`Dor: ${anamnese.intensidade_dor}/10 ${anamnese.evolucao_dor_display ? `(${anamnese.evolucao_dor_display})` : ''}`}
              danger={anamnese.intensidade_dor >= 7}
            />
            {anamnese.ferida_sangrando && <SymptomTag label="Sangramento ativo" danger />}
            {anamnese.secrecao_pus && <SymptomTag label="Secreção / Pus" danger />}
            {anamnese.ponto_solto_ferida_abriu && <SymptomTag label="Ponto solto / Deiscência" danger />}
            {anamnese.febre_calafrios && <SymptomTag label="Febre / Calafrios" danger />}
            {anamnese.inchaco && <SymptomTag label="Inchaço" />}
            {anamnese.hematoma && <SymptomTag label="Hematoma" />}
            <SymptomTag
              label={anamnese.conseguiu_curativo ? 'Curativo realizado ✓' : 'Dificuldade no curativo'}
              danger={!anamnese.conseguiu_curativo}
            />
            {!!anamnese.percepcao_geral_display && (
              <SymptomTag label={`Percepção: ${anamnese.percepcao_geral_display}`} />
            )}
          </View>
          {!!(anamnese.mensagem_opcional || ultimaMensagem?.conteudo) && (
            <View style={styles.msgBox}>
              <Text style={styles.msgLabel}>Observação do paciente:</Text>
              <Text style={styles.msgText}>
                {anamnese.mensagem_opcional || ultimaMensagem?.conteudo}
              </Text>
            </View>
          )}
        </View>
      )}

      {/* Formulário de Parecer */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Classificação da cicatrização</Text>
        <View style={styles.classRow}>
          {(
            [
              { key: 'favoravel', label: 'Favorável', color: colors.success },
              { key: 'atencao', label: 'Atenção', color: colors.warning },
              { key: 'complicacao', label: 'Complicação', color: colors.danger },
            ] as const
          ).map((c) => {
            const active = classificacao === c.key;
            return (
              <TouchableOpacity
                key={c.key}
                style={[styles.classBtn, active && { backgroundColor: c.color, borderColor: c.color }]}
                onPress={() => setClassificacao(c.key)}
              >
                <Text style={[styles.classText, active && { color: '#FFF' }]}>{c.label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <Text style={[styles.sectionTitle, { marginTop: 14 }]}>Parecer e orientação ao paciente</Text>
        <TextInput
          style={styles.textarea}
          multiline
          placeholder="Escreva a avaliação clínica e orientações de curativo/retorno..."
          value={resposta}
          onChangeText={setResposta}
        />

        <TouchableOpacity
          style={[styles.submitBtn, submitting && { opacity: 0.7 }]}
          onPress={handleEnviarAvaliacao}
          disabled={submitting}
        >
          {submitting ? (
            <ActivityIndicator color="#FFF" />
          ) : (
            <Text style={styles.submitText}>Salvar parecer e notificar paciente</Text>
          )}
        </TouchableOpacity>

        {cirurgia && cirurgia.status !== 'alta' && (
          <TouchableOpacity style={styles.altaBtn} onPress={handleAlta}>
            <Text style={styles.altaText}>Conceder alta pós-operatória</Text>
          </TouchableOpacity>
        )}
      </View>
    </ScrollView>
  );
}

function SymptomTag({ label, danger = false }: { label: string; danger?: boolean }) {
  return (
    <View style={[styles.tag, danger && { backgroundColor: colors.dangerBg, borderColor: '#FECACA' }]}>
      <Text style={[styles.tagText, danger && { color: colors.danger }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.bgPage },
  content: { padding: 16, paddingBottom: 40 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  card: {
    backgroundColor: '#FFF',
    borderRadius: radius.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 14,
  },
  patientName: { fontSize: 17, fontWeight: '800', color: colors.secondary },
  meta: { fontSize: 13, color: colors.textMuted, marginTop: 3 },
  sectionTitle: { fontSize: 14, fontWeight: '800', color: colors.secondary, marginBottom: 10 },
  woundPhoto: { width: '100%', height: 280, borderRadius: radius.md, backgroundColor: '#0F172A' },
  tagsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tag: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.full,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: colors.border,
  },
  tagText: { fontSize: 12, fontWeight: '700', color: colors.textMain },
  msgBox: {
    marginTop: 12,
    backgroundColor: '#F8FAFC',
    padding: 12,
    borderRadius: radius.sm,
    borderLeftWidth: 3,
    borderLeftColor: colors.secondary,
  },
  msgLabel: { fontSize: 11, fontWeight: '700', color: colors.textMuted },
  msgText: { fontSize: 13, color: colors.textMain, marginTop: 2 },
  classRow: { flexDirection: 'row', gap: 8 },
  classBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
  },
  classText: { fontSize: 12, fontWeight: '700', color: colors.textMain },
  textarea: {
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: 12,
    minHeight: 110,
    textAlignVertical: 'top',
    fontSize: 14,
    color: colors.textMain,
  },
  submitBtn: {
    marginTop: 16,
    backgroundColor: colors.primary,
    height: 50,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitText: { color: '#FFF', fontSize: 15, fontWeight: '700' },
  altaBtn: {
    marginTop: 10,
    backgroundColor: colors.secondaryLight,
    height: 46,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  altaText: { color: colors.secondary, fontSize: 14, fontWeight: '700' },
});
