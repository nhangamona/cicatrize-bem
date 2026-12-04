import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import { colors, radius } from '../../theme';

export default function PacienteTermoScreen() {
  const { updateUser, logout } = useAuth();
  const [aceito, setAceito] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleConfirmar = async () => {
    if (!aceito) {
      Alert.alert('Confirmação necessária', 'Marque a caixa concordando com os termos para continuar.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.aceitarTermo();
      updateUser(res.usuario);
    } catch (err: any) {
      Alert.alert('Erro', err?.message || 'Não foi possível registrar o aceite do termo.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.header}>
          <Image
            source={require('../../../assets/logo_cicatrizebem.png')}
            style={styles.logo}
            resizeMode="contain"
          />
          <Text style={styles.title}>Termo de Consentimento Livre e Esclarecido (TCLE)</Text>
          <Text style={styles.sub}>Serviço de Dermatologia da Universidade do Estado do Pará (UEPA)</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.p}>
            <Text style={styles.bold}>Prezado(a) Paciente,</Text>
          </Text>
          <Text style={styles.p}>
            Você está sendo convidado(a) a utilizar o sistema <Text style={styles.bold}>Cicatrize Bem</Text>,
            uma plataforma de telemonitoramento pós-operatório em cirurgia dermatológica desenvolvida pelo
            Programa de Mestrado em Cirurgia e Pesquisa Experimental (CIPE) da{' '}
            <Text style={styles.bold}>Universidade do Estado do Pará (UEPA)</Text>.
          </Text>

          <Text style={styles.heading}>1. Objetivo do Acompanhamento Remoto</Text>
          <Text style={styles.p}>
            O telemonitoramento visa acompanhar a cicatrização da sua ferida cirúrgica ao longo de 28 dias
            pós-operatórios (D0, D3, D7, D14 e D28), permitindo que você envie fotografias da lesão e responda
            a perguntas simples sobre sintomas (dor, sangramento, inchaço, secreção ou febre).
          </Text>

          <Text style={styles.heading}>2. Sigilo Médico e Proteção de Dados (LGPD)</Text>
          <Text style={styles.p}>
            Suas fotografias e informações clínicas serão tratadas com absoluto sigilo médico e
            confidencialidade, conforme as resoluções de Telemedicina do Conselho Federal de Medicina (CFM) e
            a Lei Geral de Proteção de Dados (LGPD). As imagens serão visualizadas exclusivamente pela equipe
            dermatológica responsável pelo seu cuidado.
          </Text>

          <Text style={styles.heading}>3. Caráter Complementar e Emergências</Text>
          <Text style={styles.p}>
            O telemonitoramento não substitui o atendimento presencial em situações de urgência. Caso sinta
            dor súbita intensa, sangramento incontrolável ou febre alta persistente, procure imediatamente a
            unidade de pronto atendimento mais próxima.
          </Text>

          <Text style={styles.heading}>4. Voluntariedade</Text>
          <Text style={styles.p}>
            Sua participação é inteiramente voluntária e gratuita, sem qualquer prejuízo ao seu tratamento e
            consultas presenciais no ambulatório de Dermatologia da UEPA.
          </Text>
        </View>

        <TouchableOpacity style={styles.checkboxRow} onPress={() => setAceito((v) => !v)}>
          <Ionicons
            name={aceito ? 'checkbox' : 'square-outline'}
            size={24}
            color={aceito ? colors.primary : colors.textMuted}
          />
          <Text style={styles.checkboxText}>
            Li e concordo com os termos de telemonitoramento e com o compartilhamento seguro de fotografias da
            ferida cirúrgica.
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.btn, (!aceito || submitting) && { opacity: 0.6 }]}
          onPress={handleConfirmar}
          disabled={!aceito || submitting}
        >
          {submitting ? (
            <ActivityIndicator color="#FFF" />
          ) : (
            <Text style={styles.btnText}>Concordar e Acessar o Sistema</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity style={styles.logoutBtn} onPress={logout}>
          <Text style={styles.logoutText}>Sair da conta</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bgPage },
  container: { padding: 20, paddingBottom: 36 },
  header: { alignItems: 'center', marginBottom: 16 },
  logo: { width: 120, height: 60, marginBottom: 8 },
  title: { fontSize: 16, fontWeight: '800', color: colors.secondary, textAlign: 'center' },
  sub: { fontSize: 12, color: colors.textMuted, textAlign: 'center', marginTop: 4 },
  card: {
    backgroundColor: '#FFF',
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    marginBottom: 18,
  },
  heading: { fontSize: 13, fontWeight: '700', color: colors.secondary, marginTop: 10, marginBottom: 4 },
  p: { fontSize: 13, lineHeight: 20, color: '#334155', marginBottom: 8 },
  bold: { fontWeight: '700' },
  checkboxRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginBottom: 20 },
  checkboxText: { flex: 1, fontSize: 13, fontWeight: '600', color: colors.textMain, lineHeight: 19 },
  btn: {
    backgroundColor: colors.primary,
    height: 52,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnText: { color: '#FFF', fontSize: 15, fontWeight: '700' },
  logoutBtn: { alignItems: 'center', marginTop: 16 },
  logoutText: { color: colors.textMuted, fontSize: 13, fontWeight: '600' },
});
