import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import type { Etapa } from '../types';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

export async function agendarLembretesEtapas(etapas: Etapa[]): Promise<void> {
  if (Platform.OS === 'web') return;

  try {
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }
    if (finalStatus !== 'granted') return;

    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('lembretes-cicatrize', {
        name: 'Lembretes de Acompanhamento',
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#00796B',
      });
    }

    await Notifications.cancelAllScheduledNotificationsAsync();

    const agora = new Date();
    for (const etapa of etapas) {
      if (etapa.status === 'concluido') continue;
      const [ano, mes, dia] = etapa.data_prevista.split('-').map(Number);
      const [hora, minuto] = (etapa.horario_lembrete || '08:00').split(':').map(Number);
      const dataDisparo = new Date(ano, mes - 1, dia, hora || 8, minuto || 0, 0);

      if (dataDisparo > agora) {
        await Notifications.scheduleNotificationAsync({
          content: {
            title: `Cicatrize Bem — Envio ${etapa.label} disponível`,
            body: `Hoje é o dia ${etapa.label} do seu pós-operatório. Tire uma foto da ferida e responda ao questionário.`,
            sound: true,
          },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DATE,
            date: dataDisparo,
          },
        });
      }
    }
  } catch {
    // Falha silenciosa em emuladores sem suporte a notificações
  }
}
