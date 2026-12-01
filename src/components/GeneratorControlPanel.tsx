import React, { useState } from 'react';
import {
  CheckCircle2,
  Cpu,
  Database,
  FileText,
  Network,
  Play,
  Plug,
  Rocket,
  Terminal,
  Users,
  Zap,
} from 'lucide-react';
import { DOCUMENT_TEMPLATES, GENERATION_STAGES } from '../data/blueprintData';
import { FREE_AI_MODELS, type FreeAIModelId } from '../data/aiModels';
import { DocumentTemplate, GenerationStage, StageId } from '../types/blueprint';

interface GeneratorControlPanelProps {
  isGenerating: boolean;
  selectedModel: FreeAIModelId;
  onSelectedModelChange: (modelId: FreeAIModelId) => void;
  completedStages: Record<StageId, boolean>;
  completedCustomDocs: Record<string, boolean>;
  onGenerateFull: () => void;
  onResumeMissing: () => void;
  onGeneratePrompts: () => void;
  onGenerateSingleStage: (stageId: StageId) => void;
  onGenerateCustomDoc: (template: DocumentTemplate, customInstructions: string) => void;
  documentsSectionRef?: React.RefObject<HTMLDivElement | null>;
}

function getStageIcon(iconKey: GenerationStage['iconKey']) {
  switch (iconKey) {
    case 'sitemap':
      return Network;
    case 'database':
      return Database;
    case 'users':
      return Users;
    case 'plug':
      return Plug;
    case 'rocket':
      return Rocket;
  }
}

