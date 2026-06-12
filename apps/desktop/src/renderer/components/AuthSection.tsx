import { useStore } from '../store/useStore';

export function AuthSection() {
  const authStatus = useStore((s) => s.dashboard.authStatus);
  const userEmail = useStore((s) => s.dashboard.userEmail);
  const setDashboard = useStore((s) => s.setDashboard);
  const setDashboardError = useStore((s) => s.setDashboardError);
  const addChannels = useStore((s) => s.addChannels);

  async function doAuth() {
    if (!window.electronAPI) {
      setDashboardError('electronAPI tidak tersedia. Jalankan aplikasi melalui Electron (npm run dev), bukan browser.');
      return;
    }
    setDashboard({ authStatus: 'connecting', error: null });
    try {
      const result = await window.electronAPI.youtubeAuthStart();
      addChannels(result.channels);
      setDashboard({
        authStatus: 'connected',
        userEmail: result.userEmail,
        userName: result.userName,
      });
    } catch (err: any) {
      setDashboardError(err?.message || 'Login gagal');
      setDashboard({ authStatus: authStatus === 'connected' ? 'connected' : 'disconnected' });
    }
  }

  async function handleLogout() {
    if (!window.electronAPI) return;
    await window.electronAPI.youtubeAuthLogout();
    setDashboard({
      authStatus: 'disconnected',
      userEmail: null,
      userName: null,
      channels: [],
      overview: null,
      channelMetrics: {},
      selectedChannelId: null,
      viewMode: 'overview',
    });
  }

  if (authStatus === 'connecting') {
    return (
      <div className="rounded-lg bg-zinc-800 p-3">
        <p className="text-xs text-zinc-400">Menghubungkan ke Google...</p>
      </div>
    );
  }

  if (authStatus === 'connected') {
    return (
      <div className="rounded-lg bg-zinc-800 p-3">
        <div className="flex items-center justify-between">
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-zinc-200">{userEmail}</p>
            <p className="text-[10px] text-green-500">Connected</p>
          </div>
          <button
            onClick={handleLogout}
            className="ml-2 shrink-0 text-[10px] text-zinc-500 hover:text-red-400"
          >
            Logout
          </button>
        </div>
        <button
          onClick={doAuth}
          className="mt-2 w-full rounded-lg border border-zinc-700 px-3 py-1.5 text-[10px] text-zinc-400 hover:border-accent hover:text-accent"
        >
          + Tambah Channel
        </button>
      </div>
    );
  }

  return (
    <button
      onClick={doAuth}
      className="w-full rounded-lg bg-accent px-3 py-2 text-xs font-semibold text-white hover:brightness-110"
    >
      Login with Google
    </button>
  );
}
