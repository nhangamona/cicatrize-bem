# Cicatrize Bem — Versão Mobile (Android & iOS)

Este diretório contém o aplicativo mobile nativo empacotado com **Capacitor**, conectado diretamente ao servidor do **Cicatrize Bem** (`https://cicatrizebem.pythonanywhere.com`).

- **App ID (Pacote):** `br.pa.uepa.cicatrizebem`
- **Nome do App:** `Cicatrize Bem`
- **Plataformas geradas:** `mobile/android` (Android / Google Play) e `mobile/ios` (iPhone / App Store)
- **Permissões configuradas:** Internet, Câmera e Galeria de Fotos (para envio das fotografias das feridas operatórias)

---

## Como gerar o APK para instalar no celular Android

Você tem **duas formas** simples de gerar o arquivo `.apk`:

### Opção 1: Pelo GitHub Actions (Mais fácil — não precisa instalar Android Studio!)
O modelo do workflow está pronto em `mobile/github-workflow-build-android-apk.yml`:
1. No seu repositório no **GitHub**, clique em **Add file → Create new file**.
2. No nome do arquivo, digite: `.github/workflows/build-android-apk.yml`.
3. Copie e cole o conteúdo de `mobile/github-workflow-build-android-apk.yml` e clique em **Commit changes**.
4. Clique na aba **Actions → Build Android APK (Cicatrize Bem) → Run workflow**.
5. Ao finalizar (~2 minutos), role até a seção **Artifacts** e baixe o arquivo **`CicatrizeBem-Android-APK`**.
6. Descompacte o `.zip`, envie o `app-debug.apk` para o celular Android e toque nele para instalar!

### Opção 2: Localmente pelo Android Studio (Para testes ou gerar `.aab` da Play Store)
1. Instale o **Android Studio** (que já inclui Java 17 e Android SDK).
2. No terminal, dentro da pasta `mobile/`, sincronize o projeto:
   ```bash
   cd mobile
   npm install
   npm run sync:android
   npm run open:android
   ```
3. No Android Studio:
   - **Para testar no celular (APK):** Menu `Build` → `Build Bundle(s) / APK(s)` → `Build APK(s)`.
   - **Para publicar na Google Play Store (AAB):** Menu `Build` → `Generate Signed Bundle / APK...` → escolha **Android App Bundle (.aab)**.

---

## Como gerar a versão para iPhone (iOS / App Store)

Para compilar aplicativos iOS é necessário um **Mac com Xcode**:
```bash
cd mobile
npm install
npm run sync:ios
npm run open:ios
```
No Xcode, selecione sua equipe de desenvolvedor em **Signing & Capabilities** e clique em **Run** (para testar no iPhone conectado) ou `Product` → `Archive` (para enviar à App Store).

---

## Instalação rápida sem loja (PWA)

Enquanto não sobe para as lojas, qualquer paciente (Android ou iPhone) também pode instalar o aplicativo diretamente pelo navegador:
1. Acesse `https://cicatrizebem.pythonanywhere.com` no celular.
2. **Android (Chrome):** Toque no banner **"Instalar Cicatrize Bem"** no topo da tela (ou menu `⋮` → *"Instalar aplicativo"*).
3. **iPhone (Safari):** Toque no botão **Compartilhar** (`↑`) → **"Adicionar à Tela de Início"**.

---

## Como alterar a URL do servidor (ex.: domínio próprio ou servidor local)

Edite o campo `server.url` no arquivo `mobile/capacitor.config.json` e depois rode:
```bash
cd mobile
npm run sync
```
