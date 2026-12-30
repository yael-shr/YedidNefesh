import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import {
  getMyCampaigns,
  getCategories,
  deleteCampaign,
} from '../services/businessService';
import BusinessProfileSetup from '../components/advertiser/BusinessProfileSetup';
import AdvertiserKpiBar from '../components/advertiser/AdvertiserKpiBar';
import CreateCampaignForm from '../components/advertiser/CreateCampaignForm';
import CampaignCard from '../components/advertiser/CampaignCard';
import { CARD_CLASSES, extractErrorMessage } from '../components/advertiser/advertiserUtils';

export default function AdvertiserDashboard() {
  const { i18n } = useTranslation();
  const { user } = useAuth();
  const [businessActivatedLocally, setBusinessActivatedLocally] = useState(false);
  const hasBusinessProfile = Boolean(user?.hasBusinessProfile || businessActivatedLocally);

  const [campaigns, setCampaigns] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loadingData, setLoadingData] = useState(true);
  const [dataError, setDataError] = useState('');
  const [categoriesError, setCategoriesError] = useState('');

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingCampaign, setEditingCampaign] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [feedback, setFeedback] = useState({ text: '', type: '' });

  const formContainerRef = useRef(null);

  const loadDashboardData = useCallback(async () => {
    const [campaignsResult, categoriesResult] = await Promise.allSettled([
      getMyCampaigns(),
      getCategories(),
    ]);

    if (campaignsResult.status === 'fulfilled') {
      const list = Array.isArray(campaignsResult.value) ? campaignsResult.value : [];
      setCampaigns(list);
      if (list.length === 0) setShowCreateForm(true);
    } else {
      setDataError(
        extractErrorMessage(campaignsResult.reason, 'לא ניתן לטעון את רשימת הקמפיינים כרגע.')
      );
    }

    if (categoriesResult.status === 'fulfilled') {
      const cats = Array.isArray(categoriesResult.value)
        ? categoriesResult.value
        : categoriesResult.value?.categories || [];
      setCategories(cats);
    } else {
      setCategoriesError('לא הצלחנו לטעון את רשימת הקטגוריות (ניתן ליצור קמפיין גם בלעדיהן).');
    }

    setLoadingData(false);
  }, []);

  useEffect(() => {
    if (!hasBusinessProfile) return;

    let active = true;
    Promise.allSettled([getMyCampaigns(), getCategories()]).then(
      ([campaignsResult, categoriesResult]) => {
        if (!active) return;
        if (campaignsResult.status === 'fulfilled') {
          const list = Array.isArray(campaignsResult.value)
            ? campaignsResult.value
            : [];
          setCampaigns(list);
          if (list.length === 0) setShowCreateForm(true);
        } else {
          setDataError(
            extractErrorMessage(
              campaignsResult.reason,
              i18n.language === 'en'
                ? 'Could not load the campaigns.'
                : 'לא ניתן לטעון את רשימת הקמפיינים כרגע.'
            )
          );
        }

        if (categoriesResult.status === 'fulfilled') {
          const categoriesList = Array.isArray(categoriesResult.value)
            ? categoriesResult.value
            : categoriesResult.value?.categories || [];
          setCategories(categoriesList);
        } else {
          setCategoriesError(
            'לא הצלחנו לטעון את רשימת הקטגוריות (ניתן ליצור קמפיין גם בלעדיהן).'
          );
        }
        setLoadingData(false);
      }
    );

    return () => {
      active = false;
    };
  }, [hasBusinessProfile, i18n.language]);

  const categoryNameMap = useMemo(() => {
    const map = {};
    categories.forEach((cat) => {
      const id = cat._id || cat.id;
      if (id) map[id] = cat.name || cat.title || cat.slug || 'קטגוריה';
    });
    return map;
  }, [categories]);

  const handleBusinessCreated = () => {
    setBusinessActivatedLocally(true);
    setFeedback({
      text: 'הפרופיל העסקי הוקם בהצלחה! כעת ניתן ליצור את הקמפיין הראשון שלך.',
      type: 'success',
    });
  };

  const handleCloseForm = () => {
    setShowCreateForm(false);
    setEditingCampaign(null);
  };

  const handleToggleCreateForm = () => {
    if (showCreateForm) {
      handleCloseForm();
    } else {
      setEditingCampaign(null);
      setShowCreateForm(true);
    }
  };

  const handleStartEdit = (campaign) => {
    setEditingCampaign(campaign);
    setShowCreateForm(true);
    setFeedback({ text: '', type: '' });
    setTimeout(() => {
      formContainerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 0);
  };

  const handleCampaignCreated = (created) => {
    setShowCreateForm(false);
    setEditingCampaign(null);
    setFeedback({
      text: 'הקמפיין נוצר בהצלחה בסטטוס pending וממתין לאישור מנהל מערכת.',
      type: 'pending',
    });
    if (created?._id) {
      setCampaigns((prev) => [created, ...prev]);
    } else {
      loadDashboardData();
    }
  };

  const handleCampaignUpdated = (updated) => {
    setShowCreateForm(false);
    setEditingCampaign(null);
    setFeedback({
      text: 'הקמפיין עודכן בהצלחה והוחזר לסטטוס pending עד לאישור מנהל מערכת.',
      type: 'pending',
    });
    if (updated?._id) {
      setCampaigns((prev) =>
        prev.map((item) => (item._id === updated._id ? updated : item))
      );
    } else {
      loadDashboardData();
    }
  };

  const handleDeleteCampaign = async (campaignId) => {
    const target = campaigns.find((item) => item._id === campaignId);
    const label = target?.name ? `"${target.name}"` : 'הקמפיין';
    const confirmed = window.confirm(
      i18n.language === 'en'
        ? `Delete ${label} permanently?`
        : `למחוק את ${label} לצמיתות?`
    );
    if (!confirmed) return;

    setDeletingId(campaignId);
    setFeedback({ text: '', type: '' });
    try {
      await deleteCampaign(campaignId);
      setCampaigns((prev) => prev.filter((item) => item._id !== campaignId));
      if (editingCampaign?._id === campaignId) {
        handleCloseForm();
      }
      setFeedback({
        text:
          i18n.language === 'en'
            ? 'Campaign deleted successfully.'
            : 'הקמפיין נמחק בהצלחה.',
        type: 'success',
      });
    } catch (err) {
      setFeedback({
        text: extractErrorMessage(
          err,
          i18n.language === 'en'
            ? 'Could not delete the campaign.'
            : 'שגיאה במחיקת הקמפיין.'
        ),
        type: 'error',
      });
    } finally {
      setDeletingId(null);
    }
  };

  if (!hasBusinessProfile) {
    return <BusinessProfileSetup onSuccess={handleBusinessCreated} />;
  }

  return (
    <div
      dir="rtl"
      className="mx-auto min-h-[calc(100vh-7rem)] max-w-7xl space-y-6 rounded-3xl border border-stone-200/80 bg-white p-4 shadow-sm transition-colors dark:border-slate-800/60 dark:bg-[#141C2F] sm:p-6 lg:p-8"
    >
      <div className="flex flex-col justify-between gap-4 border-b border-stone-200/80 pb-5 dark:border-slate-800/80 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-[#0F172A] dark:text-white sm:text-3xl">
            {i18n.language === 'en' ? 'Advertiser dashboard' : 'דשבורד מפרסם'}
          </h1>
          <p className="mt-1 text-sm text-[#64748B] dark:text-[#94A3B8]">
            {i18n.language === 'en'
              ? 'Manage campaigns, category targeting and advertising performance.'
              : 'ניהול קמפיינים, מיקוד קטגוריות ל-AI ומעקב אחר חשיפות, הקלקות וניצול תקציב.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            to="/profile"
            className="rounded-full border border-stone-200/80 bg-white px-4 py-2 text-sm font-medium text-[#0F172A] shadow-xs transition hover:bg-stone-100 dark:border-slate-800/80 dark:bg-[#161F33] dark:text-slate-100 dark:hover:bg-[#1D2840]"
          >
            {i18n.language === 'en' ? 'My profile' : 'הפרופיל שלי'}
          </Link>
          <button
            type="button"
            onClick={handleToggleCreateForm}
            className="rounded-full bg-[#D81B45] px-5 py-2 text-sm font-semibold text-white shadow-sm shadow-[#D81B45]/25 transition hover:bg-[#B01235]"
          >
            {showCreateForm
              ? i18n.language === 'en'
                ? 'Close form'
                : 'סגירת טופס'
              : `+ ${i18n.language === 'en' ? 'New campaign' : 'קמפיין חדש'}`}
          </button>
        </div>
      </div>

      {feedback.text && (
        <div
          className={`flex items-start justify-between gap-3 rounded-xl border p-4 text-sm font-medium ${
            feedback.type === 'pending'
              ? 'border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-300'
              : feedback.type === 'error'
                ? 'border-red-200 bg-red-50 text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-rose-300'
                : 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-300'
          }`}
        >
          <div className="flex flex-wrap items-center gap-2">
            <span>{feedback.text}</span>
            {feedback.type === 'pending' && (
              <span className="rounded-full border border-amber-400 bg-amber-200 px-2.5 py-0.5 text-xs font-bold text-amber-950 dark:border-amber-400/50 dark:bg-amber-500/25 dark:text-amber-200">
                pending · ממתין לאישור
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => setFeedback({ text: '', type: '' })}
            className="shrink-0 text-xs underline opacity-80 hover:opacity-100"
          >
            סגור
          </button>
        </div>
      )}

      <AdvertiserKpiBar campaigns={campaigns} />

      <div ref={formContainerRef}>
        {showCreateForm && (
          <CreateCampaignForm
            key={editingCampaign?._id || 'new'}
            categories={categories}
            categoriesError={categoriesError}
            editingCampaign={editingCampaign}
            onCreated={handleCampaignCreated}
            onUpdated={handleCampaignUpdated}
            onCancel={handleCloseForm}
          />
        )}
      </div>

      <section className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-xl font-bold text-[#0F172A] dark:text-white">
            {i18n.language === 'en'
              ? `My campaigns (${campaigns.length})`
              : `הקמפיינים שלי (${campaigns.length})`}
          </h2>
          <button
            type="button"
            onClick={loadDashboardData}
            disabled={loadingData}
            className="rounded-full border border-stone-200/80 bg-white px-3.5 py-1.5 text-xs font-medium text-[#475569] shadow-xs transition hover:bg-stone-100 hover:text-[#0F172A] disabled:opacity-50 dark:border-slate-800/80 dark:bg-[#161F33] dark:text-[#94A3B8] dark:hover:bg-[#1D2840] dark:hover:text-white"
          >
            {loadingData
              ? i18n.language === 'en'
                ? 'Refreshing...'
                : 'מרענן...'
              : i18n.language === 'en'
                ? 'Refresh data'
                : 'רענן נתונים'}
          </button>
        </div>

        {dataError && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-rose-300">
            <span>{dataError}</span>
            <button
              type="button"
              onClick={loadDashboardData}
              className="rounded-full bg-[#D81B45] px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-[#B01235]"
            >
              {i18n.language === 'en' ? 'Try again' : 'נסה שוב'}
            </button>
          </div>
        )}

        {loadingData ? (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {[1, 2].map((key) => (
              <div
                key={key}
                className="h-56 animate-pulse rounded-2xl border border-stone-200/80 bg-stone-100 p-6 dark:border-slate-800/60 dark:bg-[#161F33]"
              />
            ))}
          </div>
        ) : campaigns.length === 0 && !dataError ? (
          <div className={`${CARD_CLASSES} py-12 text-center`}>
            <h3 className="text-lg font-bold text-[#0F172A] dark:text-white">
              {i18n.language === 'en' ? 'You have no campaigns yet' : 'עדיין אין לך קמפיינים'}
            </h3>
            <p className="mt-1 text-sm text-[#64748B] dark:text-[#94A3B8]">
              {i18n.language === 'en'
                ? 'Create your first campaign to appear in the feed and pre-roll ads.'
                : 'צרו את הקמפיין הראשון למעלה כדי להופיע בפיד ובמודעות Pre-roll לפני סרטונים.'}
            </p>
            {!showCreateForm && (
              <button
                type="button"
                onClick={handleToggleCreateForm}
                className="mt-5 rounded-full bg-[#D81B45] px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-[#D81B45]/25 transition hover:bg-[#B01235]"
              >
                + {i18n.language === 'en' ? 'Create first campaign' : 'צור קמפיין ראשון'}
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {campaigns.map((campaign) => (
              <CampaignCard
                key={campaign._id}
                campaign={campaign}
                categoryNameMap={categoryNameMap}
                onEdit={handleStartEdit}
                onDelete={handleDeleteCampaign}
                isDeleting={deletingId === campaign._id}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}