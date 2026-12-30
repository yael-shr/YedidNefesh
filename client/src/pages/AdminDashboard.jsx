import { Component, lazy, Suspense, useCallback, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../hooks/useAuth';
import { useAdminDashboard } from '../hooks/useAdminDashboard';
const AdminDashboardCharts = lazy(
  () => import('../components/admin/AdminDashboardCharts')
);
import { CampaignReviewPanel } from '../components/admin/CampaignReviewPanel';
import { ReportReviewPanel } from '../components/admin/ReportReviewPanel';
import { UserManagementPanel } from '../components/admin/UserManagementPanel';
import { ChannelManagementPanel } from '../components/admin/ChannelManagementPanel';
import { AdminIcon } from '../components/admin/AdminIcon';


class ChartsErrorBoundary extends Component {
  state = { hasError: false, retryKey: 0 };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-right text-red-700">
          <p className="font-semibold">אירעה שגיאה בטעינת והצגת הגרפים.</p>
          <button
            type="button"
            onClick={() => this.setState(({ retryKey }) => ({
              hasError: false,
              retryKey: retryKey + 1,
            }))}
            className="mt-3 inline-flex items-center gap-2 rounded-full border border-red-200 px-5 py-2 text-xs font-semibold transition hover:bg-red-100"
          >
            <AdminIcon name="refresh" className="h-4 w-4" />
            נסה שוב
          </button>
        </div>
      );
    }

    return (
      <Suspense fallback={<AdminChartsLoading />}>
        <AdminDashboardCharts key={this.state.retryKey} />
      </Suspense>
    );
  }
}

const TABS = [
  { id: 'campaigns', labelKey: 'admin.campaignsTab', icon: 'campaigns' },
  { id: 'reports', labelKey: 'admin.reportsTab', icon: 'reports' },
  { id: 'users', labelKey: 'admin.usersTab', icon: 'users' },
  { id: 'channels', labelKey: 'admin.channelsTab', icon: 'channels' },
];

export function AdminDashboard() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('campaigns');
  const [userSearchQuery, setUserSearchQuery] = useState('');
  const [channelSearchQuery, setChannelSearchQuery] = useState('');
  const [actionMessage, setActionMessage] = useState({ type: '', text: '' });
  const [rejectionReasons, setRejectionReasons] = useState({});
  const messageTimerRef = useRef(null);

  const showMessage = useCallback((type, text) => {
    setActionMessage({ type, text });
    if (messageTimerRef.current) {
      clearTimeout(messageTimerRef.current);
    }
    messageTimerRef.current = setTimeout(
      () => setActionMessage({ type: '', text: '' }),
      4000
    );
  }, []);

  const {
    campaigns,
    reports,
    usersList,
    channelsList,
    loading,
    fetchAdminData,
    reviewCampaign,
    resolveReport,
    toggleUserBlock,
    toggleChannelBlock,
    usersPagination,
    channelsPagination,
    loadMoreUsers,
    loadMoreChannels,
  } = useAdminDashboard(showMessage);

  const handleReviewCampaign = (campaignId, status) =>
    reviewCampaign(campaignId, status, rejectionReasons[campaignId] || '');

  const tabCounts = {
    campaigns: campaigns.length,
    reports: reports.length,
    users: usersPagination.total ?? usersList.length,
    channels: channelsPagination.total ?? channelsList.length,
  };

  return (
    <main dir="rtl" className="mx-auto max-w-[1440px] space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      <DashboardHeader
        user={user}
        loading={loading}
        onRefresh={fetchAdminData}
      />

      <DashboardKpis
        campaignsCount={campaigns.length}
        reportsCount={reports.length}
        usersCount={usersPagination.total ?? usersList.length}
        channelsCount={channelsPagination.total ?? channelsList.length}
      />

      <ChartsErrorBoundary />

      {actionMessage.text && (
        <div
          role="alert"
          className={`rounded-2xl border p-4 text-sm font-semibold shadow-sm ${
            actionMessage.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300'
              : 'border-red-200 bg-red-50 text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-rose-300'
          }`}
        >
          {actionMessage.text}
        </div>
      )}

      <TabNavigation
        activeTab={activeTab}
        counts={tabCounts}
        onTabChange={setActiveTab}
      />

      {loading ? (
        <LoadingState />
      ) : (
        <>
          {activeTab === 'campaigns' && (
            <CampaignReviewPanel
              campaigns={campaigns}
              rejectionReasons={rejectionReasons}
              onReasonChange={(campaignId, reason) =>
                setRejectionReasons((current) => ({
                  ...current,
                  [campaignId]: reason,
                }))
              }
              onReview={handleReviewCampaign}
            />
          )}
          {activeTab === 'reports' && (
            <ReportReviewPanel reports={reports} onResolve={resolveReport} />
          )}
          {activeTab === 'users' && (
            <UserManagementPanel
              users={usersList}
              searchQuery={userSearchQuery}
              onSearchChange={setUserSearchQuery}
              onToggleBlock={toggleUserBlock}
              pagination={usersPagination}
              onLoadMore={loadMoreUsers}
            />
          )}
          {activeTab === 'channels' && (
            <ChannelManagementPanel
              channels={channelsList}
              searchQuery={channelSearchQuery}
              onSearchChange={setChannelSearchQuery}
              onToggleBlock={toggleChannelBlock}
              pagination={channelsPagination}
              onLoadMore={loadMoreChannels}
            />
          )}
        </>
      )}
    </main>
  );
}

