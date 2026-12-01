import React, { useEffect, useMemo, useRef, useState } from 'react';
import DOMPurify from 'dompurify';
import { marked } from 'marked';
import {
  Archive,
  BookOpen,
  Code2,
  Copy,
  Database,
  FileCode,
  FileDown,
  FileText,
  Layers,
  Loader2,
  Network,
  ShieldCheck,
  Square,
  Table2,
  Terminal,
} from 'lucide-react';
import { GENERATION_STAGES } from '../data/blueprintData';
import {
  ExtractedPrompt,
  GeneratedSections,
  OutputTab,
  ProjectConfig,
  SectionFilter,
  ToastItem,
} from '../types/blueprint';
import { extractMermaidDiagrams } from '../utils/markdownParser';
import { exportProjectToZip } from '../utils/zipExporter';
import { MermaidView } from './MermaidView';

interface OutputWorkspaceProps {
  config: ProjectConfig;
  selectedFeatures: string[];
  sections: GeneratedSections;
  prompts: ExtractedPrompt[];
  activeTab: OutputTab;
  sectionFilter: SectionFilter;
  isDark: boolean;
  isGenerating: boolean;
  progressStatus: {
    title: string;
    subtitle: string;
    percent: number;
  };
  onTabChange: (tab: OutputTab) => void;
  onSectionFilterChange: (filter: SectionFilter) => void;
  onCopy: (text: string, msg: string) => void;
  onNotify: (msg: string, type?: ToastItem['type']) => void;
  onCancelGeneration: () => void;
  onGeneratePrompts: () => void;
}

