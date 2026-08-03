import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

const firebaseMessagingWorker = (config) => {
  const worker = `importScripts('https://www.gstatic.com/firebasejs/10.13.2/firebase-app-compat.js');\nimportScripts('https://www.gstatic.com/firebasejs/10.13.2/firebase-messaging-compat.js');\nfirebase.initializeApp(${JSON.stringify(config)});\nconst messaging = firebase.messaging();\nmessaging.onBackgroundMessage((payload) => { self.registration.showNotification(payload.notification?.title || 'SafeGuard safety update', { body: payload.notification?.body || 'A new crime alert is available.', icon: '/favicon.ico' }); });\n`;
  return {
    name: 'firebase-messaging-worker',
    configureServer(server) {
      server.middlewares.use('/firebase-messaging-sw.js', (_request, response) => {
        response.setHeader('Content-Type', 'application/javascript');
        response.end(worker);
      });
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'firebase-messaging-sw.js', source: worker });
    },
  };
};

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  return {
    plugins: [react(), firebaseMessagingWorker({
      apiKey: env.VITE_FIREBASE_API_KEY,
      authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
      projectId: env.VITE_FIREBASE_PROJECT_ID,
      storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
      messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
      appId: env.VITE_FIREBASE_APP_ID,
    })],
    resolve: { alias: { '@': path.resolve(__dirname, './src') } },
  };
})
