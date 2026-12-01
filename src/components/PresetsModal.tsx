import React, { useEffect } from 'react';
import { ArrowLeft, X } from 'lucide-react';
import { PROJECT_PRESETS } from '../data/blueprintData';
import { ProjectPreset } from '../types/blueprint';

interface PresetsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectPreset: (preset: ProjectPreset) => void;
}

export const PresetsModal: React.FC<PresetsModalProps> = ({
  isOpen,
  onClose,
  onSelectPreset,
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
      aria-labelledby="presets-modal-title"
      className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 max-w-2xl w-full p-6 shadow-2xl space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
          <h3
            id="presets-modal-title"
            className="font-bold text-base text-slate-900 dark:text-white"
          >
            قوالب المشاريع الجاهزة للتعبئة السريعة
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

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {PROJECT_PRESETS.map((preset) => (
            <button
              key={preset.title}
              type="button"
              onClick={() => onSelectPreset(preset)}
              className="text-right p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 hover:border-indigo-500 transition-colors group cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="text-[11px] font-medium text-indigo-600 dark:text-indigo-400">
                  {preset.scale}
                </span>
                <ArrowLeft className="w-3.5 h-3.5 text-slate-400 group-hover:text-indigo-500 group-hover:-translate-x-1 transition-transform" />
              </div>
              <h4 className="font-bold text-sm text-slate-900 dark:text-slate-100 mb-1">
                {preset.title}
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                {preset.desc}
              </p>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
