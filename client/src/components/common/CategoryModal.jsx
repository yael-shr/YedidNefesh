export default function CategoryModal({
  editingCategory,
  name,
  description,
  error,
  submitting,
  onNameChange,
  onDescriptionChange,
  onSubmit,
  onClose,
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="w-full max-w-md rounded-2xl border border-stone-200 bg-white p-6 dark:border-slate-700/80 dark:bg-[#161F33]">
        <h3 className="text-xl font-bold text-[#0F172A] dark:text-white">
          {editingCategory ? '✏️ עריכת קטגוריה' : '➕ הוספת קטגוריה חדשה'}
        </h3>
        {error && (
          <div className="mt-3 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-300">
            {error}
          </div>
        )}
        <form onSubmit={onSubmit} className="mt-4 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-bold">שם הקטגוריה *</label>
            <input
              type="text"
              required
              value={name}
              onChange={(event) => onNameChange(event.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-[#0F172A] outline-none dark:border-slate-700/80 dark:bg-[#0F1629] dark:text-white"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-bold">תיאור הקטגוריה</label>
            <textarea
              rows={3}
              value={description}
              onChange={(event) => onDescriptionChange(event.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-[#0F172A] outline-none dark:border-slate-700/80 dark:bg-[#0F1629] dark:text-white"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={onClose} className="rounded-full border border-stone-300 px-4 py-2 text-xs text-[#0F172A] dark:border-slate-700/80 dark:text-white">
              ביטול
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-full bg-[#D81B45] px-5 py-2 text-xs font-bold text-white"
            >
              {submitting ? 'שומר...' : 'שמור'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
