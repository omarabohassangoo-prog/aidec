import React, { useEffect, useId, useState } from 'react';
import mermaid from 'mermaid';
import { Copy, Download, Loader2, Network, Wrench } from 'lucide-react';
import { sanitizeMermaidCode } from '../utils/markdownParser';

interface MermaidChartCardProps {
  code: string;
  index: number;
  isDark: boolean;
  onCopy: (text: string, msg: string) => void;
}

const MermaidChartCard: React.FC<MermaidChartCardProps> = ({
  code,
  index,
  isDark,
  onCopy,
}) => {
  const uniqueId = useId().replace(/:/g, '_');
  const [activeCode, setActiveCode] = useState<string>(() =>
    sanitizeMermaidCode(code)
  );
  const [svgContent, setSvgContent] = useState<string>('');
  const [renderError, setRenderError] = useState<string | null>(null);
  const [isRepairing, setIsRepairing] = useState(false);

  useEffect(() => {
    setActiveCode(sanitizeMermaidCode(code));
  }, [code]);

  useEffect(() => {
    let isMounted = true;

    async function renderChart() {
      try {
        mermaid.initialize({
          startOnLoad: false,
          theme: isDark ? 'dark' : 'default',
          securityLevel: 'loose',
          fontFamily: 'Tajawal, sans-serif',
        });
        const chartId = `mermaid_svg_${uniqueId}_${index}_${Date.now()}`;
        const { svg } = await mermaid.render(chartId, activeCode);
        if (isMounted) {
          setSvgContent(svg);
          setRenderError(null);
        }
      } catch (err) {
        if (isMounted) {
          setSvgContent('');
          setRenderError(
            err instanceof Error ? err.message : 'تعذر تصيير المخطط الرسومي.'
          );
        }
      }
    }

    void renderChart();
    return () => {
      isMounted = false;
    };
  }, [activeCode, index, isDark, uniqueId]);

  const handleRepairWithAI = async () => {
    if (isRepairing) return;
    setIsRepairing(true);
    try {
      const response = await fetch('/api/blueprints/repair-mermaid', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: activeCode,
          errorMessage: renderError,
        }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        code?: string;
        error?: string;
      };
      if (!response.ok || !data.code) {
        throw new Error(data.error || 'تعذر إصلاح المخطط');
      }
      setActiveCode(sanitizeMermaidCode(data.code));
    } catch (err) {
      setRenderError(
        err instanceof Error ? err.message : 'فشل إصلاح المخطط بالذكاء الاصطناعي.'
      );
    } finally {
      setIsRepairing(false);
    }
  };

  const handleDownloadSvg = () => {
    if (!svgContent) return;
    const blob = new Blob([svgContent], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `diagram-${index + 1}.svg`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
      <div className="px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
        <span className="font-bold text-xs text-slate-700 dark:text-slate-200 flex items-center gap-2 font-mono tabular-nums">
          <Network className="w-3.5 h-3.5 text-indigo-500" />
          مخطط هندسي #{index + 1}
        </span>

        <div className="flex items-center gap-2">
          {svgContent && (
            <button
              type="button"
              onClick={handleDownloadSvg}
              className="px-2.5 py-1 rounded-md text-xs font-medium bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors flex items-center gap-1 cursor-pointer"
            >
              <Download className="w-3 h-3" />
              <span>SVG</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onCopy(activeCode, `تم نسخ كود Mermaid #${index + 1}`)}
            className="px-2.5 py-1 rounded-md text-xs font-medium bg-indigo-600 hover:bg-indigo-700 text-white transition-colors flex items-center gap-1 cursor-pointer"
          >
            <Copy className="w-3 h-3" />
            <span>نسخ الكود</span>
          </button>
        </div>
      </div>

      <div className="p-5 overflow-x-auto bg-slate-50/40 dark:bg-slate-950/60" dir="ltr">
        {renderError ? (
          <div className="space-y-3 text-right" dir="rtl">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-amber-600 dark:text-amber-400 font-semibold">
                تعذر تصيير المخطط تلقائياً بسبب صياغة غير قياسية. يمكنك إصلاحه
                تلقائياً أو نسخ الكود أدناه:
              </p>
              <button
                type="button"
                disabled={isRepairing}
                onClick={handleRepairWithAI}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                {isRepairing ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Wrench className="w-3.5 h-3.5" />
                )}
                <span>
                  {isRepairing
                    ? 'جاري التصحيح...'
                    : 'إصلاح المخطط بالذكاء الاصطناعي'}
                </span>
              </button>
            </div>
            <pre
              dir="ltr"
              className="p-3 rounded-lg bg-slate-950 text-slate-200 text-xs font-mono overflow-x-auto text-left"
            >
              {activeCode}
            </pre>
          </div>
        ) : svgContent ? (
          <div
            className="flex justify-center min-w-fit"
            dangerouslySetInnerHTML={{ __html: svgContent }}
          />
        ) : (
          <div className="py-8 text-center text-xs text-slate-400">
            جاري رسم المخطط...
          </div>
        )}
      </div>
    </div>
  );
};

interface MermaidViewProps {
  diagrams: string[];
  isDark: boolean;
  onCopy: (text: string, msg: string) => void;
}

export const MermaidView: React.FC<MermaidViewProps> = ({
  diagrams,
  isDark,
  onCopy,
}) => {
  if (diagrams.length === 0) {
    return (
      <div className="p-10 text-center rounded-xl border border-dashed border-slate-300 dark:border-slate-700">
        <Network className="w-8 h-8 text-slate-400 mx-auto mb-3" />
        <h4 className="font-bold text-sm text-slate-800 dark:text-slate-100 mb-1">
          لا توجد مخططات Mermaid في القسم المعروض حالياً
        </h4>
        <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
          قم بتوليد المرحلة 1 (المعمارية)، أو المرحلة 2 (قاعدة البيانات ERD)، أو
          المرحلة 3 (تسلسل المصادقة)، أو وثيقة المخططات المتخصصة لعرضها هنا.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {diagrams.map((code, idx) => (
        <MermaidChartCard
          key={`${idx}-${code.slice(0, 32)}`}
          code={code}
          index={idx}
          isDark={isDark}
          onCopy={onCopy}
        />
      ))}
    </div>
  );
};
