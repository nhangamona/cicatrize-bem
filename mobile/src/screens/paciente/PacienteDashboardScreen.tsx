import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../../services/api';
import { agendarLembretesEtapas } from '../../services/notifications';
import { colors, radius } from '../../theme';
import type { Etapa, PacienteDashboardResponse } from '../../types';
import { formatDateBR } from '../../utils/format';

export default function PacienteDashboardScreen({ navigation }: { navigation: any }) {
  const [data, setData] = useState<PacienteDashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const res = await api.pacienteDashboard();
      setData(res);
      if (res.etapas?.length) {
        agendarLembretesEtapas(res.etapas);
      }
    } catch (err: any) {
      setError(err?.message || 'Erro ao carregar acompanhamento.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const renderStatusBadge = (etapa: Etapa) => {
    if (etapa.status === 'concluido') {
      return (
        <View style={[styles.badge, { backgroundColor: colors.successBg }]}>
          <Text style={[styles.badgeText, { color: colors.success }]}>Concluído</Text>
        </View>
      );
    }
    if (etapa.status === 'pendente') {
      return (
        <View style={[styles.badge, { backgroundColor: colors.warningBg }]}>
          <Text style={[styles.badgeText, { color: '#B45309' }]}>Disponível agora</Text>
        </View>
      );
    }
    return (
      <View style={[styles.badge, { backgroundColor: '#F1F5F9' }]}>
        <Text style={[styles.badgeText, { color: colors.textMuted }]}>Agendado</Text>
      </View>
    );
  };

  if (loading && !data) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>Carregando seu acompanhamento...</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.page}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => loadData(true)} colors={[colors.primary]} />}
    >
      <View style={styles.welcomeBox}>
        <Text style={styles.greeting}>Olá, {data?.paciente?.nome_completo?.split(' ')[0]}!</Text>
        <Text style={styles.welcomeSub}>Acompanhe a evolução da sua cicatrização passo a passo.</Text>
      </View>

      {error && (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      {!data?.cirurgia ? (
        <View style={styles.card}>
          <Ionicons name="medkit-outline" size={36} color={colors.primary} style={{ marginBottom: 8 }} />
          <Text style={styles.cardTitle}>Nenhuma cirurgia ativa vinculada</Text>
          <Text style={styles.cardSub}>
            Assim que seu médico registrar o procedimento cirúrgico, seu cronograma D0–D28 aparecerá aqui automaticamente.
          </Text>
        </View>
      ) : (
        <>
          {/* Card da Cirurgia */}
          <View style={styles.card}>
            <View style={styles.rowBetween}>
              <Text style={styles.cardTag}>CIRURGIA EM ACOMPANHAMENTO</Text>
              <View style={[styles.badge, { backgroundColor: colors.primaryLight }]}>
                <Text style={[styles.badgeText, { color: colors.primaryDark }]}>
                  {data.cirurgia.status_display}
                </Text>
              </View>
            </View>
            <Text style={styles.surgeryTitle}>{data.cirurgia.tipo_cirurgia}</Text>
            {!!data.cirurgia.localizacao_lesao && (
              <Text style={styles.surgeryMeta}>Região: {data.cirurgia.localizacao_lesao}</Text>
            )}
            <Text style={styles.surgeryMeta}>
              Data: {formatDateBR(data.cirurgia.data_cirurgia)} • {data.cirurgia.medico_nome}
            </Text>
          </View>

          {/* Destaque Próxima Etapa */}
          {data.proxima_etapa && (
            <View style={styles.highlightCard}>
              <View style={styles.rowBetween}>
                <Text style={styles.highlightTitle}>
                  Próximo envio: {data.proxima_etapa.label}
                </Text>
                <Text style={styles.highlightDate}>
                  {formatDateBR(data.proxima_etapa.data_prevista)}
                </Text>
              </View>
              <Text style={styles.highlightSub}>
                {data.proxima_etapa.status === 'pendente'
                  ? 'Seu envio já está liberado! Tire uma foto nítida da ferida e responda ao questionário.'
                  : `Faltam ${data.dias_restantes ?? 0} dia(s) para liberar este envio. Você receberá um lembrete no celular.`}
              </Text>
              {data.proxima_etapa.status === 'pendente' && (
                <TouchableOpacity
                  style={styles.highlightBtn}
                  onPress={() =>
                    navigation.navigate('PacienteEnviarEtapa', { etapa: data.proxima_etapa })
                  }
                >
                  <Ionicons name="camera" size={18} color={colors.primaryDark} />
                  <Text style={styles.highlightBtnText}>
                    Enviar foto e questionário ({data.proxima_etapa.label})
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          )}

          {/* Linha do tempo D0-D28 */}
          <Text style={styles.sectionTitle}>Cronograma Pós-Operatório (D0 – D28)</Text>
          {data.etapas.map((etapa) => {
            const podeEnviar = etapa.status === 'pendente';
            return (
              <View key={etapa.id} style={styles.etapaCard}>
                <View style={styles.rowBetween}>
                  <View style={styles.etapaLeft}>
                    <View
                      style={[
                        styles.dayCircle,
                        etapa.status === 'concluido' && { backgroundColor: colors.success },
                        etapa.status === 'pendente' && { backgroundColor: colors.primary },
                      ]}
                    >
                      <Text style={styles.dayCircleText}>{etapa.label}</Text>
                    </View>
                    <View>
                      <Text style={styles.etapaTitle}>Dia {etapa.dia_pos_operatorio} pós-operatório</Text>
                      <Text style={styles.etapaDate}>Previsto: {formatDateBR(etapa.data_prevista)}</Text>
                    </View>
                  </View>
                  {renderStatusBadge(etapa)}
                </View>

                {!!etapa.parecer_medico && (
                  <View style={styles.parecerBox}>
                    <Text style={styles.parecerLabel}>
                      Parecer médico ({etapa.classificacao_display || 'Avaliado'}):
                    </Text>
                    <Text style={styles.parecerText}>{etapa.parecer_medico}</Text>
                  </View>
                )}

                {podeEnviar && (
                  <TouchableOpacity
                    style={styles.etapaActionBtn}
                    onPress={() => navigation.navigate('PacienteEnviarEtapa', { etapa })}
                  >
                    <Ionicons name="camera-outline" size={18} color="#FFF" />
                    <Text style={styles.etapaActionText}>Realizar envio do {etapa.label}</Text>
                  </TouchableOpacity>
                )}
              </View>
            );
          })}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.bgPage },
  content: { padding: 16, paddingBottom: 32 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bgPage },
  loadingText: { marginTop: 12, color: colors.textMuted, fontSize: 14 },
  welcomeBox: { marginBottom: 14 },
  greeting: { fontSize: 22, fontWeight: '800', color: colors.secondary },
  welcomeSub: { fontSize: 13, color: colors.textMuted, marginTop: 2 },
  errorBox: {
    backgroundColor: colors.dangerBg,
    padding: 12,
    borderRadius: radius.md,
    marginBottom: 12,
  },
  errorText: { color: colors.danger, fontSize: 13 },
  card: {
    backgroundColor: '#FFF',
    borderRadius: radius.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 14,
  },
  cardTag: { fontSize: 11, fontWeight: '800', color: colors.primary, letterSpacing: 0.5 },
  cardTitle: { fontSize: 16, fontWeight: '700', color: colors.secondary, marginBottom: 6 },
  cardSub: { fontSize: 13, color: colors.textMuted, lineHeight: 19 },
  surgeryTitle: { fontSize: 17, fontWeight: '800', color: colors.secondary, marginTop: 6 },
  surgeryMeta: { fontSize: 13, color: colors.textMuted, marginTop: 4 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.full },
  badgeText: { fontSize: 11, fontWeight: '700' },
  highlightCard: {
    backgroundColor: colors.primary,
    borderRadius: radius.lg,
    padding: 16,
    marginBottom: 18,
  },
  highlightTitle: { fontSize: 16, fontWeight: '800', color: '#FFF' },
  highlightDate: { fontSize: 13, fontWeight: '700', color: '#CCFBF1' },
  highlightSub: { fontSize: 13, color: '#E0F2F1', marginTop: 6, lineHeight: 19 },
  highlightBtn: {
    marginTop: 14,
    backgroundColor: '#FFF',
    borderRadius: radius.md,
    paddingVertical: 12,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  highlightBtnText: { color: colors.primaryDark, fontWeight: '800', fontSize: 14 },
  sectionTitle: { fontSize: 15, fontWeight: '800', color: colors.secondary, marginBottom: 10 },
  etapaCard: {
    backgroundColor: '#FFF',
    borderRadius: radius.md,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 10,
  },
  etapaLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  dayCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.textLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayCircleText: { color: '#FFF', fontWeight: '800', fontSize: 13 },
  etapaTitle: { fontSize: 14, fontWeight: '700', color: colors.textMain },
  etapaDate: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  parecerBox: {
    marginTop: 12,
    backgroundColor: '#F0FDF9',
    borderLeftWidth: 3,
    borderLeftColor: colors.primary,
    padding: 10,
    borderRadius: radius.sm,
  },
  parecerLabel: { fontSize: 12, fontWeight: '700', color: colors.primaryDark, marginBottom: 3 },
  parecerText: { fontSize: 13, color: colors.textMain, lineHeight: 18 },
  etapaActionBtn: {
    marginTop: 12,
    backgroundColor: colors.primary,
    borderRadius: radius.sm,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  etapaActionText: { color: '#FFF', fontWeight: '700', fontSize: 13 },
});