export const GeneratorControlPanel: React.FC<GeneratorControlPanelProps> = ({
  isGenerating,
  selectedModel,
  onSelectedModelChange,
  completedStages,
  completedCustomDocs,
  onGenerateFull,
  onResumeMissing,
  onGeneratePrompts,
  onGenerateSingleStage,
  onGenerateCustomDoc,
  documentsSectionRef,
}) => {
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>(
    DOCUMENT_TEMPLATES[0].id
  );
  const [customNotes, setCustomNotes] = useState('');

  const activeTemplate =
    DOCUMENT_TEMPLATES.find((t) => t.id === selectedTemplateId) ||
    DOCUMENT_TEMPLATES[0];

  const completedCount = GENERATION_STAGES.filter(
    (s) => completedStages[s.id]
  ).length;
  const hasPartialProgress =
    completedCount > 0 && completedCount < GENERATION_STAGES.length;

  return (
    <div className="space-y-4">
      {/* Main Blueprint Engine */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
              <Cpu className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <span>03. محرك التوليد المعماري الشامل</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
              اختر أحد النماذج المجانية المتاحة عبر Gateway لتوليد مخططك المعماري عبر خمس مراحل مترابطة.
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
            {completedCount}/5
          </span>
        </div>

        <div className="rounded-lg border border-indigo-200 dark:border-indigo-900/70 bg-indigo-50/60 dark:bg-indigo-950/20 p-3">
          <label
            htmlFor="free-ai-model"
            className="block text-xs font-semibold text-slate-800 dark:text-slate-100 mb-1.5"
          >
            نموذج الذكاء الاصطناعي المجاني
          </label>
          <select
            id="free-ai-model"
            value={selectedModel}
            disabled={isGenerating}
            onChange={(event) => onSelectedModelChange(event.target.value as FreeAIModelId)}
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 disabled:opacity-60"
          >
            {FREE_AI_MODELS.map((model) => (
              <option key={model.id} value={model.id}>
                {model.name}
              </option>
            ))}
          </select>
          <p className="mt-1.5 text-[11px] leading-relaxed text-slate-600 dark:text-slate-400">
            عبر Vercel AI Gateway؛ ينتقل تلقائيًا للنموذج المجاني الآخر عند تعذر الأول. التوفر والحصص قد تتغير.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            disabled={isGenerating}
            onClick={onGenerateFull}
            className="w-full py-2.5 px-4 rounded-lg font-semibold text-xs sm:text-sm bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed text-white transition-colors flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <Zap className="w-4 h-4 shrink-0" />
            <span>توليد المخطط الشامل (5 مراحل)</span>
          </button>

          <button
            type="button"
            disabled={isGenerating}
            onClick={onGeneratePrompts}
            className="w-full py-2.5 px-4 rounded-lg font-semibold text-xs sm:text-sm bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700 transition-colors flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <Terminal className="w-4 h-4 text-amber-500 shrink-0" />
            <span>توليد أوامر البناء التسلسلية</span>
          </button>
        </div>

        {hasPartialProgress && (
          <button
            type="button"
            disabled={isGenerating}
            onClick={onResumeMissing}
            className="w-full py-2 px-3.5 rounded-lg font-semibold text-xs bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/40 dark:hover:bg-indigo-900/40 border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            <Play className="w-3.5 h-3.5 shrink-0" />
            <span>
              استكمال المراحل المتبقية ({GENERATION_STAGES.length - completedCount}{' '}
              مراحل ناقصة)
            </span>
          </button>
        )}

        <div className="pt-3 border-t border-slate-200 dark:border-slate-800">
          <p className="text-xs font-semibold text-slate-600 dark:text-slate-400 mb-2">
            توليد أو تحديث مرحلة هندسية محددة:
          </p>
          <div className="flex flex-wrap gap-2">
            {GENERATION_STAGES.map((stage) => {
              const Icon = getStageIcon(stage.iconKey);
              const isDone = completedStages[stage.id];
              return (
                <button
                  key={stage.id}
                  type="button"
                  disabled={isGenerating}
                  onClick={() => onGenerateSingleStage(stage.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                    isDone
                      ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 hover:bg-emerald-100 dark:hover:bg-emerald-900/40'
                      : 'bg-slate-50 hover:bg-indigo-50 dark:bg-slate-950 dark:hover:bg-indigo-950/40 border-slate-200 dark:border-slate-800 hover:border-indigo-400/50 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  {isDone ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                  ) : (
                    <Icon className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                  )}
                  <span>{stage.shortTitle}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Specialized Document & Diagram Studio */}
      <section
        ref={documentsSectionRef}
        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
      >
        <div>
          <h2 className="font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
            <FileText className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>04. استوديو إنتاج الوثائق والمخططات المتخصصة</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            اختر نوع الوثيقة أو المخطط المطلوب إنتاجه؛ يتم حفظ كل وثيقة بشكل مستقل
            ضمن مساحة المعاينة.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {DOCUMENT_TEMPLATES.map((tpl) => {
            const isSelected = tpl.id === selectedTemplateId;
            const isGenerated = Boolean(completedCustomDocs[tpl.id]);
            return (
              <button
                key={tpl.id}
                type="button"
                onClick={() => setSelectedTemplateId(tpl.id)}
                className={`text-right p-3 rounded-lg border transition-colors cursor-pointer ${
                  isSelected
                    ? 'border-indigo-500 bg-indigo-50/50 dark:bg-indigo-950/30'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-0.5">
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    {tpl.category}
                  </span>
                  {isGenerated && (
                    <CheckCircle2
                      className="w-3.5 h-3.5 text-emerald-500 shrink-0"
                      aria-label="تم الإنتاج"
                    />
                  )}
                </div>
                <div className="font-bold text-xs text-slate-900 dark:text-slate-100">
                  {tpl.title}
                </div>
              </button>
            );
          })}
        </div>

        <div className="text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg p-3">
          {activeTemplate.description}
        </div>

        <div>
          <label
            htmlFor="custom-doc-notes"
            className="block text-xs font-semibold mb-1.5 text-slate-700 dark:text-slate-300"
          >
            توجيهات إضافية للوثيقة (اختياري)
          </label>
          <input
            id="custom-doc-notes"
            type="text"
            value={customNotes}
            onChange={(e) => setCustomNotes(e.target.value)}
            placeholder="مثال: ركز على جداول الفواتير والضرائب أو أضف مخطط Sequence للدفع..."
            className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 focus:border-indigo-500 outline-none text-xs text-slate-900 dark:text-slate-100"
          />
        </div>

        <button
          type="button"
          disabled={isGenerating}
          onClick={() => onGenerateCustomDoc(activeTemplate, customNotes)}
          className="w-full py-2.5 px-4 rounded-lg font-semibold text-xs sm:text-sm bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed text-white transition-colors flex items-center justify-center gap-2 cursor-pointer"
        >
          <FileText className="w-4 h-4 shrink-0" />
          <span>إنتاج: {activeTemplate.title}</span>
        </button>
      </section>
    </div>
  );
};
