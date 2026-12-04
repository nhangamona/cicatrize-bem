import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { AuthProvider, useAuth } from './src/context/AuthContext';
import { colors } from './src/theme';
import type { Etapa, Paciente } from './src/types';

import LoginScreen from './src/screens/LoginScreen';
import CadastroMedicoScreen from './src/screens/CadastroMedicoScreen';

import PacienteTermoScreen from './src/screens/paciente/PacienteTermoScreen';
import PacienteDashboardScreen from './src/screens/paciente/PacienteDashboardScreen';
import PacienteEnviarEtapaScreen from './src/screens/paciente/PacienteEnviarEtapaScreen';
import PacienteVideosScreen from './src/screens/paciente/PacienteVideosScreen';
import PacienteMensagensScreen from './src/screens/paciente/PacienteMensagensScreen';
import PacientePerfilScreen from './src/screens/paciente/PacientePerfilScreen';

import MedicoDashboardScreen from './src/screens/medico/MedicoDashboardScreen';
import MedicoAvaliacaoScreen from './src/screens/medico/MedicoAvaliacaoScreen';
import MedicoAlertasScreen from './src/screens/medico/MedicoAlertasScreen';
import MedicoPacientesScreen from './src/screens/medico/MedicoPacientesScreen';
import MedicoNovoPacienteScreen from './src/screens/medico/MedicoNovoPacienteScreen';
import MedicoNovaCirurgiaScreen from './src/screens/medico/MedicoNovaCirurgiaScreen';
import MedicoPacienteHistoricoScreen from './src/screens/medico/MedicoPacienteHistoricoScreen';
import MedicoMensagensScreen from './src/screens/medico/MedicoMensagensScreen';
import MedicoChatScreen from './src/screens/medico/MedicoChatScreen';
import MedicoPerfilScreen from './src/screens/medico/MedicoPerfilScreen';

type RootStackParamList = {
  Login: undefined;
  CadastroMedico: undefined;
  PacienteTermo: undefined;
  PacienteTabs: undefined;
  PacienteEnviarEtapa: { etapa: Etapa };
  MedicoTabs: undefined;
  MedicoAvaliacao: { etapaId: string };
  MedicoNovoPaciente: undefined;
  MedicoNovaCirurgia: { pacienteId?: string } | undefined;
  MedicoPacienteHistorico: { pacienteId: string };
  MedicoChat: { cirurgiaId: string; pacienteNome?: string };
};

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator();

const defaultHeaderOptions = {
  headerStyle: { backgroundColor: colors.primary },
  headerTintColor: '#FFFFFF',
  headerTitleStyle: { fontWeight: '700' as const },
};

function PacienteTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        ...defaultHeaderOptions,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarIcon: ({ color, size }) => {
          const map: Record<string, keyof typeof Ionicons.glyphMap> = {
            Inicio: 'home-outline',
            Orientacoes: 'play-circle-outline',
            Mensagens: 'chatbubbles-outline',
            Perfil: 'person-outline',
          };
          return <Ionicons name={map[route.name] || 'ellipse'} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen
        name="Inicio"
        component={PacienteDashboardScreen}
        options={{ title: 'Cicatrize Bem', tabBarLabel: 'Início' }}
      />
      <Tab.Screen
        name="Orientacoes"
        component={PacienteVideosScreen}
        options={{ title: 'Vídeos e Orientações', tabBarLabel: 'Orientações' }}
      />
      <Tab.Screen
        name="Mensagens"
        component={PacienteMensagensScreen}
        options={{ title: 'Mensagens', tabBarLabel: 'Mensagens' }}
      />
      <Tab.Screen
        name="Perfil"
        component={PacientePerfilScreen}
        options={{ title: 'Meu Perfil', tabBarLabel: 'Perfil' }}
      />
    </Tab.Navigator>
  );
}

function MedicoTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        ...defaultHeaderOptions,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarIcon: ({ color, size }) => {
          const map: Record<string, keyof typeof Ionicons.glyphMap> = {
            Painel: 'grid-outline',
            Alertas: 'warning-outline',
            Pacientes: 'people-outline',
            Mensagens: 'chatbubbles-outline',
            Perfil: 'person-outline',
          };
          return <Ionicons name={map[route.name] || 'ellipse'} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen
        name="Painel"
        component={MedicoDashboardScreen}
        options={{ title: 'Painel Médico' }}
      />
      <Tab.Screen
        name="Alertas"
        component={MedicoAlertasScreen}
        options={{ title: 'Alertas Clínicos' }}
      />
      <Tab.Screen
        name="Pacientes"
        component={MedicoPacientesScreen}
        options={{ title: 'Pacientes' }}
      />
      <Tab.Screen
        name="Mensagens"
        component={MedicoMensagensScreen}
        options={{ title: 'Mensagens' }}
      />
      <Tab.Screen
        name="Perfil"
        component={MedicoPerfilScreen}
        options={{ title: 'Perfil Médico' }}
      />
    </Tab.Navigator>
  );
}

function RootNavigator() {
  const { loading, role, user } = useAuth();

  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFF' }}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!role || !user) {
    return (
      <Stack.Navigator screenOptions={defaultHeaderOptions}>
        <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
        <Stack.Screen
          name="CadastroMedico"
          component={CadastroMedicoScreen}
          options={{ title: 'Cadastro Médico' }}
        />
      </Stack.Navigator>
    );
  }

  if (role === 'paciente') {
    const paciente = user as Paciente;
    if (!paciente.termo_aceito) {
      return (
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          <Stack.Screen name="PacienteTermo" component={PacienteTermoScreen} />
        </Stack.Navigator>
      );
    }
    return (
      <Stack.Navigator screenOptions={defaultHeaderOptions}>
        <Stack.Screen name="PacienteTabs" component={PacienteTabs} options={{ headerShown: false }} />
        <Stack.Screen
          name="PacienteEnviarEtapa"
          component={PacienteEnviarEtapaScreen}
          options={{ title: 'Enviar Foto e Questionário' }}
        />
      </Stack.Navigator>
    );
  }

  return (
    <Stack.Navigator screenOptions={defaultHeaderOptions}>
      <Stack.Screen name="MedicoTabs" component={MedicoTabs} options={{ headerShown: false }} />
      <Stack.Screen
        name="MedicoAvaliacao"
        component={MedicoAvaliacaoScreen}
        options={{ title: 'Avaliação Clínica' }}
      />
      <Stack.Screen
        name="MedicoNovoPaciente"
        component={MedicoNovoPacienteScreen}
        options={{ title: 'Novo Paciente' }}
      />
      <Stack.Screen
        name="MedicoNovaCirurgia"
        component={MedicoNovaCirurgiaScreen}
        options={{ title: 'Nova Cirurgia (D0–D28)' }}
      />
      <Stack.Screen
        name="MedicoPacienteHistorico"
        component={MedicoPacienteHistoricoScreen}
        options={{ title: 'Histórico do Paciente' }}
      />
      <Stack.Screen
        name="MedicoChat"
        component={MedicoChatScreen}
        options={({ route }: any) => ({
          title: route?.params?.pacienteNome || 'Conversa',
        })}
      />
    </Stack.Navigator>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <NavigationContainer>
          <StatusBar style="light" />
          <RootNavigator />
        </NavigationContainer>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
