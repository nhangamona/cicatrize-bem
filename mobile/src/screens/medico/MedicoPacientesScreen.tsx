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
import type { Paciente } from '../../types';
import { maskCpf } from '../../utils/format';

export default function MedicoPacientesScreen({ navigation }: { navigation: any }) {
  const [pacientes, setPacientes] = useState<Paciente[]>([]);
  const [busca, setBusca] = useState('');
  const [loading, setLoading] = useState(true);

  const loadPacientes = useCallback(async (q = busca) => {
    setLoading(true);
    try {
      const res = await api.medicoPacientes(q);
      setPacientes(res.pacientes);
    } catch {
      // ignora
    } finally {
      setLoading(false);
    }
  }, [busca]);

  useFocusEffect(
    useCallback(() => {
      loadPacientes(busca);
    }, [busca, loadPacientes])
  );

  return (
    <View style={styles.page}>
      <View style={styles.topRow}>
        <View style={styles.searchBox}>
          <Ionicons name="search" size={18} color={colors.textMuted} />
          <TextInput
            style={styles.searchInput}
            placeholder="Buscar paciente por nome ou CPF..."
            value={busca}
            onChangeText={setBusca}
            onSubmitEditing={() => loadPacientes(busca)}
          />
        </View>
        <TouchableOpacity
          style={styles.addBtn}
          onPress={() => navigation.navigate('MedicoNovoPaciente')}
        >
          <Ionicons name="person-add" size={20} color="#FFF" />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={() => loadPacientes(busca)} colors={[colors.primary]} />
        }
      >
        {loading && pacientes.length === 0 ? (
          <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 32 }} />
        ) : pacientes.length === 0 ? (
          <Text style={styles.empty}>Nenhum paciente encontrado.</Text>
        ) : (
          pacientes.map((p) => (
            <TouchableOpacity
              key={p.id}
              style={styles.card}
              onPress={() => navigation.navigate('MedicoPacienteHistorico', { pacienteId: p.id })}
            >
              <View style={styles.rowBetween}>
                <Text style={styles.name}>{p.nome_completo}</Text>
                <Ionicons name="chevron-forward" size={18} color={colors.textLight} />
              </View>
              <Text style={styles.meta}>
                CPF: {maskCpf(p.cpf)} • {p.municipio}
              </Text>
              <Text style={styles.meta}>Tel: {p.telefone}</Text>
            </TouchableOpacity>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.bgPage },
  topRow: {
    flexDirection: 'row',
    gap: 10,
    padding: 14,
    backgroundColor: '#FFF',
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.bgPage,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    height: 44,
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 14, color: colors.textMain },
  addBtn: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  list: { padding: 14, gap: 10 },
  empty: { textAlign: 'center', color: colors.textMuted, marginTop: 32 },
  card: {
    backgroundColor: '#FFF',
    borderRadius: radius.md,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  name: { fontSize: 15, fontWeight: '700', color: colors.secondary },
  meta: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
});
