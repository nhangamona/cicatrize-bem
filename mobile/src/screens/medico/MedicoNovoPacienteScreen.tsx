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
import type { LocalAtendimento } from '../../types';
import { dateBRToISO, maskCpf, maskDateBR } from '../../utils/format';

export default function MedicoNovoPacienteScreen({ navigation }: { navigation: any }) {
  const [nome, setNome] = useState('');
  const [cpf, setCpf] = useState('');
  const [cartaoSus, setCartaoSus] = useState('');
  const [email, setEmail] = useState('');
  const [dataNasc, setDataNasc] = useState('');
  const [telefone, setTelefone] = useState('');
  const [cep, setCep] = useState('');
  const [endereco, setEndereco] = useState('');
  const [municipio, setMunicipio] = useState('');
  const [locais, setLocais] = useState<LocalAtendimento[]>([]);
  const [localId, setLocalId] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    api
      .locais()
      .then((res) => {
        setLocais(res.locais);
        if (res.locais[0]) setLocalId(res.locais[0].id);
      })
      .catch(() => {});
  }, []);

  const handleSalvar = async () => {
    if (!nome.trim() || !cpf.trim() || !dataNasc.trim() || !telefone.trim() || !cep.trim() || !endereco.trim() || !municipio.trim()) {
      Alert.alert('Campos obrigatórios', 'Preencha todos os campos marcados com *.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.medicoCriarPaciente({
        nome_completo: nome.trim(),
        cpf,
        cartao_sus: cartaoSus.trim() || undefined,
        email: email.trim() || undefined,
        data_nascimento: dateBRToISO(dataNasc.trim()),
        cep,
        endereco: endereco.trim(),
        municipio: municipio.trim(),
        telefone: telefone.trim(),
        servico_atendimento: localId || undefined,
      });
      Alert.alert(
        'Paciente cadastrado!',
        `${res.paciente.nome_completo} foi cadastrado com sucesso.\n\nCPF: ${res.paciente.cpf}\nSenha gerada: ${res.senha_gerada}\n\nAnote ou informe esta senha ao paciente.`,
        [{ text: 'Concluir', onPress: () => navigation.goBack() }]
      );
    } catch (err: any) {
      Alert.alert('Erro', err?.message || 'Não foi possível cadastrar o paciente.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Text style={styles.label}>Nome completo *</Text>
      <TextInput style={styles.input} value={nome} onChangeText={setNome} placeholder="Nome do paciente" />

      <Text style={styles.label}>CPF *</Text>
      <TextInput
        style={styles.input}
        value={cpf}
        onChangeText={(t) => setCpf(maskCpf(t))}
        keyboardType="numeric"
        placeholder="000.000.000-00"
      />

      <Text style={styles.label}>Cartão SUS (opcional)</Text>
      <TextInput style={styles.input} value={cartaoSus} onChangeText={setCartaoSus} keyboardType="numeric" placeholder="15 dígitos" />

      <Text style={styles.label}>Data de nascimento *</Text>
      <TextInput
        style={styles.input}
        value={dataNasc}
        onChangeText={(t) => setDataNasc(maskDateBR(t))}
        keyboardType="numeric"
        placeholder="DD/MM/AAAA"
      />

      <Text style={styles.label}>Telefone / WhatsApp *</Text>
      <TextInput style={styles.input} value={telefone} onChangeText={setTelefone} keyboardType="phone-pad" placeholder="(91) 99999-9999" />

      <Text style={styles.label}>E-mail (opcional)</Text>
      <TextInput style={styles.input} value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" placeholder="paciente@email.com" />

      <Text style={styles.label}>CEP *</Text>
      <TextInput style={styles.input} value={cep} onChangeText={setCep} keyboardType="numeric" placeholder="66000000" />

      <Text style={styles.label}>Endereço *</Text>
      <TextInput style={styles.input} value={endereco} onChangeText={setEndereco} placeholder="Rua, número e bairro" />

      <Text style={styles.label}>Município *</Text>
      <TextInput style={styles.input} value={municipio} onChangeText={setMunicipio} placeholder="Ex: Belém - PA" />

      {locais.length > 0 && (
        <>
          <Text style={styles.label}>Serviço de atendimento</Text>
          <View style={{ gap: 8 }}>
            {locais.map((l) => (
              <TouchableOpacity
                key={l.id}
                style={[styles.localChip, localId === l.id && styles.localChipActive]}
                onPress={() => setLocalId(l.id)}
              >
                <Text style={[styles.localText, localId === l.id && styles.localTextActive]}>
                  {localId === l.id ? '✓ ' : ''}
                  {l.nome}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </>
      )}

      <TouchableOpacity
        style={[styles.btn, submitting && { opacity: 0.7 }]}
        onPress={handleSalvar}
        disabled={submitting}
      >
        {submitting ? (
          <ActivityIndicator color="#FFF" />
        ) : (
          <Text style={styles.btnText}>Cadastrar paciente e gerar senha</Text>
        )}
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.bgPage },
  content: { padding: 16, paddingBottom: 40 },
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
