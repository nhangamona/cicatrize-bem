import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Platform,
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
import type { Cirurgia, Mensagem } from '../../types';
import { formatDateTimeBR } from '../../utils/format';

export default function PacienteMensagensScreen() {
  const [cirurgia, setCirurgia] = useState<Cirurgia | null>(null);
  const [mensagens, setMensagens] = useState<Mensagem[]>([]);
  const [texto, setTexto] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  const loadChat = useCallback(async () => {
    try {
      const res = await api.pacienteMensagens();
      setCirurgia(res.cirurgia);
      setMensagens(res.mensagens);
    } catch {
      // ignora erro temporário
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadChat();
    }, [loadChat])
  );

  const enviar = async () => {
    if (!texto.trim()) return;
    setSending(true);
    try {
      const res = await api.pacienteEnviarMensagem({ conteudo: texto.trim() });
      setMensagens((prev) => [...prev, res.mensagem]);
      setTexto('');
    } catch (err: any) {
      Alert.alert('Erro', err?.message || 'Não foi possível enviar a mensagem.');
    } finally {
      setSending(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!cirurgia) {
    return (
      <View style={styles.center}>
        <Ionicons name="chatbubbles-outline" size={40} color={colors.textLight} />
        <Text style={styles.emptyText}>Nenhuma cirurgia ativa para conversar com a equipe.</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.page}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={90}
    >
      <View style={styles.banner}>
        <Text style={styles.bannerTitle}>{cirurgia.medico_nome}</Text>
        <Text style={styles.bannerSub}>{cirurgia.tipo_cirurgia}</Text>
      </View>

      <FlatList
        data={mensagens}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        onRefresh={loadChat}
        refreshing={loading}
        ListEmptyComponent={
          <Text style={styles.emptyChat}>Envie sua primeira mensagem para a equipe médica.</Text>
        }
        renderItem={({ item }) => {
          const isMine = item.remetente_tipo === 'paciente';
          return (
            <View style={[styles.bubble, isMine ? styles.sent : styles.received]}>
              <Text style={[styles.msgText, isMine && { color: '#FFF' }]}>{item.conteudo}</Text>
              <Text style={[styles.timeText, isMine && { color: '#CCFBF1' }]}>
                {formatDateTimeBR(item.enviado_em)}
              </Text>
            </View>
          );
        }}
      />

      <View style={styles.inputBar}>
        <TextInput
          style={styles.input}
          placeholder="Escreva sua mensagem..."
          value={texto}
          onChangeText={setTexto}
          multiline
        />
        <TouchableOpacity
          style={[styles.sendBtn, (!texto.trim() || sending) && { opacity: 0.5 }]}
          onPress={enviar}
          disabled={!texto.trim() || sending}
        >
          <Ionicons name="send" size={18} color="#FFF" />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.bgPage },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 10 },
  emptyText: { color: colors.textMuted, textAlign: 'center', fontSize: 14 },
  banner: {
    backgroundColor: '#FFF',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  bannerTitle: { fontSize: 14, fontWeight: '700', color: colors.secondary },
  bannerSub: { fontSize: 12, color: colors.textMuted },
  list: { padding: 14, gap: 10, flexGrow: 1 },
  emptyChat: { textAlign: 'center', color: colors.textMuted, marginTop: 32, fontSize: 13 },
  bubble: { maxWidth: '82%', padding: 12, borderRadius: radius.md },
  sent: { alignSelf: 'flex-end', backgroundColor: colors.primary, borderBottomRightRadius: 2 },
  received: {
    alignSelf: 'flex-start',
    backgroundColor: '#FFF',
    borderWidth: 1,
    borderColor: colors.border,
    borderBottomLeftRadius: 2,
  },
  msgText: { fontSize: 14, color: colors.textMain, lineHeight: 20 },
  timeText: { fontSize: 10, color: colors.textMuted, marginTop: 4, textAlign: 'right' },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    padding: 10,
    backgroundColor: '#FFF',
    borderTopWidth: 1,
    borderTopColor: colors.border,
    gap: 8,
  },
  input: {
    flex: 1,
    backgroundColor: colors.bgPage,
    borderRadius: radius.lg,
    paddingHorizontal: 14,
    paddingVertical: 10,
    maxHeight: 100,
    fontSize: 14,
    color: colors.textMain,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
