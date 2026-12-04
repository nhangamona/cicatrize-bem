import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../../services/api';
import { colors, radius } from '../../theme';
import type { Etapa } from '../../types';

export default function PacienteEnviarEtapaScreen({
  route,
  navigation,
}: {
  route: { params: { etapa: Etapa } };
  navigation: any;
}) {
  const { etapa } = route.params;

  const [fotoUri, setFotoUri] = useState<string | null>(null);
  const [intensidadeDor, setIntensidadeDor] = useState<number>(0);
  const [evolucaoDor, setEvolucaoDor] = useState<'melhorando' | 'piorando'>('melhorando');
  const [feridaSangrando, setFeridaSangrando] = useState(false);
  const [secrecaoPus, setSecrecaoPus] = useState(false);
  const [inchaco, setInchaco] = useState(false);
  const [hematoma, setHematoma] = useState(false);
  const [pontoSolto, setPontoSolto] = useState(false);
  const [febreCalafrios, setFebreCalafrios] = useState(false);
  const [conseguiuCurativo, setConseguiuCurativo] = useState(true);
  const [percepcaoGeral, setPercepcaoGeral] = useState<'melhor' | 'igual' | 'pior'>('melhor');
  const [mensagem, setMensagem] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const tirarFoto = async () => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Permissão negada', 'Autorize o acesso à câmera nas configurações do celular para tirar a foto.');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      quality: 0.75,
      allowsEditing: false,
    });
    if (!result.canceled && result.assets[0]) {
      setFotoUri(result.assets[0].uri);
    }
  };

  const escolherGaleria = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Permissão negada', 'Autorize o acesso à galeria de fotos para selecionar uma imagem.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.75,
      allowsEditing: false,
    });
    if (!result.canceled && result.assets[0]) {
      setFotoUri(result.assets[0].uri);
    }
  };

  const enviar = async () => {
    if (!fotoUri) {
      Alert.alert('Foto obrigatória', 'Tire uma foto ou escolha uma imagem da ferida antes de enviar.');
      return;
    }
    setSubmitting(true);
    try {
      const formData = new FormData();
      if (Platform.OS === 'web') {
        const blob = await (await fetch(fotoUri)).blob();
        formData.append('foto', blob, `ferida_${etapa.label}.jpg`);
      } else {
        formData.append('foto', {
          uri: fotoUri,
          name: `ferida_${etapa.label}.jpg`,
          type: 'image/jpeg',
        } as any);
      }
      formData.append('intensidade_dor', String(intensidadeDor));
      if (intensidadeDor > 0) {
        formData.append('evolucao_dor', evolucaoDor);
      }
      formData.append('ferida_sangrando', String(feridaSangrando));
      formData.append('secrecao_pus', String(secrecaoPus));
      formData.append('inchaco', String(inchaco));
      formData.append('hematoma', String(hematoma));
      formData.append('ponto_solto_ferida_abriu', String(pontoSolto));
      formData.append('febre_calafrios', String(febreCalafrios));
      formData.append('conseguiu_curativo', String(conseguiuCurativo));
      formData.append('percepcao_geral', percepcaoGeral);
      formData.append('mensagem_opcional', mensagem.trim());

      const res = await api.pacienteEnviarEtapa(etapa.id, formData);
      Alert.alert('Envio concluído!', res.message, [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (err: any) {
      Alert.alert('Erro no envio', err?.message || 'Não foi possível enviar os dados.');
    } finally {
      setSubmitting(false);
    }
  };

  const sintomas: { label: string; value: boolean; setter: (v: boolean) => void; alerta?: boolean }[] = [
    { label: 'Ferida está sangrando?', value: feridaSangrando, setter: setFeridaSangrando, alerta: true },
    { label: 'Presença de secreção ou pus?', value: secrecaoPus, setter: setSecrecaoPus, alerta: true },
    { label: 'Inchaço na região?', value: inchaco, setter: setInchaco },
    { label: 'Mancha roxa / hematoma?', value: hematoma, setter: setHematoma },
    { label: 'Ponto solto ou ferida abriu?', value: pontoSolto, setter: setPontoSolto, alerta: true },
    { label: 'Febre ou calafrios?', value: febreCalafrios, setter: setFebreCalafrios, alerta: true },
    { label: 'Conseguiu realizar o curativo corretamente?', value: conseguiuCurativo, setter: setConseguiuCurativo },
  ];

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      {/* Seção 1: Foto */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>1. Foto da ferida ({etapa.label})</Text>
        <Text style={styles.sectionSub}>
          Use boa iluminação natural, mantenha o foco nítido e enquadre bem a região operada.
        </Text>

        {fotoUri ? (
          <View style={styles.previewWrap}>
            <Image source={{ uri: fotoUri }} style={styles.previewImg} resizeMode="cover" />
            <TouchableOpacity style={styles.removeBtn} onPress={() => setFotoUri(null)}>
              <Ionicons name="close-circle" size={28} color="#EF4444" />
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.uploadBox}>
            <Ionicons name="camera-outline" size={34} color={colors.primary} style={{ marginBottom: 10 }} />
            <TouchableOpacity style={styles.cameraBtn} onPress={tirarFoto}>
              <Ionicons name="camera" size={18} color="#FFF" />
              <Text style={styles.cameraBtnText}>Tirar foto agora</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.galleryBtn} onPress={escolherGaleria}>
              <Ionicons name="images-outline" size={18} color={colors.textMain} />
              <Text style={styles.galleryBtnText}>Escolher da galeria</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* Seção 2: Dor */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>2. Escala de dor (0 a 10)</Text>
        <Text style={styles.sectionSub}>0 = Sem dor • 10 = Dor muito intensa</Text>
        <View style={styles.painRow}>
          {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => (
            <TouchableOpacity
              key={num}
              style={[
                styles.painBtn,
                intensidadeDor === num && styles.painBtnActive,
                intensidadeDor === num && num >= 7 && { backgroundColor: colors.danger, borderColor: colors.danger },
              ]}
              onPress={() => setIntensidadeDor(num)}
            >
              <Text style={[styles.painText, intensidadeDor === num && { color: '#FFF' }]}>{num}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {intensidadeDor > 0 && (
          <View style={{ marginTop: 14 }}>
            <Text style={styles.smallLabel}>A dor está:</Text>
            <View style={styles.pillRow}>
              {(['melhorando', 'piorando'] as const).map((op) => (
                <TouchableOpacity
                  key={op}
                  style={[styles.pill, evolucaoDor === op && styles.pillActive]}
                  onPress={() => setEvolucaoDor(op)}
                >
                  <Text style={[styles.pillText, evolucaoDor === op && styles.pillTextActive]}>
                    {op === 'melhorando' ? 'Melhorando' : 'Piorando'}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}
      </View>

      {/* Seção 3: Sintomas */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>3. Sintomas observados</Text>
        {sintomas.map((item) => (
          <View key={item.label} style={styles.switchRow}>
            <Text style={styles.switchLabel}>{item.label}</Text>
            <Switch
              value={item.value}
              onValueChange={item.setter}
              trackColor={{ false: '#CBD5E1', true: item.alerta ? '#FCA5A5' : '#80CBC4' }}
              thumbColor={item.value ? (item.alerta ? colors.danger : colors.primary) : '#F8FAFC'}
            />
          </View>
        ))}
      </View>

      {/* Seção 4: Percepção e Mensagem */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>4. Como você sente a evolução geral?</Text>
        <View style={styles.pillRow}>
          {(['melhor', 'igual', 'pior'] as const).map((op) => (
            <TouchableOpacity
              key={op}
              style={[styles.pill, percepcaoGeral === op && styles.pillActive]}
              onPress={() => setPercepcaoGeral(op)}
            >
              <Text style={[styles.pillText, percepcaoGeral === op && styles.pillTextActive]}>
                {op === 'melhor' ? 'Melhor' : op === 'igual' ? 'Igual' : 'Pior'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={[styles.smallLabel, { marginTop: 14 }]}>Mensagem para o médico (opcional)</Text>
        <TextInput
          style={styles.textarea}
          multiline
          maxLength={200}
          placeholder="Descreva qualquer dúvida ou observação..."
          value={mensagem}
          onChangeText={setMensagem}
        />
        <Text style={styles.counter}>{mensagem.length}/200</Text>
      </View>

      <TouchableOpacity
        style={[styles.submitBtn, submitting && { opacity: 0.7 }]}
        onPress={enviar}
        disabled={submitting}
      >
        {submitting ? (
          <ActivityIndicator color="#FFF" />
        ) : (
          <Text style={styles.submitBtnText}>Enviar foto e questionário</Text>
        )}
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.bgPage },
  content: { padding: 16, paddingBottom: 40 },
  card: {
    backgroundColor: '#FFF',
    borderRadius: radius.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 14,
  },
  sectionTitle: { fontSize: 15, fontWeight: '800', color: colors.secondary, marginBottom: 4 },
  sectionSub: { fontSize: 12, color: colors.textMuted, marginBottom: 12 },
  uploadBox: {
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: '#CBD5E1',
    borderRadius: radius.md,
    padding: 20,
    alignItems: 'center',
    backgroundColor: '#FAFAFA',
    gap: 10,
  },
  cameraBtn: {
    width: '100%',
    backgroundColor: colors.primary,
    paddingVertical: 12,
    borderRadius: radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  cameraBtnText: { color: '#FFF', fontWeight: '700', fontSize: 14 },
  galleryBtn: {
    width: '100%',
    backgroundColor: '#FFF',
    borderWidth: 1.5,
    borderColor: colors.border,
    paddingVertical: 11,
    borderRadius: radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  galleryBtnText: { color: colors.textMain, fontWeight: '600', fontSize: 14 },
  previewWrap: { position: 'relative', borderRadius: radius.md, overflow: 'hidden' },
  previewImg: { width: '100%', height: 240, borderRadius: radius.md },
  removeBtn: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: '#FFF',
    borderRadius: 16,
  },
  painRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  painBtn: {
    width: 40,
    height: 40,
    borderRadius: radius.sm,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFF',
  },
  painBtnActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  painText: { fontSize: 14, fontWeight: '700', color: colors.textMain },
  smallLabel: { fontSize: 13, fontWeight: '700', color: colors.textMain, marginBottom: 8 },
  pillRow: { flexDirection: 'row', gap: 8 },
  pill: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
  },
  pillActive: { backgroundColor: colors.primaryLight, borderColor: colors.primary },
  pillText: { fontSize: 13, fontWeight: '600', color: colors.textMuted },
  pillTextActive: { color: colors.primaryDark, fontWeight: '700' },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    gap: 10,
  },
  switchLabel: { flex: 1, fontSize: 14, color: colors.textMain },
  textarea: {
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: 12,
    minHeight: 80,
    textAlignVertical: 'top',
    fontSize: 14,
    color: colors.textMain,
  },
  counter: { textAlign: 'right', fontSize: 11, color: colors.textMuted, marginTop: 4 },
  submitBtn: {
    backgroundColor: colors.primary,
    height: 54,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitBtnText: { color: '#FFF', fontSize: 16, fontWeight: '800' },
});
