import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('electronAPI', {
  openFileDialog: (options: any) => ipcRenderer.invoke('dialog:openFile', options),
  saveFileDialog: (options: any) => ipcRenderer.invoke('dialog:saveFile', options),
  readFile: (path: string) => ipcRenderer.invoke('fs:readFile', path),
  writeFile: (path: string, data: any) => ipcRenderer.invoke('fs:writeFile', path, data),
  youtubeAuthStart: () => ipcRenderer.invoke('youtube:auth-start'),
  youtubeAuthStatus: () => ipcRenderer.invoke('youtube:auth-status'),
  youtubeAuthLogout: () => ipcRenderer.invoke('youtube:auth-logout'),
  youtubeAuthLogoutChannel: (channelId: string) => ipcRenderer.invoke('youtube:auth-logout-channel', channelId),
  youtubeGetChannels: () => ipcRenderer.invoke('youtube:get-channels'),
  youtubeFetchOverview: (channelIds: string[], dateRange: { startDate: string; endDate: string }) =>
    ipcRenderer.invoke('youtube:fetch-overview', channelIds, dateRange),
  youtubeFetchChannelDetail: (channelId: string, dateRange: { startDate: string; endDate: string }) =>
    ipcRenderer.invoke('youtube:fetch-channel-detail', channelId, dateRange),
});
