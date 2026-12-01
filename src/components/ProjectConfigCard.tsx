import React from 'react';
import {
  ARCHITECTURE_OPTIONS,
  DATABASE_OPTIONS,
  HOSTING_OPTIONS,
  LANGUAGE_OPTIONS,
  SCALE_OPTIONS,
} from '../data/blueprintData';
import { ProjectConfig } from '../types/blueprint';

interface ProjectConfigCardProps {
  config: ProjectConfig;
  onChange: (updated: ProjectConfig) => void;
  nameInputRef?: React.RefObject<HTMLInputElement | null>;
  descInputRef?: React.RefObject<HTMLTextAreaElement | null>;
}

export const ProjectConfigCard: React.FC<ProjectConfigCardProps> = ({
  config,
  onChange,
  nameInputRef,
  descInputRef,
}) => {
  const handleField = (field: keyof ProjectConfig, value: string) => {
    onChange({ ...config, [field]: value });
  };

  return (
    <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
        <h2 className="font-bold text-base text-slate-900 dark:text-white">
          01. هوية المشروع والبنية التقنية
        </h2>
        <span className="text-xs text-slate-500 dark:text-slate-400 font-mono">
          Core Stack
        </span>
      </div>

      <div className="p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="sm:col-span-2">
            <label
              htmlFor="project-name"
              className="block text-xs font-semibold mb-1.5 text-slate-700 dark:text-slate-300"
            >
              اسم المشروع <span className="text-rose-500">*</span>
            </label>
            <input
              ref={nameInputRef}
              id="project-name"
              type="text"
              value={config.name}
              onChange={(e) => handleField('name', e.target.value)}
              placeholder="مثال: منصة سوقك السحابية للتجارة الإلكترونية"
              className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 outline-none text-sm text-slate-900 dark:text-slate-100 transition-colors"
            />
          </div>

          <div>
            <label
              htmlFor="project-scale"
              className="block text-xs font-semibold mb-1.5 text-slate-700 dark:text-slate-300"
            >
              حجم المشروع
            </label>
            <select
              id="project-scale"
              value={config.scale}
              onChange={(e) => handleField('scale', e.target.value)}
              className="w-full px-3 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 focus:border-indigo-500 outline-none text-sm text-slate-900 dark:text-slate-100"
            >
              {SCALE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label
            htmlFor="project-desc"
            className="block text-xs font-semibold mb-1.5 text-slate-700 dark:text-slate-300"
          >
            وصف المشروع والأهداف والمواصفات الخاصة{' '}
            <span className="text-rose-500">*</span>
          </label>
          <textarea
            ref={descInputRef}
            id="project-desc"
            rows={3}
            value={config.desc}
            onChange={(e) => handleField('desc', e.target.value)}
            placeholder="اشرح فكرة المشروع، الفئات المستهدفة، العمليات الرئيسية، وأي تفاصيل تجارية أو تقنية خاصة..."
            className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 outline-none text-sm text-slate-900 dark:text-slate-100 transition-colors resize-y"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <div>
            <label
              htmlFor="prog-lang"
              className="block text-xs font-semibold mb-1.5 text-slate-700 dark:text-slate-300"
            >
              لغة ونوع البرمجة
            </label>
            <select
              id="prog-lang"
              value={config.lang}
              onChange={(e) => handleField('lang', e.target.value)}
              className="w-full px-3 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 focus:border-indigo-500 outline-none text-sm text-slate-900 dark:text-slate-100"
            >
              {LANGUAGE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="arch-type"
              className="block text-xs font-semibold mb-1.5 text-slate-700 dark:text-slate-300"
            >
              المعمارية البرمجية
            </label>
            <select
              id="arch-type"
              value={config.arch}
              onChange={(e) => handleField('arch', e.target.value)}
              className="w-full px-3 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 focus:border-indigo-500 outline-none text-sm text-slate-900 dark:text-slate-100"
            >
              {ARCHITECTURE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="db-type"
              className="block text-xs font-semibold mb-1.5 text-slate-700 dark:text-slate-300"
            >
              قاعدة البيانات
            </label>
            <select
              id="db-type"
              value={config.db}
              onChange={(e) => handleField('db', e.target.value)}
              className="w-full px-3 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 focus:border-indigo-500 outline-none text-sm text-slate-900 dark:text-slate-100"
            >
              {DATABASE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="hosting-type"
              className="block text-xs font-semibold mb-1.5 text-slate-700 dark:text-slate-300"
            >
              الاستضافة والبنية التحتية
            </label>
            <select
              id="hosting-type"
              value={config.hosting}
              onChange={(e) => handleField('hosting', e.target.value)}
              className="w-full px-3 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 focus:border-indigo-500 outline-none text-sm text-slate-900 dark:text-slate-100"
            >
              {HOSTING_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <div>
            <label
              htmlFor="global-standards"
              className="block text-xs font-semibold mb-1.5 text-slate-700 dark:text-slate-300"
            >
              المعايير العالمية الملتزم بها
            </label>
            <input
              id="global-standards"
              type="text"
              value={config.standards}
              onChange={(e) => handleField('standards', e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 focus:border-indigo-500 outline-none text-xs text-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label
              htmlFor="legal-compliance"
              className="block text-xs font-semibold mb-1.5 text-slate-700 dark:text-slate-300"
            >
              القوانين والتشريعات الملزمة
            </label>
            <input
              id="legal-compliance"
              type="text"
              value={config.laws}
              onChange={(e) => handleField('laws', e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 focus:border-indigo-500 outline-none text-xs text-slate-900 dark:text-slate-100"
            />
          </div>
        </div>
      </div>
    </section>
  );
};
