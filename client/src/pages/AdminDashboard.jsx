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
            className="mt-3 rounded-full border px-5 py-2 text-xs font-semibold"
          >
            🔄 נסה שוב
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
  { id: 'campaigns', labelKey: 'admin.campaignsTab', icon: '📢' },
  { id: 'reports', labelKey: 'admin.reportsTab', icon: '🚩' },
  { id: 'users', labelKey: 'admin.usersTab', icon: '👥' },
  { id: 'channels', labelKey: 'admin.channelsTab', icon: '📺' },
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
          className={`rounded-2xl border p-4 text-sm font-semibold ${
            actionMessage.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-red-200 bg-red-50 text-red-800'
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
    <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-6 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h1 className="text-2xl font-black text-[#0F172A] sm:text-3xl">{t('admin.title')}</h1>
        <p className="mt-1 text-sm text-slate-500">
          {isEnglish
            ? `Hello ${user?.displayName || user?.username}, monitor and manage campaigns, reports, users and channels.`
            : `שלום ${user?.displayName || user?.username}, מעקב וניהול אחר קמפיינים, דיווחים, משתמשים וערוצים.`}
        </p>
      </div>
      <button
        type="button"
        onClick={onRefresh}
        disabled={loading}
        className="rounded-full border px-5 py-2.5 text-xs font-semibold disabled:opacity-50"
      >
        {loading
          ? (isEnglish ? 'Refreshing...' : 'מרענן נתונים...')
          : `🔄 ${isEnglish ? 'Refresh data' : 'רענון נתונים'}`}
      </button>
    </div>
  );
}

function DashboardKpis({ campaignsCount, reportsCount, usersCount, channelsCount }) {
  const { t } = useTranslation();
  const cards = [
    ['📢', t('admin.pendingCampaigns'), campaignsCount],
    ['🚩', t('admin.openReports'), reportsCount],
    ['👥', t('admin.registeredUsers'), usersCount],
    ['📺', t('admin.channels'), channelsCount],
  ];

  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {cards.map(([icon, label, count]) => (
        <div key={label} className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">{label}</span>
            <span>{icon}</span>
          </div>
          <p className="mt-3 text-2xl font-black text-[#0F172A] sm:text-3xl">{count}</p>
        </div>
      ))}
    </div>
  );
}

function TabNavigation({ activeTab, counts, onTabChange }) {
  const { t } = useTranslation();
  return (
    <nav className="flex gap-2 overflow-x-auto border-b" aria-label="לשוניות ניהול">
      {TABS.map((tab) => {
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onTabChange(tab.id)}
            className={`flex shrink-0 items-center gap-2 border-b-2 px-5 py-3.5 text-sm font-bold ${
              isActive
                ? 'border-[#D81B45] text-[#D81B45]'
                : 'border-transparent text-slate-500'
            }`}
          >
            <span>{tab.icon}</span>
            <span>{t(tab.labelKey)}</span>
            <span className="rounded-full bg-slate-100 px-2.5 text-xs">{counts[tab.id]}</span>
          </button>
        );
      })}
    </nav>
  );
}

function LoadingState() {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-slate-500">
      <div className="h-9 w-9 animate-spin rounded-full border-4 border-[#D81B45] border-t-transparent" />
      <p className="mt-4 text-sm font-medium">טוען נתוני ניהול מהשרת...</p>
    </div>
  );
}

function AdminChartsLoading() {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
      טוען גרפים...
    </div>
  );
}

export default AdminDashboard;
