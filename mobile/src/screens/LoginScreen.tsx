import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { colors, radius } from '../theme';
import { maskCpf } from '../utils/format';

export default function LoginScreen({ navigation }: { navigation: any }) {
  const { login } = useAuth();
  const [cpf, setCpf] = useState('');
  const [senha, setSenha] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleLogin = async () => {
    if (!cpf.trim() || !senha) {
      Alert.alert('Campos obrigatórios', 'Digite seu CPF e sua senha para entrar.');
      return;
    }
    setSubmitting(true);
    try {
      await login(cpf, senha);
    } catch (err: any) {
      Alert.alert('Não foi possível entrar', err?.message || 'Verifique seus dados e tente novamente.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={styles.container}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.header}>
            <Image
              source={require('../../assets/logo_cicatrizebem.png')}
              style={styles.logo}
              resizeMode="contain"
            />
            <View style={styles.dividerRow}>
              <View style={styles.dot} />
              <View style={styles.line} />
            </View>
            <Text style={styles.subtitle}>Telemonitoramento pós-operatório</Text>
            <Text style={styles.subDesc}>em cirurgia dermatológica</Text>
          </View>

          <View style={styles.form}>
            <Text style={styles.label}>CPF</Text>
            <View style={styles.inputBox}>
              <Ionicons name="person-outline" size={20} color={colors.textMuted} />
              <TextInput
                style={styles.input}
                placeholder="000.000.000-00"
                placeholderTextColor={colors.textLight}
                keyboardType="numeric"
                value={cpf}
                onChangeText={(t) => setCpf(maskCpf(t))}
                autoCapitalize="none"
              />
            </View>

            <Text style={styles.label}>Senha</Text>
            <View style={styles.inputBox}>
              <Ionicons name="lock-closed-outline" size={20} color={colors.textMuted} />
              <TextInput
                style={styles.input}
                placeholder="Digite sua senha"
                placeholderTextColor={colors.textLight}
                secureTextEntry={!showPassword}
                value={senha}
                onChangeText={setSenha}
                autoCapitalize="none"
              />
              <TouchableOpacity onPress={() => setShowPassword((v) => !v)}>
                <Ionicons
                  name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                  size={20}
                  color={colors.textMuted}
                />
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={styles.forgotBtn}
              onPress={() =>
                Alert.alert(
                  'Esqueci minha senha',
                  'Entre em contato com o Serviço de Dermatologia da UEPA para redefinir sua senha.'
                )
              }
            >
              <Text style={styles.forgotText}>Esqueci minha senha</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.primaryBtn, submitting && { opacity: 0.7 }]}
              onPress={handleLogin}
              disabled={submitting}
            >
              {submitting ? (
                <ActivityIndicator color="#FFF" />
              ) : (
                <Text style={styles.primaryBtnText}>Entrar</Text>
              )}
            </TouchableOpacity>

            <View style={styles.orRow}>
              <View style={styles.orLine} />
              <Text style={styles.orText}>ou</Text>
              <View style={styles.orLine} />
            </View>

            <TouchableOpacity
              style={styles.registerBtn}
              onPress={() => navigation.navigate('CadastroMedico')}
            >
              <Text style={styles.registerPrompt}>
                É médico? <Text style={styles.registerLink}>Criar nova conta de médico</Text>
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.footer}>
            <Image
              source={require('../../assets/logo_cipe.png')}
              style={styles.instLogo}
              resizeMode="contain"
            />
            <Image
              source={require('../../assets/logo_uepa.png')}
              style={styles.instLogo}
              resizeMode="contain"
            />
            <Image
              source={require('../../assets/logo_capes.png')}
              style={styles.instLogo}
              resizeMode="contain"
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#FFFFFF' },
  container: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingVertical: 20,
    justifyContent: 'space-between',
  },
  header: { alignItems: 'center', marginTop: 12, marginBottom: 24 },
  logo: { width: 200, height: 110, marginBottom: 8 },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    width: 140,
    marginVertical: 8,
  },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.primary, marginRight: 6 },
  line: { flex: 1, height: 2, backgroundColor: colors.primaryLight },
  subtitle: { fontSize: 15, fontWeight: '700', color: colors.secondary },
  subDesc: { fontSize: 13, color: colors.textMuted, marginTop: 2 },
  form: { width: '100%' },
  label: { fontSize: 13, fontWeight: '700', color: colors.textMain, marginBottom: 6, marginTop: 12 },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    backgroundColor: '#FAFCFC',
    height: 50,
    gap: 10,
  },
  input: { flex: 1, fontSize: 15, color: colors.textMain },
  forgotBtn: { alignSelf: 'center', marginVertical: 14 },
  forgotText: { color: colors.primary, fontSize: 13, fontWeight: '600', textDecorationLine: 'underline' },
  primaryBtn: {
    backgroundColor: colors.primary,
    height: 52,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 2,
  },
  primaryBtnText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  orRow: { flexDirection: 'row', alignItems: 'center', marginVertical: 18, gap: 10 },
  orLine: { flex: 1, height: 1, backgroundColor: colors.border },
  orText: { fontSize: 13, color: colors.textMuted },
  registerBtn: { alignItems: 'center', paddingVertical: 6 },
  registerPrompt: { fontSize: 14, color: colors.textMain },
  registerLink: { color: colors.primary, fontWeight: '700', textDecorationLine: 'underline' },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    marginTop: 28,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  instLogo: { width: 82, height: 42 },
});
