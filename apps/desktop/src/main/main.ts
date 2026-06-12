import { app, BrowserWindow, ipcMain, dialog } from 'electron';
import path from 'path';
import fs from 'fs/promises';
import { fileURLToPath } from 'url';
import Store from 'electron-store';
import { config } from 'dotenv';
import { buildOAuthUrl, exchangeCodeForTokens, parseAuthCodeFromUrl, createApiClient, createDataApiClient, createAnalyticsApiClient, loadAllTokens, saveTokenForChannel, clearAllTokens, removeTokenForChannel, tokenNeedsRefresh, getChannelIds } from '@spectrum/youtube-engine';

app.disableHardwareAcceleration();
app.commandLine.appendSwitch('no-sandbox');


const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const envPath = process.env.VITE_DEV_SERVER_URL
  ? path.resolve(__dirname, '../../../.env')
  : path.resolve(__dirname, '../.env');
config({ path: envPath });

let mainWindow: BrowserWindow | null = null;

const secureStore = new Store({ encryptionKey: 'spectrum-youtube-store' });

const OAUTH_CONFIG = {
  clientId: process.env.GOOGLE_CLIENT_ID || '',
  clientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
  redirectUri: 'http://localhost:31234/callback',
};

function getAccessTokenForChannelOrThrow(channelId: string): string {
  const tokens = loadAllTokens((key) => secureStore.get(key) as string | undefined);
  const token = tokens[channelId];
  if (!token || tokenNeedsRefresh(token)) {
    throw { code: 'AUTH_REQUIRED', message: `Authentication required for channel ${channelId}`, status: 401 };
  }
  return token.accessToken;
}

function createYoutubeClientsForChannel(channelId: string) {
  const apiClient = createApiClient({
    fetch: (...args: Parameters<typeof fetch>) => fetch(...args),
    getAccessToken: () => getAccessTokenForChannelOrThrow(channelId),
  });
  return {
    dataApi: createDataApiClient(apiClient),
    analyticsApi: createAnalyticsApiClient(apiClient),
    rawClient: apiClient,
  };
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1200,
    minHeight: 800,
    title: 'Spectrum Studio',
    webPreferences: {
      preload: path.join(__dirname, 'index.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  if (process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL);
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});

ipcMain.handle('dialog:openFile', async (event, options: Electron.OpenDialogOptions) => {
  const win = BrowserWindow.fromWebContents(event.sender) || mainWindow;
  const result = await dialog.showOpenDialog(win!, options);
  return result;
});

ipcMain.handle('dialog:saveFile', async (event, options: Electron.SaveDialogOptions) => {
  const win = BrowserWindow.fromWebContents(event.sender) || mainWindow;
  const result = await dialog.showSaveDialog(win!, options);
  return result;
});

ipcMain.handle('fs:writeFile', async (_event, filePath: string, data: ArrayBuffer) => {
  await fs.writeFile(filePath, Buffer.from(data));
  return true;
});

ipcMain.handle('youtube:auth-start', async () => {
  const authUrl = buildOAuthUrl({
    clientId: OAUTH_CONFIG.clientId,
    redirectUri: OAUTH_CONFIG.redirectUri,
    clientSecret: OAUTH_CONFIG.clientSecret,
  });

  const authWindow = new BrowserWindow({
    width: 800,
    height: 700,
    title: 'Google Login',
  });

  authWindow.loadURL(authUrl);

  return new Promise<{ userEmail: string; userName: string; channels: unknown[] }>((resolve, reject) => {
    let codeCaptured = false;

    authWindow.webContents.on('will-redirect', async (_event, url) => {
      const code = parseAuthCodeFromUrl(url);
      if (!code) return;

      codeCaptured = true;
      authWindow.close();

      try {
        const tokens = await exchangeCodeForTokens(OAUTH_CONFIG, code);
        const tokenData = {
          accessToken: tokens.accessToken,
          refreshToken: tokens.refreshToken,
          expiryDate: Date.now() + tokens.expiresIn * 1000,
        };

        const tempClient = createApiClient({
          fetch: (...args: Parameters<typeof fetch>) => fetch(...args),
          getAccessToken: () => tokenData.accessToken,
        });
        const tempDataApi = createDataApiClient(tempClient);
        const channels = await tempDataApi.fetchMyChannels();

        for (const ch of channels) {
          saveTokenForChannel(
            (key, value) => secureStore.set(key, value),
            (key) => secureStore.get(key) as string | undefined,
            ch.id,
            tokenData,
          );
        }

        resolve({
          userEmail: 'connected@google.com',
          userName: 'YouTube Creator',
          channels,
        });
      } catch (err) {
        reject(err);
      }
    });

    authWindow.on('closed', () => {
      if (!codeCaptured) {
        reject(new Error('Login dibatalkan'));
      }
    });
  });
});

ipcMain.handle('youtube:auth-status', async () => {
  const channelIds = getChannelIds((key) => secureStore.get(key) as string | undefined);
  return channelIds.length > 0;
});

ipcMain.handle('youtube:auth-logout', async () => {
  clearAllTokens((key) => secureStore.delete(key));
  return true;
});

ipcMain.handle('youtube:auth-logout-channel', async (_event, channelId: string) => {
  removeTokenForChannel(
    (key, value) => secureStore.set(key, value),
    (key) => secureStore.get(key) as string | undefined,
    channelId,
  );
  return true;
});

ipcMain.handle('youtube:get-channels', async () => {
  const channelIds = getChannelIds((key) => secureStore.get(key) as string | undefined);
  if (channelIds.length === 0) return [];
  const tokens = loadAllTokens((key) => secureStore.get(key) as string | undefined);
  const allChannels: unknown[] = [];
  for (const chId of channelIds) {
    const token = tokens[chId];
    if (!token || tokenNeedsRefresh(token)) continue;
    try {
      const { dataApi } = createYoutubeClientsForChannel(chId);
      const channels = await dataApi.fetchMyChannels();
      allChannels.push(...channels);
    } catch {
      // skip expired tokens
    }
  }
  return allChannels;
});

ipcMain.handle('youtube:fetch-overview', async (_event, channelIds: string[], dateRange: { startDate: string; endDate: string }) => {
  const results = await Promise.all(
    channelIds.map(async (id) => {
      const { analyticsApi } = createYoutubeClientsForChannel(id);
      return analyticsApi.fetchChannelMetrics(id, dateRange);
    }),
  );
  return results;
});

ipcMain.handle('youtube:fetch-channel-detail', async (_event, channelId: string, dateRange: { startDate: string; endDate: string }) => {
  const { analyticsApi } = createYoutubeClientsForChannel(channelId);
  return analyticsApi.fetchDailyMetrics(channelId, dateRange);
});
