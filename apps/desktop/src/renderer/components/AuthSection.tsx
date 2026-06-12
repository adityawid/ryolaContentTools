import { useStore } from '../store/useStore';

export function AuthSection() {
  const authStatus = useStore((s) => s.dashboard.authStatus);
  const userEmail = useStore((s) => s.dashboard.userEmail);
  const setDashboard = useStore((s) => s.setDashboard);
  const setDashboardError = useStore((s) => s.setDashboardError);

  async function handleLogin() {
    setDashboard({ authStatus: 'connecting', error: null });
    try {
      const result = await window.electronAPI!.youtubeAuthStart();
      setDashboard({
        authStatus: 'connected',
        userEmail: result.userEmail,
        userName: result.userName,
        channels: result.channels,
      });
    } catch (err: any) {
      setDashboardError(err?.message || 'Login gagal');
      setDashboard({ authStatus: 'disconnected' });
    }
  }

  async function handleLogout() {
    await window.electronAPI!.youtubeAuthLogout();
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
      </div>
    );
  }

  return (
    <button
      onClick={handleLogin}
      className="w-full rounded-lg bg-accent px-3 py-2 text-xs font-semibold text-white hover:brightness-110"
    >
      Login with Google
    </button>
  );
}