export const OutputWorkspace: React.FC<OutputWorkspaceProps> = ({
  config,
  selectedFeatures,
  sections,
  prompts,
  activeTab,
  sectionFilter,
  isDark,
  isGenerating,
  progressStatus,
  onTabChange,
  onSectionFilterChange,
  onCopy,
  onNotify,
  onCancelGeneration,
  onGeneratePrompts,
}) => {
  const previewRef = useRef<HTMLDivElement | null>(null);
  const [isExportingZip, setIsExportingZip] = useState(false);

  const customDocsList = useMemo(
    () => Object.values(sections.customDocs || {}),
    [sections.customDocs]
  );

  const combinedMarkdown = useMemo(() => {
    const hasStage = GENERATION_STAGES.some(
      (s) => sections[s.id].trim() !== ''
    );
    const hasCustom = customDocsList.length > 0;
    if (!hasStage && !hasCustom) return '';

    if (sectionFilter !== 'all') {
      if (sectionFilter.startsWith('doc:')) {
        const docId = sectionFilter.slice(4);
        return (
          sections.customDocs?.[docId]?.markdown ||
          '> لم يتم إنتاج هذه الوثيقة بعد.'
        );
      }
      const stageId = sectionFilter as keyof Omit<GeneratedSections, 'customDocs'>;
      return (
        sections[stageId] ||
        '> لم يتم توليد هذا القسم بعد. اختر المرحلة من لوحة المحرك لتوليدها.'
      );
    }

    const header = [
      `# الوثيقة الهندسية والمعمارية الشاملة: ${config.name || 'مشروع جديد'}`,
      '',
      `> الحجم: ${config.scale} · التقنية: ${config.lang} · قاعدة البيانات: ${config.db}`,
      '',
      '---',
      '',
    ].join('\n');

    const stageBodies = GENERATION_STAGES.map((s) => sections[s.id]).filter(
      (content) => content && content.trim() !== ''
    );

    const customBodies = customDocsList
      .map((doc) => doc.markdown)
      .filter((content) => content && content.trim() !== '');

    return header + [...stageBodies, ...customBodies].join('\n\n---\n\n');
  }, [sections, sectionFilter, config, customDocsList]);

  const structuredJson = useMemo(() => {
    return JSON.stringify(
      {
        meta: {
          generator: 'AI Blueprint Studio',
          generatedAt: new Date().toISOString(),
        },
        project: config,
        selectedFeatureIds: selectedFeatures,
        architectureSections: sections,
        sequentialPrompts: prompts,
      },
      null,
      2
    );
  }, [config, selectedFeatures, sections, prompts]);

  const diagrams = useMemo(
    () => extractMermaidDiagrams(combinedMarkdown),
    [combinedMarkdown]
  );

  const sanitizedHtml = useMemo(() => {
    if (!combinedMarkdown) return '';
    const rawHtml = marked.parse(combinedMarkdown, { async: false }) as string;
    return DOMPurify.sanitize(rawHtml, {
      USE_PROFILES: { html: true },
    });
  }, [combinedMarkdown]);

  // Attach copy buttons to rendered code blocks safely
  useEffect(() => {
    const root = previewRef.current;
    if (!root || activeTab !== 'preview') return;

    const pres = root.querySelectorAll('pre');
    pres.forEach((pre) => {
      if (pre.querySelector('[data-copy-btn="true"]')) return;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.setAttribute('data-copy-btn', 'true');
      btn.className =
        'absolute top-2.5 right-2.5 px-2.5 py-1 rounded-md bg-slate-800 hover:bg-indigo-600 text-slate-200 text-[11px] font-sans font-semibold transition-colors border border-slate-700 cursor-pointer';
      btn.textContent = 'نسخ';
      btn.onclick = () => {
        const codeEl = pre.querySelector('code');
        let text = '';
        if (codeEl) {
          text = codeEl.textContent || '';
        } else {
          const clone = pre.cloneNode(true) as HTMLElement;
          clone
            .querySelectorAll('[data-copy-btn="true"]')
            .forEach((el) => el.remove());
          text = clone.textContent || '';
        }
        onCopy(text.trim(), 'تم نسخ كتلة الكود بنجاح');
      };
      pre.appendChild(btn);
    });
  }, [sanitizedHtml, activeTab, onCopy]);

  const handleCopyCurrent = () => {
    let textToCopy = '';
    if (activeTab === 'json') {
      textToCopy = structuredJson;
    } else if (activeTab === 'prompts' && prompts.length > 0) {
      textToCopy = prompts
        .map((p) => `### ${p.title}\n${p.prompt}`)
        .join('\n\n---\n\n');
    } else {
      textToCopy = combinedMarkdown;
    }

    if (!textToCopy.trim()) {
      onNotify('لا يوجد محتوى لنسخه حالياً', 'error');
      return;
    }
    onCopy(textToCopy, 'تم نسخ المحتوى بالكامل إلى الحافظة');
  };

  const triggerDownload = (content: string, filename: string, mimeType: string) => {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleDownloadMarkdown = () => {
    if (!combinedMarkdown.trim()) {
      onNotify('قم بتوليد المخطط أولاً قبل التحميل', 'error');
      return;
    }
    const safeName = (config.name.trim() || 'project-blueprint').replace(
      /\s+/g,
      '-'
    );
    triggerDownload(
      combinedMarkdown,
      `${safeName}-architecture.md`,
      'text/markdown;charset=utf-8'
    );
    onNotify('تم تحميل ملف التوثيق الهندسي .MD', 'success');
  };

  const handleDownloadJson = () => {
    if (!combinedMarkdown.trim()) {
      onNotify('قم بتوليد المخطط أولاً قبل التصدير', 'error');
      return;
    }
    const safeName = (config.name.trim() || 'project-blueprint').replace(
      /\s+/g,
      '-'
    );
    triggerDownload(
      structuredJson,
      `${safeName}-spec.json`,
      'application/json;charset=utf-8'
    );
    onNotify('تم تحميل ملف المواصفات الموحد .JSON', 'success');
  };

  const hasContent = combinedMarkdown.trim().length > 0;
  const hasAnyExportable =
    hasContent ||
    prompts.length > 0 ||
    GENERATION_STAGES.some((s) => sections[s.id].trim().length > 0) ||
    customDocsList.length > 0;

  const handleDownloadZip = async () => {
    if (!hasAnyExportable || isExportingZip) {
      onNotify('قم بتوليد وثيقة أو مخطط أولاً قبل تصدير الحزمة', 'error');
      return;
    }

    setIsExportingZip(true);
    try {
      const result = await exportProjectToZip({
        config,
        selectedFeatures,
        sections,
        prompts,
        isDark,
      });

      const url = URL.createObjectURL(result.blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = result.filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      onNotify(
        `تم تصدير الحزمة (${result.fileCount} ملفاً و${result.diagramCount} مخططاً) بنجاح`,
        'success'
      );
    } catch (error) {
      const msg =
        error instanceof Error ? error.message : 'تعذر إنشاء ملف ZIP';
      onNotify(msg, 'error');
    } finally {
      setIsExportingZip(false);
    }
  };

  const tabs: {
    id: OutputTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'preview', label: 'المعاينة الهندسية', icon: BookOpen },
    { id: 'prompts', label: 'أوامر البناء', icon: Terminal },
    { id: 'diagrams', label: 'مخططات Mermaid', icon: Network },
    { id: 'markdown', label: 'Markdown خام', icon: FileText },
    { id: 'json', label: 'JSON الموحد', icon: Code2 },
  ];

  const sectionPills: { key: SectionFilter; label: string }[] = [
    { key: 'all', label: 'الكل (المستند الشامل)' },
    { key: 'stage1', label: '1. المعمارية والمعايير' },
    { key: 'stage2', label: '2. القاعدة والـ CRUD' },
    { key: 'stage3', label: '3. الواجهات والصلاحيات' },
    { key: 'stage4', label: '4. الخدمات و .env' },
    { key: 'stage5', label: '5. الأمان والتسليم' },
    ...customDocsList.map((doc) => ({
      key: `doc:${doc.id}` as SectionFilter,
      label: doc.title,
    })),
  ];

  return (
    <div className="space-y-4">
      {/* Generation Progress Card with Cancel Control */}
      {isGenerating && (
        <div className="rounded-xl border border-indigo-500 bg-white dark:bg-slate-900 p-4 shadow-sm">
          <div className="flex items-center justify-between gap-3 mb-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <Loader2 className="w-4 h-4 text-indigo-600 dark:text-indigo-400 animate-spin shrink-0" />
              <span className="font-bold text-sm text-indigo-600 dark:text-indigo-400 truncate">
                {progressStatus.title}
              </span>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <span className="font-mono tabular-nums text-xs font-bold text-indigo-600 dark:text-indigo-400">
                {progressStatus.percent}%
              </span>
              <button
                type="button"
                onClick={onCancelGeneration}
                className="px-2.5 py-1 rounded-md text-xs font-semibold bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/50 dark:hover:bg-rose-900/50 text-rose-600 dark:text-rose-300 border border-rose-200 dark:border-rose-800 transition-colors flex items-center gap-1 cursor-pointer"
              >
                <Square className="w-3 h-3 fill-current" />
                <span>إيقاف</span>
              </button>
            </div>
          </div>
          <div className="w-full h-1.5 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-indigo-600 transition-all duration-300"
              style={{ width: `${progressStatus.percent}%` }}
            />
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">
            {progressStatus.subtitle}
          </p>
        </div>
      )}

      {/* Main Output Studio Surface */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden flex flex-col min-h-[760px]">
        {/* Tabs & Export Toolbar */}
        <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-x-auto max-w-full">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onTabChange(tab.id)}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={!hasContent && !(activeTab === 'prompts' && prompts.length > 0)}
              onClick={handleCopyCurrent}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 border border-indigo-200 dark:border-indigo-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>نسخ</span>
            </button>

            <button
              type="button"
              disabled={!hasContent}
              onClick={handleDownloadMarkdown}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 border border-emerald-200 dark:border-emerald-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <FileDown className="w-3.5 h-3.5" />
              <span>.MD</span>
            </button>

            <button
              type="button"
              disabled={!hasContent}
              onClick={handleDownloadJson}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/50 border border-amber-200 dark:border-amber-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <FileCode className="w-3.5 h-3.5" />
              <span>.JSON</span>
            </button>

            <button
              type="button"
              disabled={!hasAnyExportable || isExportingZip}
              onClick={handleDownloadZip}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              title="تصدير جميع المراحل والوثائق والمخططات والأوامر في ملف ZIP"
            >
              {isExportingZip ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Archive className="w-3.5 h-3.5" />
              )}
              <span>{isExportingZip ? 'جاري الضغط...' : 'تصدير .ZIP'}</span>
            </button>
          </div>
        </div>

        {/* Section Filter Bar */}
        <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-950/30 flex items-center gap-2 overflow-x-auto text-xs">
          <span className="text-slate-500 dark:text-slate-400 font-semibold whitespace-nowrap shrink-0">
            عرض القسم:
          </span>
          {sectionPills.map((sec) => {
            const isSelected = sectionFilter === sec.key;
            return (
              <button
                key={sec.key}
                type="button"
                onClick={() => onSectionFilterChange(sec.key)}
                className={`px-2.5 py-1 rounded-md font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isSelected
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-200/70 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-300 dark:hover:bg-slate-700'
                }`}
              >
                {sec.label}
              </button>
            );
          })}
        </div>

        {/* Content Viewport */}
        <div className="p-6 flex-1 overflow-y-auto max-h-[860px]">
          {!hasContent && activeTab !== 'prompts' ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-16 px-4">
              <div className="w-16 h-16 rounded-2xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 flex items-center justify-center mb-5">
                <Layers className="w-7 h-7 text-indigo-600 dark:text-indigo-400" />
              </div>
              <h3 className="text-lg font-extrabold text-slate-900 dark:text-white mb-2">
                جاهز لهندسة مشروعك القادم
              </h3>
              <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md leading-relaxed mb-8">
                أدخل اسم المشروع ووصفه في القائمة اليمنى، وراجع البنود الهندسية المحددة،
                ثم اضغط على توليد المخطط الشامل أو اختر وثيقة متخصصة لإنتاجها فوراً.
              </p>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 w-full max-w-xl text-xs">
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                  <Database className="w-4 h-4 text-emerald-500 mx-auto mb-1.5" />
                  <span className="font-bold text-slate-700 dark:text-slate-200">
                    جداول SQL و ERD
                  </span>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                  <ShieldCheck className="w-4 h-4 text-indigo-500 mx-auto mb-1.5" />
                  <span className="font-bold text-slate-700 dark:text-slate-200">
                    صلاحيات RBAC
                  </span>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                  <Table2 className="w-4 h-4 text-cyan-500 mx-auto mb-1.5" />
                  <span className="font-bold text-slate-700 dark:text-slate-200">
                    تقنيات CRUD
                  </span>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                  <Terminal className="w-4 h-4 text-amber-500 mx-auto mb-1.5" />
                  <span className="font-bold text-slate-700 dark:text-slate-200">
                    أوامر بناء جاهزة
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <>
              {activeTab === 'preview' && (
                <div
                  ref={previewRef}
                  className="markdown-body text-slate-800 dark:text-slate-200"
                  dangerouslySetInnerHTML={{ __html: sanitizedHtml }}
                />
              )}

              {activeTab === 'prompts' && (
                <div className="space-y-4">
                  {prompts.length === 0 ? (
                    <div className="p-10 text-center rounded-xl border border-dashed border-slate-300 dark:border-slate-700">
                      <Terminal className="w-8 h-8 text-amber-500 mx-auto mb-3" />
                      <h4 className="font-bold text-sm text-slate-900 dark:text-white mb-1">
                        لم يتم استخراج أوامر البناء التسلسلية بعد
                      </h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mb-4 max-w-md mx-auto">
                        اضغط على &quot;توليد أوامر البناء التسلسلية&quot; أو المرحلة الخامسة
                        لإنشاء حزمة الأوامر الجاهزة للنسخ واللصق.
                      </p>
                      <button
                        type="button"
                        disabled={isGenerating}
                        onClick={onGeneratePrompts}
                        className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors cursor-pointer"
                      >
                        توليد الأوامر الآن
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="p-3.5 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/70 text-xs text-amber-900 dark:text-amber-200">
                        انسخ هذه الأوامر والصقها بالترتيب لبناء المشروع وحدة تلو الأخرى
                        بدقة متناهية.
                      </div>
                      {prompts.map((item, idx) => (
                        <div
                          key={item.step}
                          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 overflow-hidden"
                        >
                          <div className="px-4 py-2.5 bg-slate-100 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
                            <span className="font-bold text-xs text-indigo-600 dark:text-indigo-400 font-mono tabular-nums">
                              {idx + 1}. {item.title}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                onCopy(
                                  item.prompt,
                                  `تم نسخ الأمر رقم ${idx + 1}`
                                )
                              }
                              className="px-3 py-1 rounded-md text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white transition-colors flex items-center gap-1.5 cursor-pointer"
                            >
                              <Copy className="w-3 h-3" />
                              <span>نسخ الأمر</span>
                            </button>
                          </div>
                          <pre className="p-4 text-xs font-mono text-slate-700 dark:text-slate-200 whitespace-pre-wrap leading-relaxed max-h-64 overflow-y-auto">
                            {item.prompt}
                          </pre>
                        </div>
                      ))}
                    </>
                  )}
                </div>
              )}

              {activeTab === 'diagrams' && (
                <MermaidView
                  diagrams={diagrams}
                  isDark={isDark}
                  onCopy={onCopy}
                />
              )}

              {activeTab === 'markdown' && (
                <textarea
                  readOnly
                  dir="ltr"
                  value={combinedMarkdown}
                  className="w-full h-[680px] p-4 rounded-xl bg-slate-950 text-slate-200 font-mono text-xs leading-relaxed border border-slate-800 outline-none text-left"
                />
              )}

              {activeTab === 'json' && (
                <pre
                  dir="ltr"
                  className="w-full h-[680px] p-4 rounded-xl bg-slate-950 text-emerald-400 font-mono text-xs leading-relaxed border border-slate-800 overflow-auto text-left"
                >
                  {structuredJson}
                </pre>
              )}
            </>
          )}
        </div>
      </section>
    </div>
  );
};
