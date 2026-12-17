import { useEffect, useState } from 'react';
import { useLocation, useParams } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import CommentSection from '../components/CommentSection';

export default function WatchPage() {
  const { videoId } = useParams();
  const location = useLocation();
  const { isAuthenticated } = useAuth();

  const [video, setVideo] = useState(location.state?.video || null);
  const [loading, setLoading] = useState(!location.state?.video);

  // מצב חלון השיתוף הישיר למשתמש
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [users, setUsers] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedUserId, setSelectedUserId] = useState('');
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [sendingShare, setSendingShare] = useState(false);
  const [shareFeedback, setShareFeedback] = useState('');
  const [shareError, setShareError] = useState('');

  useEffect(() => {
    let isMounted = true;

    async function loadVideo() {
      if (!videoId) return;
      try {
        setLoading(true);
        const res = await api.get(`/videos/${videoId}`);
        const found = res.data?.data?.video ?? res.data?.video ?? res.data?.data ?? null;
        if (isMounted && found) {
          setVideo(found);
        }
      } catch {
        // ממשיכים להציג לפי videoId גם אם אין endpoint ייעודי לשליפת סרטון בודד
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    loadVideo();
    return () => {
      isMounted = false;
    };
  }, [videoId]);

  const fetchRecipients = async (q = '') => {
    try {
      setLoadingUsers(true);
      setShareError('');
      const res = await api.get('/share/users', { params: { q } });
      const list = res.data?.data?.users ?? [];
      setUsers(Array.isArray(list) ? list : []);
    } catch (err) {
      setShareError(err.response?.data?.error?.message || 'שגיאה בטעינת המשתמשים');
    } finally {
      setLoadingUsers(false);
    }
  };

  const handleOpenShareModal = () => {
    setShareFeedback('');
    setShareError('');
    setSelectedUserId('');
    setSearchQuery('');
    setIsShareOpen(true);
    fetchRecipients('');
  };

  const handleSearchChange = (e) => {
    const val = e.target.value;
    setSearchQuery(val);
    fetchRecipients(val);
  };

  const handleSendShare = async (e) => {
    e.preventDefault();
    if (!selectedUserId) {
      setShareError('יש לבחור משתמש לשיתוף');
      return;
    }

    const activeVideoId = video?._id || videoId;

    try {
      setSendingShare(true);
      setShareError('');
      setShareFeedback('');
      await api.post('/share/video', {
        videoId: activeVideoId,
        recipientId: selectedUserId,
      });
      setShareFeedback('ההתראה נשלחה למשתמש בהצלחה!');
      setSelectedUserId('');
    } catch (err) {
      setShareError(err.response?.data?.error?.message || 'שגיאה בשליחת השיתוף');
    } finally {
      setSendingShare(false);
    }
  };

  const activeVideoId = video?._id || videoId;

  return (
    <div dir="rtl" className="mx-auto max-w-4xl px-4 py-6">
      {video?.youtubeVideoId && (
        <div className="mb-6 overflow-hidden rounded-2xl border border-slate-200 bg-black aspect-video">
          <iframe
            src={`https://www.youtube.com/embed/${video.youtubeVideoId}`}
            title={video.title || 'סרטון'}
            className="h-full w-full"
            allowFullScreen
          />
        </div>
      )}

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          {video?.title && (
            <h1 className="text-2xl font-bold text-slate-900">{video.title}</h1>
          )}
          {video?.description && (
            <p className="mt-2 text-sm text-slate-600 whitespace-pre-line">{video.description}</p>
          )}
        </div>

        {activeVideoId && isAuthenticated && (
          <button
            type="button"
            onClick={handleOpenShareModal}
            className="shrink-0 rounded-xl bg-sky-700 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-800 transition"
          >
            שתף
          </button>
        )}
      </div>

      {!video && !loading && (
        <p className="mt-4 text-sm text-slate-500">מציג תגובות עבור סרטון: {videoId}</p>
      )}

      {/* חלון בחירת משתמש ושליחה (SEND) */}
      {isShareOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={handleSendShare}
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-slate-900">שיתוף סרטון למשתמש</h2>
              <button
                type="button"
                onClick={() => setIsShareOpen(false)}
                className="text-sm text-slate-400 hover:text-slate-700"
              >
                ✕
              </button>
            </div>

            <div className="mt-4">
              <input
                type="text"
                value={searchQuery}
                onChange={handleSearchChange}
                placeholder="חיפוש לפי שם משתמש או תצוגה..."
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-sky-600 focus:outline-none"
              />
            </div>

            <div className="mt-3 max-h-56 overflow-y-auto rounded-xl border border-slate-200 divide-y divide-slate-100">
              {loadingUsers ? (
                <p className="p-3 text-xs text-slate-500">טוען משתמשים...</p>
              ) : users.length === 0 ? (
                <p className="p-3 text-xs text-slate-500">לא נמצאו משתמשים</p>
              ) : (
                users.map((u) => {
                  const isSelected = String(selectedUserId) === String(u._id);
                  return (
                    <button
                      key={u._id}
                      type="button"
                      onClick={() => setSelectedUserId(u._id)}
                      className={`flex w-full items-center justify-between px-3 py-2.5 text-right text-sm transition ${
                        isSelected
                          ? 'bg-sky-50 font-semibold text-sky-900'
                          : 'bg-white text-slate-800 hover:bg-slate-50'
                      }`}
                    >
                      <div>
                        <div>{u.displayName || u.username}</div>
                        {u.username && (
                          <div className="text-xs text-slate-400" dir="ltr">
                            @{u.username}
                          </div>
                        )}
                      </div>
                      {isSelected && <span className="text-xs font-bold text-sky-700">✓ נבחר</span>}
                    </button>
                  );
                })
              )}
            </div>

            {shareError && (
              <p className="mt-3 text-xs font-medium text-red-600">{shareError}</p>
            )}
            {shareFeedback && (
              <p className="mt-3 text-xs font-semibold text-emerald-700">{shareFeedback}</p>
            )}

            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsShareOpen(false)}
                className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                סגור
              </button>
              <button
                type="submit"
                disabled={sendingShare || !selectedUserId}
                className="rounded-xl bg-sky-700 px-5 py-2 text-xs font-bold text-white hover:bg-sky-800 disabled:opacity-50 transition"
              >
                {sendingShare ? 'שולח...' : 'SEND'}
              </button>
            </div>
          </form>
        </div>
      )}

      {activeVideoId && <CommentSection videoId={activeVideoId} />}
    </div>
  );
}