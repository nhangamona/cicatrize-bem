import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { colors, radius } from '../../theme';
import type { Paciente } from '../../types';
import { formatDateBR, maskCpf } from '../../utils/format';

export default function PacientePerfilScreen() {
  const { user, logout } = useAuth();
  const paciente = user as Paciente | null;

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.content}>
      <View style={styles.avatarCard}>
        <View style={styles.avatar}>
          <Ionicons name="person" size={34} color={colors.primary} />
        </View>
        <Text style={styles.name}>{paciente?.nome_completo}</Text>
        <Text style={styles.role}>Paciente — Cicatrize Bem</Text>
      </View>

      <View style={styles.card}>
        <InfoRow label="CPF" value={maskCpf(paciente?.cpf || '')} />
        <InfoRow label="Cartão SUS" value={paciente?.cartao_sus || 'Não informado'} />
        <InfoRow label="Data de nascimento" value={formatDateBR(paciente?.data_nascimento)} />
        <InfoRow label="Telefone" value={paciente?.telefone || '-'} />
        <InfoRow label="E-mail" value={paciente?.email || 'Não informado'} />
        <InfoRow label="Município" value={paciente?.municipio || '-'} />
        <InfoRow
          label="Serviço de referência"
          value={paciente?.servico_atendimento?.nome || 'Dermatologia UEPA'}
        />
        <InfoRow
          label="Termo TCLE"
          value={paciente?.termo_aceito ? 'Aceito ✓' : 'Pendente'}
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
  row: {
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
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
