import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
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
import { colors, radius } from '../../theme';
import type { Cirurgia, Paciente } from '../../types';
import { formatDateBR, maskCpf } from '../../utils/format';

export default function MedicoPacienteHistoricoScreen({
  route,
  navigation,
}: {
  route: { params: { pacienteId: string } };
  navigation: any;
}) {
  const { pacienteId } = route.params;
  const [paciente, setPaciente] = useState<Paciente | null>(null);
  const [cirurgias, setCirurgias] = useState<Cirurgia[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.medicoPacienteHistorico(pacienteId);
      setPaciente(res.paciente);
      setCirurgias(res.cirurgias);
    } catch (err: any) {
      Alert.alert('Erro', err?.message || 'Não foi possível carregar o histórico.');
    } finally {
      setLoading(false);
    }
  }, [pacienteId]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  if (loading && !paciente) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.page}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={loadData} colors={[colors.primary]} />}
    >
      <View style={styles.card}>
        <Text style={styles.name}>{paciente?.nome_completo}</Text>
        <Text style={styles.meta}>CPF: {maskCpf(paciente?.cpf || '')}</Text>
        <Text style={styles.meta}>
          {paciente?.municipio} • Tel: {paciente?.telefone}
        </Text>
        <TouchableOpacity
          style={styles.newSurgBtn}
          onPress={() => navigation.navigate('MedicoNovaCirurgia', { pacienteId })}
        >
          <Ionicons name="add-circle-outline" size={18} color="#FFF" />
          <Text style={styles.newSurgText}>Registrar nova cirurgia</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.sectionTitle}>Cirurgias e Evolução ({cirurgias.length})</Text>
      {cirurgias.map((c) => (
        <View key={c.id} style={styles.card}>
          <View style={styles.rowBetween}>
            <Text style={styles.surgTitle}>{c.tipo_cirurgia}</Text>
            <Text style={styles.statusPill}>{c.status_display}</Text>
          </View>
          <Text style={styles.meta}>
            Data: {formatDateBR(c.data_cirurgia)} {c.localizacao_lesao ? `• ${c.localizacao_lesao}` : ''}
          </Text>

          <View style={styles.etapasList}>
            {(c.etapas || []).map((e) => (
              <TouchableOpacity
                key={e.id}
                style={styles.etapaRow}
                onPress={() => navigation.navigate('MedicoAvaliacao', { etapaId: e.id })}
              >
                <Text style={styles.etapaDay}>{e.label}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.etapaDate}>{formatDateBR(e.data_prevista)}</Text>
                  <Text style={styles.etapaStatus}>
                    {e.status === 'concluido'
                      ? e.parecer_medico
                        ? `Avaliado (${e.classificacao_display})`
                        : 'Enviado — Aguardando parecer'
                      : e.status === 'pendente'
                        ? 'Pendente de envio'
                        : 'Agendado'}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={16} color={colors.textLight} />
              </TouchableOpacity>
            ))}
          </View>

          <TouchableOpacity
            style={styles.chatBtn}
            onPress={() =>
              navigation.navigate('MedicoChat', {
                cirurgiaId: c.id,
                pacienteNome: paciente?.nome_completo || c.paciente_nome,
              })
            }
          >
            <Ionicons name="chatbubble-ellipses-outline" size={16} color={colors.primaryDark} />
            <Text style={styles.chatBtnText}>Abrir conversa com paciente</Text>
          </TouchableOpacity>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.bgPage },
  content: { padding: 16, paddingBottom: 32 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  card: {
    backgroundColor: '#FFF',
    borderRadius: radius.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 14,
  },
  name: { fontSize: 18, fontWeight: '800', color: colors.secondary },
  meta: { fontSize: 13, color: colors.textMuted, marginTop: 3 },
  newSurgBtn: {
    marginTop: 12,
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    paddingVertical: 11,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  newSurgText: { color: '#FFF', fontWeight: '700', fontSize: 13 },
  sectionTitle: { fontSize: 14, fontWeight: '800', color: colors.secondary, marginBottom: 8 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  surgTitle: { fontSize: 15, fontWeight: '700', color: colors.secondary, flex: 1 },
  statusPill: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primaryDark,
    backgroundColor: colors.primaryLight,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.full,
  },
  etapasList: { marginTop: 12, borderTopWidth: 1, borderTopColor: '#F1F5F9' },
  etapaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  etapaDay: {
    width: 38,
    textAlign: 'center',
    fontWeight: '800',
    fontSize: 13,
    color: colors.primaryDark,
    backgroundColor: colors.primaryLight,
    paddingVertical: 5,
    borderRadius: radius.sm,
  },
  etapaDate: { fontSize: 12, fontWeight: '700', color: colors.textMain },
  etapaStatus: { fontSize: 12, color: colors.textMuted },
  chatBtn: {
    marginTop: 12,
    backgroundColor: colors.primaryLight,
    borderRadius: radius.md,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  chatBtnText: { color: colors.primaryDark, fontWeight: '700', fontSize: 13 },
});
