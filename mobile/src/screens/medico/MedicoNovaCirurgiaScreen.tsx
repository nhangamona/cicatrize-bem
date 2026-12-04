import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { api } from '../../services/api';
import { colors, radius } from '../../theme';
import type { LocalAtendimento, Paciente } from '../../types';
import { dateBRToISO, formatDateBR, maskDateBR } from '../../utils/format';

export default function MedicoNovaCirurgiaScreen({
  route,
  navigation,
}: {
  route?: { params?: { pacienteId?: string } };
  navigation: any;
}) {
  const preselectedId = route?.params?.pacienteId || '';
  const [pacientes, setPacientes] = useState<Paciente[]>([]);
  const [locais, setLocais] = useState<LocalAtendimento[]>([]);
  const [pacienteId, setPacienteId] = useState(preselectedId);
  const [tipoCirurgia, setTipoCirurgia] = useState('');
  const [localizacao, setLocalizacao] = useState('');
  const [localId, setLocalId] = useState('');
  const [dataCirurgia, setDataCirurgia] = useState(
    formatDateBR(new Date().toISOString().slice(0, 10))
  );
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    Promise.all([api.medicoPacientes(), api.locais()])
      .then(([pRes, lRes]) => {
        setPacientes(pRes.pacientes);
        setLocais(lRes.locais);
        if (!preselectedId && pRes.pacientes[0]) setPacienteId(pRes.pacientes[0].id);
        if (lRes.locais[0]) setLocalId(lRes.locais[0].id);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [preselectedId]);

  const handleSalvar = async () => {
    if (!pacienteId || !tipoCirurgia.trim() || !dataCirurgia.trim()) {
      Alert.alert('Campos obrigatórios', 'Selecione o paciente e informe o procedimento e a data.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.medicoCriarCirurgia({
        paciente_id: pacienteId,
        tipo_cirurgia: tipoCirurgia.trim(),
        localizacao_lesao: localizacao.trim(),
        local_atendimento_id: localId || undefined,
        data_cirurgia: dateBRToISO(dataCirurgia.trim()),
      });
      Alert.alert('Protocolo D0–D28 criado!', res.message, [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (err: any) {
      Alert.alert('Erro', err?.message || 'Não foi possível registrar a cirurgia.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Text style={styles.label}>Paciente *</Text>
      {pacientes.length === 0 ? (
        <Text style={styles.empty}>Cadastre um paciente primeiro na aba Pacientes.</Text>
      ) : (
        <View style={{ gap: 8 }}>
          {pacientes.map((p) => (
            <TouchableOpacity
              key={p.id}
              style={[styles.chip, pacienteId === p.id && styles.chipActive]}
              onPress={() => setPacienteId(p.id)}
            >
              <Text style={[styles.chipText, pacienteId === p.id && styles.chipTextActive]}>
                {pacienteId === p.id ? '✓ ' : ''}
                {p.nome_completo} ({p.municipio})
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      <Text style={styles.label}>Tipo de cirurgia dermatológica *</Text>
      <TextInput
        style={styles.input}
        value={tipoCirurgia}
        onChangeText={setTipoCirurgia}
        placeholder="Ex: Exérese de CBC com retalho de avanço"
      />

      <Text style={styles.label}>Localização anatômica da lesão</Text>
      <TextInput
        style={styles.input}
        value={localizacao}
        onChangeText={setLocalizacao}
        placeholder="Ex: Asa nasal direita, região frontal..."
      />

      <Text style={styles.label}>Data da cirurgia *</Text>
      <TextInput
        style={styles.input}
        value={dataCirurgia}
        onChangeText={(t) => setDataCirurgia(maskDateBR(t))}
        keyboardType="numeric"
        placeholder="DD/MM/AAAA"
      />

      {locais.length > 0 && (
        <>
          <Text style={styles.label}>Local de atendimento</Text>
          <View style={{ gap: 8 }}>
            {locais.map((l) => (
              <TouchableOpacity
                key={l.id}
                style={[styles.chip, localId === l.id && styles.chipActive]}
                onPress={() => setLocalId(l.id)}
              >
                <Text style={[styles.chipText, localId === l.id && styles.chipTextActive]}>
                  {localId === l.id ? '✓ ' : ''}
                  {l.nome}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </>
      )}

      <TouchableOpacity
        style={[styles.btn, (submitting || pacientes.length === 0) && { opacity: 0.6 }]}
        onPress={handleSalvar}
        disabled={submitting || pacientes.length === 0}
      >
        {submitting ? (
          <ActivityIndicator color="#FFF" />
        ) : (
          <Text style={styles.btnText}>Registrar cirurgia e gerar D0–D28</Text>
        )}
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.bgPage },
  content: { padding: 16, paddingBottom: 40 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  empty: { fontSize: 13, color: colors.danger, marginBottom: 12 },
  label: { fontSize: 13, fontWeight: '700', color: colors.textMain, marginTop: 14, marginBottom: 6 },
  input: {
    backgroundColor: '#FFF',
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    height: 48,
    fontSize: 15,
    color: colors.textMain,
  },
  chip: {
    padding: 12,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: '#FFF',
  },
  chipActive: { borderColor: colors.primary, backgroundColor: colors.primaryLight },
  chipText: { fontSize: 13, color: colors.textMain },
  chipTextActive: { color: colors.primaryDark, fontWeight: '700' },
  btn: {
    marginTop: 24,
    backgroundColor: colors.primary,
    height: 52,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnText: { color: '#FFF', fontSize: 15, fontWeight: '700' },
});
