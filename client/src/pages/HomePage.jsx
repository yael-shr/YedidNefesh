import { useEffect, useState } from 'react';
import api from '../services/api';

export default function HomePage() {
  const [apiStatus, setApiStatus] = useState('בודק חיבור לשרת...');

  useEffect(() => {
    api
      .get('/health')
      .then((res) => setApiStatus(res.data?.data?.message || 'מחובר'))
      .catch(() => setApiStatus('שגיאה בחיבור לשרת'));
  }, []);

  return (
    <div className="min-h-screen p-8">
      <h1 className="text-2xl font-bold text-slate-800">YedidNefesh — שלד המערכת מוכן</h1>
      <p className="mt-2 text-slate-600">סטטוס API: {apiStatus}</p>
    </div>
  );
}