function DashboardHeader({ user, loading, onRefresh }) {
  const { t, i18n } = useTranslation();
  const isEnglish = i18n.language === 'en';

  return (
    <div className="flex flex-col gap-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center sm:justify-between dark:border-slate-800/60 dark:bg-[#161F33]">
      <div className="min-w-0">
        <div className="flex items-center gap-3">
          <span className="h-3 w-3 shrink-0 rounded-full bg-[#D81B45] ring-4 ring-[#D81B45]/20" />
          <h1 className="text-xl font-bold tracking-tight text-[#0F172A] sm:text-2xl dark:text-white">
            {t('admin.title')}
          </h1>
        </div>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          {isEnglish
            ? `Hello ${user?.displayName || user?.username}, monitor and manage campaigns, reports, users and channels.`
            : `שלום ${user?.displayName || user?.username}, מעקב וניהול אחר קמפיינים, דיווחים, משתמשים וערוצים.`}
        </p>
      </div>
      <button
        type="button"
        onClick={onRefresh}
        disabled={loading}
        className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full border border-slate-200 bg-white px-5 py-2.5 text-xs font-semibold text-[#0F172A] shadow-xs transition hover:border-[#D81B45]/40 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-[#D81B45]/20 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700/80 dark:bg-[#161F33] dark:text-white dark:hover:border-[#D81B45]/50 dark:hover:bg-[#1D2840]"
      >
        <AdminIcon
          name="refresh"
          className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`}
        />
        {loading
          ? (isEnglish ? 'Refreshing...' : 'מרענן נתונים...')
          : (isEnglish ? 'Refresh data' : 'רענון נתונים')}
      </button>
    </div>
  );
}

function DashboardKpis({ campaignsCount, reportsCount, usersCount, channelsCount }) {
  const { t } = useTranslation();
  const cards = [
    ['campaigns', t('admin.pendingCampaigns'), campaignsCount],
    ['reports', t('admin.openReports'), reportsCount],
    ['users', t('admin.registeredUsers'), usersCount],
    ['channels', t('admin.channels'), channelsCount],
  ];

  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {cards.map(([icon, label, count]) => (
        <div
          key={label}
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md dark:border-slate-800/60 dark:bg-[#161F33]"
        >
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">{label}</span>
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#D81B45]/10 text-[#D81B45]">
              <AdminIcon name={icon} />
            </span>
          </div>
          <p className="mt-3 text-2xl font-black text-[#0F172A] sm:text-3xl dark:text-white">{count}</p>
        </div>
      ))}
    </div>
  );
}

function TabNavigation({ activeTab, counts, onTabChange }) {
  const { t, i18n } = useTranslation();
  const isEnglish = i18n.language === 'en';
  return (
    <nav
      className="flex gap-1.5 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-2 shadow-sm dark:border-slate-800/60 dark:bg-[#161F33]"
      aria-label={isEnglish ? 'Management tabs' : 'לשוניות ניהול'}
    >
      {TABS.map((tab) => {
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onTabChange(tab.id)}
            aria-current={isActive ? 'page' : undefined}
            className={`flex shrink-0 items-center gap-2 rounded-xl px-4 py-3 text-sm font-bold transition ${
              isActive
                ? 'bg-[#D81B45]/10 text-[#D81B45]'
                : 'text-slate-500 hover:bg-slate-50 hover:text-[#0F172A] dark:text-slate-400 dark:hover:bg-[#1D2840] dark:hover:text-white'
            }`}
          >
            <AdminIcon name={tab.icon} className="h-4 w-4" />
            <span>{t(tab.labelKey)}</span>
            <span className={`rounded-full px-2.5 text-xs ${
              isActive
                ? 'bg-white/80 text-[#D81B45] dark:bg-[#161F33]'
                : 'bg-slate-100 text-slate-600 dark:bg-[#0F1629] dark:text-slate-300'
            }`}>{counts[tab.id]}</span>
          </button>
        );
      })}
    </nav>
  );
}

function LoadingState() {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white py-16 text-slate-500 shadow-sm dark:border-slate-800/60 dark:bg-[#161F33] dark:text-slate-400">
      <div className="h-9 w-9 animate-spin rounded-full border-4 border-[#D81B45] border-t-transparent" />
      <p className="mt-4 text-sm font-medium">טוען נתוני ניהול מהשרת...</p>
    </div>
  );
}

function AdminChartsLoading() {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 shadow-sm dark:border-slate-800/60 dark:bg-[#161F33] dark:text-slate-400">
      טוען גרפים...
    </div>
  );
}

export default AdminDashboard;
