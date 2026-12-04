import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { colors, radius } from '../../theme';
import type { Medico } from '../../types';
import { maskCpf } from '../../utils/format';

export default function MedicoPerfilScreen() {
  const { user, logout } = useAuth();
  const medico = user as Medico | null;

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.content}>
      <View style={styles.avatarCard}>
        <View style={styles.avatar}>
          <Ionicons name="medkit" size={32} color={colors.primary} />
        </View>
        <Text style={styles.name}>{medico?.nome_completo}</Text>
        <Text style={styles.role}>
          {medico?.tipo_perfil_display} • CRM {medico?.crm}/{medico?.uf_crm}
        </Text>
      </View>

      <View style={styles.card}>
        <InfoRow label="CPF" value={maskCpf(medico?.cpf || '')} />
        <InfoRow label="E-mail" value={medico?.email || '-'} />
        <InfoRow
          label="Locais de atendimento"
          value={
            medico?.locais_atendimento?.length
              ? medico.locais_atendimento.map((l) => l.nome).join(', ')
              : 'Serviço de Dermatologia UEPA'
          }
        />
      </View>

      <TouchableOpacity style={styles.logoutBtn} onPress={logout}>
        <Ionicons name="log-out-outline" size={20} color={colors.danger} />
        <Text style={styles.logoutText}>Sair da conta</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.bgPage },
  content: { padding: 16, paddingBottom: 32 },
  avatarCard: {
    backgroundColor: '#FFF',
    borderRadius: radius.lg,
    padding: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 14,
  },
  avatar: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  name: { fontSize: 18, fontWeight: '800', color: colors.secondary, textAlign: 'center' },
  role: { fontSize: 13, color: colors.textMuted, marginTop: 2 },
  card: {
    backgroundColor: '#FFF',
    borderRadius: radius.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 18,
  },
  row: { paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  rowLabel: { fontSize: 11, fontWeight: '700', color: colors.textMuted, textTransform: 'uppercase' },
  rowValue: { fontSize: 14, fontWeight: '600', color: colors.textMain, marginTop: 2 },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.dangerBg,
    borderWidth: 1,
    borderColor: '#FECACA',
    paddingVertical: 14,
    borderRadius: radius.md,
  },
  logoutText: { color: colors.danger, fontSize: 15, fontWeight: '700' },
});
