# Cicatrize Bem — Aplicativo Mobile Nativo (React Native / Expo)

Aplicativo nativo Android e iOS desenvolvido em **React Native + Expo (TypeScript)** conectado à API REST do **Cicatrize Bem** (`https://cicatrizebem.pythonanywhere.com/api/`).

- **Pacote Android / iOS:** `br.pa.uepa.cicatrizebem`
- **Perfis suportados:** **Paciente** (Login, TCLE, Cronograma D0–D28, Câmera + Questionário de Sintomas, Lembretes nativos no celular, Vídeos Educativos, Chat e Perfil) e **Médico** (Painel Clínico, Avaliação com foto/anamnese/parecer/alta, Alertas Clínicos, Cadastro de Pacientes e Cirurgias, Histórico, Chat e Perfil).

---

## 1. Testar no celular agora mesmo (Expo Go)

1. Instale o aplicativo gratuito **Expo Go** no seu Android (Play Store) ou iPhone (App Store).
2. No computador, dentro da pasta `mobile/`, rode:
   ```bash
   cd mobile
   npm install
   npm start
   ```
3. Escaneie o **QR Code** que aparecerá no terminal com o app **Expo Go** (Android) ou com a Câmera (iPhone).

*(Dica: Para testar contra o servidor Django rodando localmente no seu PC em vez do PythonAnywhere, rode: `EXPO_PUBLIC_API_URL=http://SEU_IP_LOCAL:8000 npm start`.)*

---

## 2. Gerar APK (instalação direta) ou AAB (Google Play Store) na nuvem (EAS Build)

Com o **EAS Build** (serviço oficial gratuito do Expo), você compila o aplicativo Android na nuvem **sem precisar instalar Android Studio**:

1. Crie uma conta gratuita em [https://expo.dev](https://expo.dev).
2. No terminal, faça login e inicialize o projeto EAS:
   ```bash
   cd mobile
   npx eas-cli login
   npx eas-cli build:configure
   ```
3. **Gerar `.apk` para instalar nos celulares de teste:**
   ```bash
   npx eas-cli build --platform android --profile preview
   ```
   Ao finalizar, o terminal exibirá um **link e QR Code** para baixar e instalar o `.apk` diretamente no Android!
4. **Gerar `.aab` (Android App Bundle) para subir na Google Play Store:**
   ```bash
   npx eas-cli build --platform android --profile production
   ```
   Baixe o arquivo `.aab` gerado e envie no **Google Play Console**.

---

## 3. Antes de usar com o servidor online (PythonAnywhere)

Certifique-se de que o código da nova API (`/api/...`) foi atualizado no PythonAnywhere:
```bash
cd ~/cicatrize-bem
git pull origin main
```
E depois clique no botão verde **Reload** na aba **Web** do PythonAnywhere.
