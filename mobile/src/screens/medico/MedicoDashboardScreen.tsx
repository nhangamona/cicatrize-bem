import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../../services/api';
import { colors, radius } from '../../theme';
import type { Cirurgia, MedicoDashboardResponse } from '../../types';
import { formatDateBR } from '../../utils/format';

export default function MedicoDashboardScreen({ navigation }: { navigation: any }) {
  const [data, setData] = useState<MedicoDashboardResponse | null>(null);
  const [busca, setBusca] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async (query = busca, isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    try {
      const res = await api.medicoDashboard(query);
      setData(res);
    } catch {
      // mantém estado anterior
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [busca]);

  useFocusEffect(
    useCallback(() => {
      loadData(busca);
    }, [busca, loadData])
  );

  const renderCirurgiaCard = (c: Cirurgia, isAvaliar = false) => (
    <TouchableOpacity
      key={c.id}
      style={styles.card}
      onPress={() => {
        if (isAvaliar && c.etapa_pendente_id) {
          navigation.navigate('MedicoAvaliacao', { etapaId: c.etapa_pendente_id });
        } else {
          navigation.navigate('MedicoPacienteHistorico', { pacienteId: c.paciente_id });
        }
      }}
    >
      <View style={styles.rowBetween}>
        <Text style={styles.patientName}>{c.paciente_nome}</Text>
        <View
          style={[
            styles.badge,
            c.status_tipo === 'atrasado'
              ? { backgroundColor: colors.dangerBg }
              : { backgroundColor: colors.primaryLight },
          ]}
        >
          <Text
            style={[
              styles.badgeText,
              { color: c.status_tipo === 'atrasado' ? colors.danger : colors.primaryDark },
            ]}
          >
            {c.etapa_pendente_label ? `Avaliar ${c.etapa_pendente_label}` : c.status_label || c.status_display}
          </Text>
        </View>
      </View>
      <Text style={styles.surgeryType}>{c.tipo_cirurgia}</Text>
      <Text style={styles.meta}>
        Cirurgia: {formatDateBR(c.data_cirurgia)} • {c.paciente_municipio}
      </Text>
    </TouchableOpacity>
  );

  return (
    <ScrollView
      style={styles.page}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={() => loadData(busca, true)} colors={[colors.primary]} />
      }
    >
      {/* KPIs */}
      <View style={styles.kpiRow}>
        <View style={[styles.kpiCard, { borderLeftColor: colors.warning }]}>
          <Text style={styles.kpiNum}>{data?.totais.a_avaliar ?? 0}</Text>
          <Text style={styles.kpiLabel}>A avaliar</Text>
        </View>
        <View style={[styles.kpiCard, { borderLeftColor: colors.primary }]}>
          <Text style={styles.kpiNum}>{data?.totais.em_acompanhamento ?? 0}</Text>
          <Text style={styles.kpiLabel}>Ativos</Text>
        </View>
        <View style={[styles.kpiCard, { borderLeftColor: colors.danger }]}>
          <Text style={styles.kpiNum}>{data?.alertas_count ?? 0}</Text>
          <Text style={styles.kpiLabel}>Alertas</Text>
        </View>
      </View>

      {/* Busca e Ação Rápida */}
      <View style={styles.searchRow}>
        <View style={styles.searchBox}>
          <Ionicons name="search" size={18} color={colors.textMuted} />
          <TextInput
            style={styles.searchInput}
            placeholder="Buscar paciente, cirurgia ou município..."
            value={busca}
            onChangeText={setBusca}
            onSubmitEditing={() => loadData(busca)}
            returnKeyType="search"
          />
        </View>
        <TouchableOpacity
          style={styles.newBtn}
          onPress={() => navigation.navigate('MedicoNovaCirurgia')}
        >
          <Ionicons name="add" size={22} color="#FFF" />
        </TouchableOpacity>
      </View>

      {loading && !data ? (
        <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 32 }} />
      ) : (
        <>
          <Text style={styles.sectionTitle}>
            A serem avaliados ({data?.a_ser_avaliados.length ?? 0})
          </Text>
          {data?.a_ser_avaliados.length ? (
            data.a_ser_avaliados.map((c) => renderCirurgiaCard(c, true))
          ) : (
            <Text style={styles.emptySection}>Nenhuma avaliação pendente no momento.</Text>
          )}

          <Text style={styles.sectionTitle}>
            Em acompanhamento ({data?.em_acompanhamento.length ?? 0})
          </Text>
          {data?.em_acompanhamento.length ? (
            data.em_acompanhamento.map((c) => renderCirurgiaCard(c, false))
          ) : (
            <Text style={styles.emptySection}>Nenhum paciente em acompanhamento ativo.</Text>
          )}

          {!!data?.altas.length && (
            <>
              <Text style={styles.sectionTitle}>Altas ({data.altas.length})</Text>
              {data.altas.map((c) => renderCirurgiaCard(c, false))}
            </>
          )}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.bgPage },
  content: { padding: 16, paddingBottom: 32 },
  kpiRow: { flexDirection: 'row', gap: 10, marginBottom: 14 },
  kpiCard: {
    flex: 1,
    backgroundColor: '#FFF',
    borderRadius: radius.md,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.border,
    borderLeftWidth: 4,
  },
  kpiNum: { fontSize: 22, fontWeight: '800', color: colors.secondary },
  kpiLabel: { fontSize: 11, fontWeight: '700', color: colors.textMuted, marginTop: 2 },
  searchRow: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF',
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 12,
    height: 46,
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 14, color: colors.textMain },
  newBtn: {
    width: 46,
    height: 46,
    borderRadius: radius.md,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.secondary,
    marginTop: 8,
    marginBottom: 8,
  },
  emptySection: { fontSize: 13, color: colors.textMuted, marginBottom: 12 },
  card: {
    backgroundColor: '#FFF',
    borderRadius: radius.md,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 10,
  },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  patientName: { fontSize: 15, fontWeight: '700', color: colors.secondary, flex: 1 },
  surgeryType: { fontSize: 13, fontWeight: '600', color: colors.textMain, marginTop: 4 },
  meta: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.full },
  badgeText: { fontSize: 11, fontWeight: '700' },
});
