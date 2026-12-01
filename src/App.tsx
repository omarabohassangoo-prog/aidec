import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BookmarkPlus, Moon, RotateCcw, Sun } from 'lucide-react';
import {
  DEFAULT_PROJECT_CONFIG,
  FEATURE_GROUPS,
  GENERATION_STAGES,
} from './data/blueprintData';
import {
  DocumentTemplate,
  ExtractedPrompt,
  GeneratedSections,
  GenerationMode,
  OutputTab,
  ProjectConfig,
  ProjectPreset,
  SavedBlueprint,
  SectionFilter,
  StageId,
  ToastItem,
} from './types/blueprint';
import {
  buildPriorContextSummary,
  extractPromptsFromMarkdown,
} from './utils/markdownParser';
import { Header } from './components/Header';
import { ProjectConfigCard } from './components/ProjectConfigCard';
import { FeatureMatrixCard } from './components/FeatureMatrixCard';
import { GeneratorControlPanel } from './components/GeneratorControlPanel';
import { OutputWorkspace } from './components/OutputWorkspace';
import { PresetsModal } from './components/PresetsModal';
import { SavedProjectsModal } from './components/SavedProjectsModal';
import { ToastContainer } from './components/ToastContainer';
import { DEFAULT_AI_MODEL, type FreeAIModelId } from './data/aiModels';

const STORAGE_KEY_SAVED = 'ai_blueprint_studio_saved_v1';
const STORAGE_KEY_DRAFT = 'ai_blueprint_studio_draft_v1';

const EMPTY_SECTIONS: GeneratedSections = {
  stage1: '',
  stage2: '',
  stage3: '',
  stage4: '',
  stage5: '',
  customDocs: {},
};

const ALL_FEATURE_IDS = FEATURE_GROUPS.flatMap((g) => g.items.map((i) => i.id));
const TOTAL_FEATURES_COUNT = ALL_FEATURE_IDS.length;

function normalizeSections(raw: unknown): GeneratedSections {
  if (!raw || typeof raw !== 'object') return EMPTY_SECTIONS;
  const obj = raw as Record<string, unknown>;
  return {
    stage1: typeof obj.stage1 === 'string' ? obj.stage1 : '',
    stage2: typeof obj.stage2 === 'string' ? obj.stage2 : '',
    stage3: typeof obj.stage3 === 'string' ? obj.stage3 : '',
    stage4: typeof obj.stage4 === 'string' ? obj.stage4 : '',
    stage5: typeof obj.stage5 === 'string' ? obj.stage5 : '',
    customDocs:
      obj.customDocs && typeof obj.customDocs === 'object'
        ? (obj.customDocs as GeneratedSections['customDocs'])
        : {},
  };
}

interface DraftSnapshot {
  config: ProjectConfig;
  selectedFeatures: string[];
  sections: GeneratedSections;
  prompts: ExtractedPrompt[];
}

function loadDraft(): DraftSnapshot | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_DRAFT);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<DraftSnapshot>;
    return {
      config: parsed.config
        ? { ...DEFAULT_PROJECT_CONFIG, ...parsed.config }
        : DEFAULT_PROJECT_CONFIG,
      selectedFeatures: Array.isArray(parsed.selectedFeatures)
        ? parsed.selectedFeatures
        : ALL_FEATURE_IDS,
      sections: normalizeSections(parsed.sections),
      prompts: Array.isArray(parsed.prompts) ? parsed.prompts : [],
    };
  } catch {
    return null;
  }
}

