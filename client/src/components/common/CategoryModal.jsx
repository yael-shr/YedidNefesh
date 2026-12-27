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
      <div className="w-full max-w-md rounded-2xl border bg-white p-6">
        <h3 className="text-xl font-bold">
          {editingCategory ? '✏️ עריכת קטגוריה' : '➕ הוספת קטגוריה חדשה'}
        </h3>
        {error && (
          <div className="mt-3 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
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
              className="w-full rounded-xl border px-3.5 py-2.5"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-bold">תיאור הקטגוריה</label>
            <textarea
              rows={3}
              value={description}
              onChange={(event) => onDescriptionChange(event.target.value)}
              className="w-full rounded-xl border px-3.5 py-2.5"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={onClose} className="rounded-full border px-4 py-2 text-xs">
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
