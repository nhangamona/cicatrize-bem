import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../../services/api';
import { colors, radius } from '../../theme';
import type { Cirurgia, Mensagem } from '../../types';
import { formatDateTimeBR } from '../../utils/format';

export default function MedicoMensagensScreen({ navigation }: { navigation: any }) {
  const [conversas, setConversas] = useState<{ cirurgia: Cirurgia; ultima_mensagem: Mensagem | null }[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.medicoMensagens();
      setConversas(res.conversas);
    } catch {
      // ignora
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  return (
    <ScrollView
      style={styles.page}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={loadData} colors={[colors.primary]} />}
    >
      {loading && conversas.length === 0 ? (
        <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 32 }} />
      ) : conversas.length === 0 ? (
        <View style={styles.emptyBox}>
          <Ionicons name="chatbubbles-outline" size={40} color={colors.textLight} />
          <Text style={styles.emptyText}>Nenhuma conversa iniciada ainda.</Text>
        </View>
      ) : (
        conversas.map((item) => (
          <TouchableOpacity
            key={item.cirurgia.id}
            style={styles.card}
            onPress={() =>
              navigation.navigate('MedicoChat', {
                cirurgiaId: item.cirurgia.id,
                pacienteNome: item.cirurgia.paciente_nome,
              })
            }
          >
            <View style={styles.rowBetween}>
              <Text style={styles.name}>{item.cirurgia.paciente_nome}</Text>
              {item.ultima_mensagem && (
                <Text style={styles.time}>{formatDateTimeBR(item.ultima_mensagem.enviado_em)}</Text>
              )}
            </View>
            <Text style={styles.surg}>{item.cirurgia.tipo_cirurgia}</Text>
            {item.ultima_mensagem && (
              <Text style={styles.preview} numberOfLines={1}>
                {item.ultima_mensagem.remetente_tipo === 'medico' ? 'Você: ' : ''}
                {item.ultima_mensagem.conteudo}
              </Text>
            )}
          </TouchableOpacity>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.bgPage },
  content: { padding: 16, gap: 10 },
  emptyBox: { alignItems: 'center', marginTop: 48, gap: 8 },
  emptyText: { color: colors.textMuted, fontSize: 14 },
  card: {
    backgroundColor: '#FFF',
    borderRadius: radius.md,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  name: { fontSize: 15, fontWeight: '700', color: colors.secondary, flex: 1 },
  time: { fontSize: 11, color: colors.textMuted },
  surg: { fontSize: 12, color: colors.primaryDark, fontWeight: '600', marginTop: 2 },
  preview: { fontSize: 13, color: colors.textMuted, marginTop: 6 },
});