export default function App() {
  const initialDraft = useMemo(() => loadDraft(), []);

  const [isDark, setIsDark] = useState(true);
  const [config, setConfig] = useState<ProjectConfig>(
    () => initialDraft?.config ?? DEFAULT_PROJECT_CONFIG
  );
  const [selectedFeatures, setSelectedFeatures] = useState<Set<string>>(
    () => new Set(initialDraft?.selectedFeatures ?? ALL_FEATURE_IDS)
  );
  const [sections, setSections] = useState<GeneratedSections>(
    () => initialDraft?.sections ?? EMPTY_SECTIONS
  );
  const [prompts, setPrompts] = useState<ExtractedPrompt[]>(
    () => initialDraft?.prompts ?? []
  );
  const [activeTab, setActiveTab] = useState<OutputTab>('preview');
  const [sectionFilter, setSectionFilter] = useState<SectionFilter>('all');

  const [isGenerating, setIsGenerating] = useState(false);
  const [selectedModel, setSelectedModel] = useState<FreeAIModelId>(DEFAULT_AI_MODEL);
  const [progressStatus, setProgressStatus] = useState({
    title: '',
    subtitle: '',
    percent: 0,
  });

  const [presetsOpen, setPresetsOpen] = useState(false);
  const [savedOpen, setSavedOpen] = useState(false);
  const [savedList, setSavedList] = useState<SavedBlueprint[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_SAVED);
      if (!raw) return [];
      const parsed = JSON.parse(raw) as SavedBlueprint[];
      return Array.isArray(parsed)
        ? parsed.map((item) => ({
            ...item,
            sections: normalizeSections(item.sections),
          }))
        : [];
    } catch {
      return [];
    }
  });

  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const nameInputRef = useRef<HTMLInputElement | null>(null);
  const descInputRef = useRef<HTMLTextAreaElement | null>(null);
  const documentsSectionRef = useRef<HTMLDivElement | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) root.classList.add('dark');
    else root.classList.remove('dark');
  }, [isDark]);

  // Auto-save current draft to localStorage
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        const snapshot: DraftSnapshot = {
          config,
          selectedFeatures: Array.from(selectedFeatures),
          sections,
          prompts,
        };
        localStorage.setItem(STORAGE_KEY_DRAFT, JSON.stringify(snapshot));
      } catch {
        // Ignore storage quota errors
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [config, selectedFeatures, sections, prompts]);

  const showToast = useCallback(
    (message: string, type: ToastItem['type'] = 'info') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, message, type }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3500);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const copyText = useCallback(
    async (text: string, msg: string) => {
      if (!text.trim()) {
        showToast('لا يوجد نص لنسخه', 'error');
        return;
      }
      try {
        await navigator.clipboard.writeText(text);
        showToast(msg, 'success');
      } catch {
        const textarea = document.createElement('textarea');
        textarea.value = text;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
        showToast(msg, 'success');
      }
    },
    [showToast]
  );

  const completedStages = useMemo<Record<StageId, boolean>>(
    () => ({
      stage1: sections.stage1.trim().length > 0,
      stage2: sections.stage2.trim().length > 0,
      stage3: sections.stage3.trim().length > 0,
      stage4: sections.stage4.trim().length > 0,
      stage5: sections.stage5.trim().length > 0,
    }),
    [sections]
  );

  const completedCustomDocs = useMemo<Record<string, boolean>>(() => {
    const map: Record<string, boolean> = {};
    Object.entries(sections.customDocs).forEach(([id, doc]) => {
      map[id] = Boolean(doc?.markdown?.trim());
    });
    return map;
  }, [sections.customDocs]);

  const activeFeaturesText = useMemo(() => {
    const lines: string[] = [];
    FEATURE_GROUPS.forEach((group) => {
      group.items.forEach((item) => {
        if (selectedFeatures.has(item.id)) {
          lines.push(`- [${item.code}] ${item.name}: ${item.desc}`);
        }
      });
    });
    return lines.join('\n');
  }, [selectedFeatures]);

  const validateInputs = useCallback(() => {
    if (!config.name.trim()) {
      showToast('يرجى إدخال اسم المشروع أولاً', 'error');
      nameInputRef.current?.focus();
      return false;
    }
    if (!config.desc.trim()) {
      showToast('يرجى إدخال وصف ومواصفات المشروع', 'error');
      descInputRef.current?.focus();
      return false;
    }
    if (selectedFeatures.size === 0) {
      showToast('يرجى تحديد بند واحد على الأقل من مصفوفة المتطلبات', 'error');
      return false;
    }
    return true;
  }, [config.name, config.desc, selectedFeatures.size, showToast]);

  const requestGeneration = useCallback(
    async (
      mode: GenerationMode,
      signal: AbortSignal,
      contextSections: GeneratedSections,
      extra?: {
        documentTemplateId?: string;
        documentTemplateTitle?: string;
        customInstructions?: string;
      }
    ) => {
      const priorContext = buildPriorContextSummary(contextSections, mode);
      const response = await fetch('/api/blueprints/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal,
        body: JSON.stringify({
          mode,
          project: config,
          activeFeaturesText,
          selectedFeatureIds: Array.from(selectedFeatures),
          modelId: selectedModel,
          priorContext,
          ...extra,
        }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        markdown?: string;
        error?: string;
      };

      if (!response.ok || !data.markdown) {
        throw new Error(data.error || `خطأ في الخادم (${response.status})`);
      }

      return data.markdown;
    },
    [config, activeFeaturesText, selectedFeatures, selectedModel]
  );

  const handleCancelGeneration = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsGenerating(false);
    showToast('تم إيقاف عملية التوليد بناءً على طلبك', 'info');
  }, [showToast]);

  const isAbortError = (err: unknown) =>
    err instanceof DOMException && err.name === 'AbortError';

  const handleGenerateSingleStage = async (stageId: StageId) => {
    if (isGenerating || !validateInputs()) return;
    const stageObj = GENERATION_STAGES.find((s) => s.id === stageId);
    if (!stageObj) return;

    const controller = new AbortController();
    abortControllerRef.current = controller;

    setIsGenerating(true);
    setProgressStatus({
      title: `جاري توليد ${stageObj.shortTitle}...`,
      subtitle: stageObj.fullTitle,
      percent: 40,
    });

    try {
      const markdown = await requestGeneration(
        stageId,
        controller.signal,
        sections
      );
      setSections((prev) => ({ ...prev, [stageId]: markdown }));
      if (stageId === 'stage5') {
        const extracted = extractPromptsFromMarkdown(markdown);
        if (extracted.length > 0) setPrompts(extracted);
      }
      setSectionFilter(stageId);
      setActiveTab('preview');
      showToast(`تم توليد ${stageObj.shortTitle} بنجاح`, 'success');
    } catch (error) {
      if (!isAbortError(error)) {
        const msg = error instanceof Error ? error.message : 'تعذر إتمام التوليد';
        showToast(msg, 'error');
      }
    } finally {
      abortControllerRef.current = null;
      setIsGenerating(false);
    }
  };

  const runStagesSequence = async (stagesToRun: typeof GENERATION_STAGES) => {
    if (isGenerating || !validateInputs() || stagesToRun.length === 0) return;

    const controller = new AbortController();
    abortControllerRef.current = controller;

    setIsGenerating(true);
    const total = stagesToRun.length;
    let workingSections: GeneratedSections = { ...sections };

    try {
      for (let i = 0; i < total; i++) {
        if (controller.signal.aborted) break;
        const stage = stagesToRun[i];
        const percent = Math.round((i / total) * 100) + 10;
        setProgressStatus({
          title: `جاري بناء المخطط (${i + 1} من ${total}): ${stage.shortTitle}`,
          subtitle: stage.fullTitle,
          percent,
        });

        const markdown = await requestGeneration(
          stage.id,
          controller.signal,
          workingSections
        );
        workingSections = { ...workingSections, [stage.id]: markdown };
        setSections(workingSections);

        if (stage.id === 'stage5') {
          const extracted = extractPromptsFromMarkdown(markdown);
          if (extracted.length > 0) setPrompts(extracted);
        }
        setSectionFilter('all');
      }

      if (!controller.signal.aborted) {
        setProgressStatus({
          title: 'اكتمل بناء المخططات الهندسية',
          subtitle: 'تم تجهيز المعاينة والمخططات وملفات التصدير.',
          percent: 100,
        });
        setActiveTab('preview');
        showToast(`تم توليد ${total} مراحل معمارية بنجاح`, 'success');
      }
    } catch (error) {
      if (!isAbortError(error)) {
        const msg = error instanceof Error ? error.message : 'توقف التوليد بسبب خطأ';
        showToast(msg, 'error');
      }
    } finally {
      abortControllerRef.current = null;
      setIsGenerating(false);
    }
  };

  const handleGenerateFull = () => {
    void runStagesSequence(GENERATION_STAGES);
  };

  const handleResumeMissingStages = () => {
    const missing = GENERATION_STAGES.filter((s) => !sections[s.id].trim());
    void runStagesSequence(missing);
  };

  const handleGeneratePrompts = async () => {
    if (isGenerating || !validateInputs()) return;

    const controller = new AbortController();
    abortControllerRef.current = controller;

    setIsGenerating(true);
    setProgressStatus({
      title: 'جاري هندسة حزمة أوامر البناء التسلسلية...',
      subtitle: 'تجهيز 6 أوامر برمجية دقيقة لبناء المشروع خطوة بخطوة',
      percent: 45,
    });

    try {
      const markdown = await requestGeneration(
        'promptsOnly',
        controller.signal,
        sections
      );
      const extracted = extractPromptsFromMarkdown(markdown);
      setPrompts(extracted);
      setActiveTab('prompts');
      showToast('تم توليد حزمة أوامر البناء التسلسلية بنجاح', 'success');
    } catch (error) {
      if (!isAbortError(error)) {
        const msg = error instanceof Error ? error.message : 'تعذر توليد الأوامر';
        showToast(msg, 'error');
      }
    } finally {
      abortControllerRef.current = null;
      setIsGenerating(false);
    }
  };

  const handleGenerateCustomDoc = async (
    template: DocumentTemplate,
    customInstructions: string
  ) => {
    if (isGenerating || !validateInputs()) return;

    const controller = new AbortController();
    abortControllerRef.current = controller;

    setIsGenerating(true);
    setProgressStatus({
      title: `جاري إنتاج: ${template.title}...`,
      subtitle: template.description,
      percent: 50,
    });

    try {
      const markdown = await requestGeneration(
        'customDoc',
        controller.signal,
        sections,
        {
          documentTemplateId: template.id,
          documentTemplateTitle: template.title,
          customInstructions,
        }
      );

      setSections((prev) => ({
        ...prev,
        customDocs: {
          ...prev.customDocs,
          [template.id]: {
            id: template.id,
            title: template.title,
            markdown,
            updatedAt: new Date().toISOString(),
          },
        },
      }));
      setSectionFilter(`doc:${template.id}`);
      setActiveTab('preview');
      showToast(`تم إنتاج ${template.title} بنجاح`, 'success');
    } catch (error) {
      if (!isAbortError(error)) {
        const msg = error instanceof Error ? error.message : 'تعذر إنتاج الوثيقة';
        showToast(msg, 'error');
      }
    } finally {
      abortControllerRef.current = null;
      setIsGenerating(false);
    }
  };

  const handleToggleFeature = (id: string) => {
    setSelectedFeatures((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleToggleGroup = (groupId: string) => {
    const group = FEATURE_GROUPS.find((g) => g.id === groupId);
    if (!group) return;
    setSelectedFeatures((prev) => {
      const next = new Set(prev);
      const allSelected = group.items.every((i) => next.has(i.id));
      group.items.forEach((i) => {
        if (allSelected) next.delete(i.id);
        else next.add(i.id);
      });
      return next;
    });
  };

  const handleToggleAll = (selectAll: boolean) => {
    if (!selectAll) {
      setSelectedFeatures(new Set());
      showToast('تم إلغاء تحديد جميع البنود', 'info');
      return;
    }
    setSelectedFeatures(new Set(ALL_FEATURE_IDS));
    showToast(
      `تم تفعيل جميع البنود الهندسية (${TOTAL_FEATURES_COUNT}/${TOTAL_FEATURES_COUNT})`,
      'info'
    );
  };

  const handleSelectPreset = (preset: ProjectPreset) => {
    setConfig((prev) => ({
      ...prev,
      name: preset.title,
      scale: preset.scale,
      lang: preset.lang,
      arch: preset.arch,
      db: preset.db,
      hosting: preset.hosting,
      desc: preset.desc,
    }));
    handleToggleAll(true);
    setPresetsOpen(false);
    showToast(`تم تحميل قالب: ${preset.title}`, 'success');
  };

  const handleResetWorkspace = () => {
    if (isGenerating) return;
    setConfig(DEFAULT_PROJECT_CONFIG);
    setSelectedFeatures(new Set(ALL_FEATURE_IDS));
    setSections(EMPTY_SECTIONS);
    setPrompts([]);
    setSectionFilter('all');
    setActiveTab('preview');
    try {
      localStorage.removeItem(STORAGE_KEY_DRAFT);
    } catch {
      // Ignore storage error
    }
    showToast('تم تفريغ مساحة العمل لبدء مشروع جديد', 'info');
  };

  const handleSaveCurrentProject = () => {
    if (!config.name.trim()) {
      showToast('أدخل اسم المشروع قبل الحفظ في السجل', 'error');
      return;
    }
    const entry: SavedBlueprint = {
      id: `${Date.now()}`,
      savedAt: new Date().toISOString(),
      config,
      selectedFeatures: Array.from(selectedFeatures),
      sections,
      prompts,
    };
    const updated = [entry, ...savedList].slice(0, 20);
    setSavedList(updated);
    try {
      localStorage.setItem(STORAGE_KEY_SAVED, JSON.stringify(updated));
    } catch {
      // Ignore storage quota errors
    }
    showToast(`تم حفظ مشروع "${config.name}" في السجل`, 'success');
  };

  const handleLoadSaved = (item: SavedBlueprint) => {
    setConfig(item.config);
    setSelectedFeatures(new Set(item.selectedFeatures));
    setSections(normalizeSections(item.sections));
    setPrompts(item.prompts || []);
    setSectionFilter('all');
    setActiveTab('preview');
    setSavedOpen(false);
    showToast(`تم فتح مشروع: ${item.config.name}`, 'success');
  };

  const handleDeleteSaved = (id: string) => {
    const updated = savedList.filter((item) => item.id !== id);
    setSavedList(updated);
    try {
      localStorage.setItem(STORAGE_KEY_SAVED, JSON.stringify(updated));
    } catch {
      // Ignore storage quota errors
    }
    showToast('تم حذف المشروع من السجل', 'info');
  };

  return (
    <div id="top" className="min-h-screen flex flex-col">
      <Header
        onOpenPresets={() => setPresetsOpen(true)}
        onOpenSaved={() => setSavedOpen(true)}
        onScrollToDocuments={() =>
          documentsSectionRef.current?.scrollIntoView({ behavior: 'smooth' })
        }
        onGenerateFull={handleGenerateFull}
        isGenerating={isGenerating}
      />

      {/* Workspace Utility Bar */}
      <div className="border-b border-slate-200 dark:border-slate-800/80 bg-slate-100/60 dark:bg-slate-900/40">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-slate-300 font-mono tabular-nums">
            <span>توليد المواصفات المعمارية الشاملة ووثائق الأنظمة</span>
            <span aria-hidden="true">·</span>
            <span>
              المتطلبات المفعلة: {selectedFeatures.size} / {TOTAL_FEATURES_COUNT}
            </span>
            <span aria-hidden="true">·</span>
            <span>المشاريع المحفوظة: {savedList.length}</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={isGenerating}
              onClick={handleResetWorkspace}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 disabled:opacity-50 transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
              <span>مشروع جديد</span>
            </button>

            <button
              type="button"
              onClick={handleSaveCurrentProject}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <BookmarkPlus className="w-3.5 h-3.5 text-indigo-500" />
              <span>حفظ المشروع</span>
            </button>

            <button
              type="button"
              onClick={() => setIsDark((prev) => !prev)}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              aria-label="تبديل المظهر"
            >
              {isDark ? (
                <>
                  <Sun className="w-3.5 h-3.5 text-amber-400" />
                  <span>الوضع النهاري</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5 text-slate-700" />
                  <span>الوضع الليلي</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Main 2-Column Engineering Workspace */}
      <main
        id="workspace"
        className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-6"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 space-y-5">
            <ProjectConfigCard
              config={config}
              onChange={setConfig}
              nameInputRef={nameInputRef}
              descInputRef={descInputRef}
            />

            <FeatureMatrixCard
              selectedFeatures={selectedFeatures}
              onToggleFeature={handleToggleFeature}
              onToggleGroup={handleToggleGroup}
              onToggleAll={handleToggleAll}
            />

            <GeneratorControlPanel
              isGenerating={isGenerating}
              selectedModel={selectedModel}
              onSelectedModelChange={setSelectedModel}
              completedStages={completedStages}
              completedCustomDocs={completedCustomDocs}
              onGenerateFull={handleGenerateFull}
              onResumeMissing={handleResumeMissingStages}
              onGeneratePrompts={handleGeneratePrompts}
              onGenerateSingleStage={handleGenerateSingleStage}
              onGenerateCustomDoc={handleGenerateCustomDoc}
              documentsSectionRef={documentsSectionRef}
            />
          </div>

          <div className="lg:col-span-7">
            <OutputWorkspace
              config={config}
              selectedFeatures={Array.from(selectedFeatures)}
              sections={sections}
              prompts={prompts}
              activeTab={activeTab}
              sectionFilter={sectionFilter}
              isDark={isDark}
              isGenerating={isGenerating}
              progressStatus={progressStatus}
              onTabChange={setActiveTab}
              onSectionFilterChange={setSectionFilter}
              onCopy={copyText}
              onNotify={showToast}
              onCancelGeneration={handleCancelGeneration}
              onGeneratePrompts={handleGeneratePrompts}
            />
          </div>
        </div>
      </main>

      <PresetsModal
        isOpen={presetsOpen}
        onClose={() => setPresetsOpen(false)}
        onSelectPreset={handleSelectPreset}
      />

      <SavedProjectsModal
        isOpen={savedOpen}
        onClose={() => setSavedOpen(false)}
        savedList={savedList}
        onLoad={handleLoadSaved}
        onDelete={handleDeleteSaved}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
