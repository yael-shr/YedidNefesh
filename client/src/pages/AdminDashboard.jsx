import { Component } from 'react';
import AdminDashboardCharts from '../components/admin/AdminDashboardCharts';

class ChartsErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, retryKey: 0 };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error) {
    console.error('AdminDashboardCharts render error:', error);
  }

  handleRetry = () => {
    this.setState((prev) => ({ hasError: false, retryKey: prev.retryKey + 1 }));
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-right text-red-700 space-y-3">
          <p>אירעה שגיאה בהצגת הגרפים.</p>
          <button
            type="button"
            onClick={this.handleRetry}
            className="rounded-lg border border-red-300 bg-white px-3 py-1.5 text-sm font-medium text-red-800 hover:bg-red-100"
          >
            נסה שוב
          </button>
        </div>
      );
    }

    return <AdminDashboardCharts key={this.state.retryKey} />;
  }
}

export default function AdminDashboard() {
  return (
    <main dir="rtl" className="mx-auto max-w-7xl space-y-6 p-6">
      <header className="flex flex-col gap-1 border-b pb-4">
        <h1 className="text-2xl font-bold text-slate-900">דאשבורד ניהול</h1>
        <p className="text-sm text-slate-600">
          מעקב בזמן אמת אחר צפיות, צמיחת קהילה, ערוצים מובילים וקמפיינים ממומנים.
        </p>
      </header>

      <ChartsErrorBoundary />
    </main>
  );
}