import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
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
import type { VideoEducativo } from '../../types';

const CATEGORIAS = [
  { key: 'todos', label: 'Todos' },
  { key: 'curativos', label: 'Curativos' },
  { key: 'cuidados', label: 'Cuidados' },
  { key: 'complicacoes', label: 'Complicações' },
  { key: 'outros', label: 'Outros' },
];

export default function PacienteVideosScreen() {
  const [categoria, setCategoria] = useState('todos');
  const [videos, setVideos] = useState<VideoEducativo[]>([]);
  const [loading, setLoading] = useState(true);

  const loadVideos = useCallback(async (cat: string) => {
    setLoading(true);
    try {
      const res = await api.pacienteVideos(cat);
      setVideos(res.videos);
    } catch {
      setVideos([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadVideos(categoria);
    }, [categoria, loadVideos])
  );

  const abrirVideo = async (url: string) => {
    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert('Erro', 'Não foi possível abrir o vídeo.');
    }
  };

  return (
    <View style={styles.page}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filterBar}
        contentContainerStyle={styles.filterContent}
      >
        {CATEGORIAS.map((c) => (
          <TouchableOpacity
            key={c.key}
            style={[styles.pill, categoria === c.key && styles.pillActive]}
            onPress={() => setCategoria(c.key)}
          >
            <Text style={[styles.pillText, categoria === c.key && styles.pillTextActive]}>
              {c.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <ScrollView
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={() => loadVideos(categoria)} colors={[colors.primary]} />
        }
      >
        {loading && videos.length === 0 ? (
          <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 32 }} />
        ) : videos.length === 0 ? (
          <View style={styles.emptyBox}>
            <Ionicons name="videocam-off-outline" size={36} color={colors.textLight} />
            <Text style={styles.emptyText}>Nenhum vídeo educativo nesta categoria.</Text>
          </View>
        ) : (
          videos.map((v) => (
            <TouchableOpacity key={v.id} style={styles.card} onPress={() => abrirVideo(v.url_video)}>
              <View style={styles.thumb}>
                <Ionicons name="play-circle" size={34} color="#FFF" />
                <View style={styles.durBadge}>
                  <Text style={styles.durText}>{v.duracao_formatada}</Text>
                </View>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.catLabel}>{v.categoria_display.toUpperCase()}</Text>
                <Text style={styles.title}>{v.titulo}</Text>
                <Text style={styles.desc} numberOfLines={2}>
                  {v.descricao}
                </Text>
              </View>
            </TouchableOpacity>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.bgPage },
  filterBar: { maxHeight: 54, backgroundColor: '#FFF', borderBottomWidth: 1, borderBottomColor: colors.border },
  filterContent: { paddingHorizontal: 14, alignItems: 'center', gap: 8 },
  pill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: '#FFF',
  },
  pillActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  pillText: { fontSize: 12, fontWeight: '700', color: colors.textMuted },
  pillTextActive: { color: '#FFF' },
  list: { padding: 16, gap: 12 },
  card: {
    flexDirection: 'row',
    gap: 12,
    backgroundColor: '#FFF',
    padding: 12,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  thumb: {
    width: 96,
    height: 70,
    borderRadius: radius.sm,
    backgroundColor: colors.secondary,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  durBadge: {
    position: 'absolute',
    bottom: 4,
    right: 4,
    backgroundColor: 'rgba(0,0,0,0.75)',
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
  },
  durText: { color: '#FFF', fontSize: 10, fontWeight: '700' },
  catLabel: { fontSize: 10, fontWeight: '800', color: colors.primary, marginBottom: 2 },
  title: { fontSize: 14, fontWeight: '700', color: colors.textMain },
  desc: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  emptyBox: { alignItems: 'center', marginTop: 48, gap: 8 },
  emptyText: { fontSize: 14, color: colors.textMuted },
});
