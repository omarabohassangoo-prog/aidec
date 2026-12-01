import React, { useEffect } from 'react';
import { FolderOpen, Trash2, X } from 'lucide-react';
import { SavedBlueprint } from '../types/blueprint';

interface SavedProjectsModalProps {
  isOpen: boolean;
  onClose: () => void;
  savedList: SavedBlueprint[];
  onLoad: (item: SavedBlueprint) => void;
  onDelete: (id: string) => void;
}

export const SavedProjectsModal: React.FC<SavedProjectsModalProps> = ({
  isOpen,
  onClose,
  savedList,
  onLoad,
  onDelete,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="saved-modal-title"
      className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 max-w-2xl w-full p-6 shadow-2xl space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
          <h3
            id="saved-modal-title"
            className="font-bold text-base text-slate-900 dark:text-white"
          >
            سجل المشاريع والمخططات المحفوظة
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center text-slate-500 cursor-pointer"
            aria-label="إغلاق"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {savedList.length === 0 ? (
          <div className="py-12 text-center space-y-2">
            <FolderOpen className="w-8 h-8 text-slate-400 mx-auto" />
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
              لا توجد مشاريع محفوظة بعد
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              اضغط على &quot;حفظ المشروع&quot; في شريط الأدوات لحفظ المخططات المولدة والعودة
              إليها لاحقاً.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-slate-800 max-h-[420px] overflow-y-auto">
            {savedList.map((item) => {
              const stageCount = (
                ['stage1', 'stage2', 'stage3', 'stage4', 'stage5'] as const
              ).filter((k) => item.sections[k]?.trim().length > 0).length;
              const customCount = Object.keys(item.sections.customDocs || {}).length;
              const totalCount = stageCount + customCount;

              return (
                <div
                  key={item.id}
                  className="py-3.5 flex items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <h4 className="font-bold text-sm text-slate-900 dark:text-slate-100 truncate">
                      {item.config.name || 'مشروع بدون اسم'}
                    </h4>
                    <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-mono tabular-nums">
                      <span>{item.config.scale}</span>
                      <span aria-hidden="true">·</span>
                      <span>{totalCount} أقسام مولدة</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {new Date(item.savedAt).toLocaleDateString('ar-EG')}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onLoad(item)}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white transition-colors cursor-pointer"
                    >
                      فتح
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(item.id)}
                      className="p-2 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors cursor-pointer"
                      aria-label="حذف المشروع"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
