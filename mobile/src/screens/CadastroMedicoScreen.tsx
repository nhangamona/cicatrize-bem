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
import { SafeAreaView } from 'react-native-safe-area-context';
import { api } from '../services/api';
import { colors, radius } from '../theme';
import type { LocalAtendimento } from '../types';
import { dateBRToISO, maskCpf, maskDateBR } from '../utils/format';

export default function CadastroMedicoScreen({ navigation }: { navigation: any }) {
  const [nome, setNome] = useState('');
  const [cpf, setCpf] = useState('');
  const [email, setEmail] = useState('');
  const [dataNasc, setDataNasc] = useState('');
  const [crm, setCrm] = useState('');
  const [ufCrm, setUfCrm] = useState('PA');
  const [tipoPerfil, setTipoPerfil] = useState<'residente' | 'staff'>('residente');
  const [senha, setSenha] = useState('');
  const [locais, setLocais] = useState<LocalAtendimento[]>([]);
  const [locaisSelecionados, setLocaisSelecionados] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    api
      .locais()
      .then((res) => setLocais(res.locais))
      .catch(() => {});
  }, []);

  const toggleLocal = (id: string) => {
    setLocaisSelecionados((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSubmit = async () => {
    if (!nome.trim() || !cpf.trim() || !email.trim() || !dataNasc.trim() || !crm.trim() || !senha) {
      Alert.alert('Campos obrigatórios', 'Preencha todos os campos para concluir o cadastro.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.cadastroMedico({
        nome_completo: nome.trim(),
        cpf,
        email: email.trim(),
        data_nascimento: dateBRToISO(dataNasc.trim()),
        crm: crm.trim(),
        uf_crm: ufCrm.trim().toUpperCase() || 'PA',
        tipo_perfil: tipoPerfil,
        senha,
        locais_atendimento: locaisSelecionados,
      });
      Alert.alert('Cadastro enviado', res.message, [
        { text: 'Voltar ao Login', onPress: () => navigation.goBack() },
      ]);
    } catch (err: any) {
      Alert.alert('Erro no cadastro', err?.message || 'Não foi possível enviar o cadastro.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <Text style={styles.infoBanner}>
          Após o cadastro, o administrador do Cicatrize Bem aprovará seu acesso no painel administrativo.
        </Text>

        <Text style={styles.label}>Nome completo *</Text>
        <TextInput style={styles.input} value={nome} onChangeText={setNome} placeholder="Dr(a). Nome Completo" />

        <Text style={styles.label}>CPF *</Text>
        <TextInput
          style={styles.input}
          value={cpf}
          onChangeText={(t) => setCpf(maskCpf(t))}
          keyboardType="numeric"
          placeholder="000.000.000-00"
        />

        <Text style={styles.label}>E-mail *</Text>
        <TextInput
          style={styles.input}
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          placeholder="medico@uepa.br"
        />

        <Text style={styles.label}>Data de nascimento *</Text>
        <TextInput
          style={styles.input}
          value={dataNasc}
          onChangeText={(t) => setDataNasc(maskDateBR(t))}
          keyboardType="numeric"
          placeholder="DD/MM/AAAA"
        />

        <View style={styles.row}>
          <View style={{ flex: 2 }}>
            <Text style={styles.label}>CRM *</Text>
            <TextInput style={styles.input} value={crm} onChangeText={setCrm} keyboardType="numeric" placeholder="12345" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>UF *</Text>
            <TextInput
              style={styles.input}
              value={ufCrm}
              onChangeText={(t) => setUfCrm(t.toUpperCase().slice(0, 2))}
              placeholder="PA"
            />
          </View>
        </View>

        <Text style={styles.label}>Perfil profissional *</Text>
        <View style={styles.row}>
          {(['residente', 'staff'] as const).map((perfil) => (
            <TouchableOpacity
              key={perfil}
              style={[styles.pill, tipoPerfil === perfil && styles.pillActive]}
              onPress={() => setTipoPerfil(perfil)}
            >
              <Text style={[styles.pillText, tipoPerfil === perfil && styles.pillTextActive]}>
                {perfil === 'residente' ? 'Residente' : 'Staff / Preceptor'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {locais.length > 0 && (
          <>
            <Text style={styles.label}>Locais de atendimento</Text>
            <View style={styles.locaisBox}>
              {locais.map((loc) => {
                const selected = locaisSelecionados.includes(loc.id);
                return (
                  <TouchableOpacity
                    key={loc.id}
                    style={[styles.localChip, selected && styles.localChipActive]}
                    onPress={() => toggleLocal(loc.id)}
                  >
                    <Text style={[styles.localText, selected && styles.localTextActive]}>
                      {selected ? '✓ ' : ''}
                      {loc.nome} ({loc.municipio}/{loc.uf})
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </>
        )}

        <Text style={styles.label}>Senha de acesso (mín. 6 caracteres) *</Text>
        <TextInput
          style={styles.input}
          value={senha}
          onChangeText={setSenha}
          secureTextEntry
          placeholder="Crie uma senha"
        />

        <TouchableOpacity
          style={[styles.submitBtn, submitting && { opacity: 0.7 }]}
          onPress={handleSubmit}
          disabled={submitting}
        >
          {submitting ? (
            <ActivityIndicator color="#FFF" />
          ) : (
            <Text style={styles.submitText}>Solicitar cadastro médico</Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bgPage },
  container: { padding: 20, paddingBottom: 40 },
  infoBanner: {
    backgroundColor: colors.infoBg,
    color: colors.secondary,
    fontSize: 13,
    padding: 12,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: '#BAE6FD',
    marginBottom: 12,
  },
  label: { fontSize: 13, fontWeight: '700', color: colors.textMain, marginTop: 12, marginBottom: 6 },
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
  row: { flexDirection: 'row', gap: 10 },
  pill: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: '#FFF',
    alignItems: 'center',
  },
  pillActive: { backgroundColor: colors.primaryLight, borderColor: colors.primary },
  pillText: { fontSize: 14, fontWeight: '600', color: colors.textMuted },
  pillTextActive: { color: colors.primaryDark },
  locaisBox: { gap: 8 },
  localChip: {
    padding: 12,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: '#FFF',
  },
  localChipActive: { borderColor: colors.primary, backgroundColor: colors.primaryLight },
  localText: { fontSize: 13, color: colors.textMain },
  localTextActive: { color: colors.primaryDark, fontWeight: '700' },
  submitBtn: {
    marginTop: 24,
    backgroundColor: colors.primary,
    height: 52,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitText: { color: '#FFF', fontSize: 16, fontWeight: '700' },
});
