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
import type { AlertaClinico } from '../../types';
import { formatDateTimeBR } from '../../utils/format';

export default function MedicoAlertasScreen({ navigation }: { navigation: any }) {
  const [alertas, setAlertas] = useState<AlertaClinico[]>([]);
  const [loading, setLoading] = useState(true);

  const loadAlertas = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.medicoAlertas();
      setAlertas(res.alertas);
    } catch {
      // ignora erro
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadAlertas();
    }, [loadAlertas])
  );

  const resolver = async (id: string) => {
    try {
      await api.medicoResolverAlerta(id);
      setAlertas((prev) => prev.filter((a) => a.id !== id));
    } catch (err: any) {
      Alert.alert('Erro', err?.message || 'Não foi possível resolver o alerta.');
    }
  };

  return (
    <ScrollView
      style={styles.page}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={loadAlertas} colors={[colors.primary]} />}
    >
      {loading && alertas.length === 0 ? (
        <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 32 }} />
      ) : alertas.length === 0 ? (
        <View style={styles.emptyBox}>
          <Ionicons name="checkmark-circle-outline" size={44} color={colors.success} />
          <Text style={styles.emptyTitle}>Sem alertas clínicos pendentes</Text>
          <Text style={styles.emptySub}>Todos os sinais de alerta dos pacientes foram avaliados.</Text>
        </View>
      ) : (
        alertas.map((a) => (
          <View key={a.id} style={styles.card}>
            <View style={styles.rowBetween}>
              <View style={styles.alertBadge}>
                <Ionicons name="warning" size={14} color={colors.danger} />
                <Text style={styles.alertType}>{a.tipo_display.toUpperCase()}</Text>
              </View>
              <Text style={styles.time}>{formatDateTimeBR(a.criado_em)}</Text>
            </View>
            <Text style={styles.patient}>{a.paciente_nome}</Text>
            <Text style={styles.meta}>
              {a.tipo_cirurgia} • {a.etapa_label} • Tel: {a.paciente_telefone}
            </Text>
            <View style={styles.actions}>
              <TouchableOpacity
                style={styles.evalBtn}
                onPress={() => navigation.navigate('MedicoAvaliacao', { etapaId: a.etapa_id })}
              >
                <Text style={styles.evalText}>Avaliar etapa</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.resolveBtn} onPress={() => resolver(a.id)}>
                <Text style={styles.resolveText}>Resolver</Text>
              </TouchableOpacity>
            </View>
          </View>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.bgPage },
  content: { padding: 16, paddingBottom: 32 },
  emptyBox: { alignItems: 'center', marginTop: 56, gap: 8 },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: colors.secondary },
  emptySub: { fontSize: 13, color: colors.textMuted, textAlign: 'center' },
  card: {
    backgroundColor: '#FFF',
    borderRadius: radius.md,
    padding: 14,
    borderWidth: 1,
    borderColor: '#FECACA',
    borderLeftWidth: 4,
    borderLeftColor: colors.danger,
    marginBottom: 12,
  },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  alertBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.dangerBg,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.full,
  },
  alertType: { fontSize: 11, fontWeight: '800', color: colors.danger },
  time: { fontSize: 11, color: colors.textMuted },
  patient: { fontSize: 15, fontWeight: '800', color: colors.secondary, marginTop: 8 },
  meta: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  actions: { flexDirection: 'row', gap: 8, marginTop: 12 },
  evalBtn: {
    flex: 1,
    backgroundColor: colors.primary,
    paddingVertical: 10,
    borderRadius: radius.sm,
    alignItems: 'center',
  },
  evalText: { color: '#FFF', fontWeight: '700', fontSize: 13 },
  resolveBtn: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  resolveText: { color: colors.textMain, fontWeight: '700', fontSize: 13 },
});
