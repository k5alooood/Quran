import { useState } from 'react';
import { ArrowDown, ArrowUp, ListMusic, Play, Plus, Trash2 } from 'lucide-react';
import { useAppStore } from '@/stores/useAppStore';
import { toArabicDigits } from '@/utils/arabic';

export function PlaylistsView() {
  const playlists = useAppStore((s) => s.playlists);
  const queue = useAppStore((s) => s.queue);
  const createPlaylist = useAppStore((s) => s.createPlaylist);
  const renamePlaylist = useAppStore((s) => s.renamePlaylist);
  const deletePlaylist = useAppStore((s) => s.deletePlaylist);
  const removeFromPlaylist = useAppStore((s) => s.removeFromPlaylist);
  const movePlaylistItem = useAppStore((s) => s.movePlaylistItem);
  const playPlaylist = useAppStore((s) => s.playPlaylist);
  const clearQueue = useAppStore((s) => s.clearQueue);
  const repeatMode = useAppStore((s) => s.repeatMode);
  const cycleRepeatMode = useAppStore((s) => s.cycleRepeatMode);

  const [newName, setNewName] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');

  const repeatLabel =
    repeatMode === 'one' ? 'تكرار الحالية' : repeatMode === 'all' ? 'تكرار القائمة' : 'بدون تكرار';

  return (
    <section className="surface-card p-4 sm:p-6 space-y-5" aria-label="قوائم التشغيل">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <h1 className="font-display font-bold text-xl text-[var(--color-primary)] flex items-center gap-2">
          <ListMusic className="w-5 h-5" />
          <span>قوائم التشغيل</span>
        </h1>
        <button
          type="button"
          onClick={cycleRepeatMode}
          className="touch-target px-3 rounded-full border border-[var(--color-border)] bg-[var(--color-primary-dim)]/50 text-xs font-bold text-[var(--color-primary)]"
        >
          {repeatLabel}
        </button>
      </div>

      {/* Create Playlist Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (newName.trim()) {
            createPlaylist(newName);
            setNewName('');
          }
        }}
        className="flex items-center gap-2"
      >
        <input
          type="text"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="اسم قائمة جديدة (مثل: تلاوات الفجر)..."
          aria-label="اسم قائمة التشغيل الجديدة"
          className="flex-1 px-3 py-2.5 rounded-xl bg-[var(--color-bg-secondary)] border border-[var(--color-separator)] text-sm text-[var(--color-text-primary)]"
        />
        <button
          type="submit"
          className="touch-target px-4 rounded-xl bg-[var(--color-primary)] text-[var(--color-primary-contrast)] text-xs font-bold inline-flex items-center gap-1"
        >
          <Plus className="w-4 h-4" />
          <span>إنشاء</span>
        </button>
      </form>

      {/* Active Queue */}
      {queue.length > 0 && (
        <div className="p-3 rounded-2xl bg-[var(--color-bg-secondary)] border border-[var(--color-separator)] space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[var(--color-primary)]">
              قائمة الانتظار ({toArabicDigits(queue.length)})
            </span>
            <button
              type="button"
              onClick={clearQueue}
              className="text-xs font-bold text-[var(--color-error)] hover:underline"
            >
              مسح الانتظار
            </button>
          </div>
          {queue.map((q) => (
            <div
              key={q.id}
              className="text-xs text-[var(--color-text-primary)] flex justify-between"
            >
              <span>سورة {q.surahName}</span>
              <span className="text-[var(--color-text-muted)]">{q.reciterName}</span>
            </div>
          ))}
        </div>
      )}

      {/* Saved Playlists */}
      {playlists.length === 0 ? (
        <div className="py-8 text-center text-sm text-[var(--color-text-muted)]">
          لا توجد قوائم تشغيل بعد. أنشئ قائمة جديدة ثم أضف إليها السور من قسم التلاوات.
        </div>
      ) : (
        <div className="space-y-3">
          {playlists.map((pl) => (
            <div
              key={pl.id}
              className="p-4 rounded-2xl bg-[var(--color-bg-secondary)]/70 border border-[var(--color-separator)] space-y-3"
            >
              <div className="flex items-center justify-between gap-2 flex-wrap">
                {editingId === pl.id ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      renamePlaylist(pl.id, editingName);
                      setEditingId(null);
                    }}
                    className="flex items-center gap-2 flex-1"
                  >
                    <input
                      type="text"
                      value={editingName}
                      onChange={(e) => setEditingName(e.target.value)}
                      className="flex-1 px-2.5 py-1.5 rounded-lg bg-[var(--color-surface)] border border-[var(--color-border)] text-sm"
                    />
                    <button
                      type="submit"
                      className="px-3 py-1.5 rounded-lg bg-[var(--color-primary)] text-[var(--color-primary-contrast)] text-xs font-bold"
                    >
                      حفظ
                    </button>
                  </form>
                ) : (
                  <div>
                    <h2 className="font-display font-bold text-lg text-[var(--color-text-primary)]">
                      {pl.name}
                    </h2>
                    <p className="text-xs text-[var(--color-text-muted)]">
                      {toArabicDigits(pl.items.length)} تلاوة
                    </p>
                  </div>
                )}

                <div className="flex items-center gap-1.5">
                  {pl.items.length > 0 && (
                    <button
                      type="button"
                      onClick={() => playPlaylist(pl.id, 0)}
                      className="touch-target px-3 rounded-full bg-[var(--color-primary)] text-[var(--color-primary-contrast)] text-xs font-bold inline-flex items-center gap-1"
                    >
                      <Play className="w-3.5 h-3.5" />
                      <span>تشغيل</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(pl.id);
                      setEditingName(pl.name);
                    }}
                    className="touch-target px-2.5 rounded-full border border-[var(--color-separator)] text-xs font-bold text-[var(--color-text-secondary)]"
                  >
                    تعديل
                  </button>
                  <button
                    type="button"
                    onClick={() => deletePlaylist(pl.id)}
                    aria-label={`حذف قائمة ${pl.name}`}
                    className="touch-target rounded-full flex items-center justify-center text-[var(--color-error)]"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {pl.items.length > 0 && (
                <div className="space-y-1.5">
                  {pl.items.map((item, idx) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[var(--color-surface)] border border-[var(--color-separator)]"
                    >
                      <button
                        type="button"
                        onClick={() => playPlaylist(pl.id, idx)}
                        className="flex-1 text-start min-w-0"
                      >
                        <div className="text-sm font-bold text-[var(--color-text-primary)] truncate">
                          سورة {item.surahName}
                        </div>
                        <div className="text-xs text-[var(--color-text-muted)] truncate">
                          {item.reciterName}
                        </div>
                      </button>

                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => movePlaylistItem(pl.id, idx, idx - 1)}
                          aria-label="تحريك للأعلى"
                          className="p-2 text-[var(--color-text-muted)] disabled:opacity-30"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === pl.items.length - 1}
                          onClick={() => movePlaylistItem(pl.id, idx, idx + 1)}
                          aria-label="تحريك للأسفل"
                          className="p-2 text-[var(--color-text-muted)] disabled:opacity-30"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeFromPlaylist(pl.id, item.id)}
                          aria-label={`إزالة سورة ${item.surahName}`}
                          className="p-2 text-[var(--color-error)]"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
