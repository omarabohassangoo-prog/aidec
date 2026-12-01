import React, { useState, useMemo } from 'react';
import {
  ChevronDown,
  Database,
  Monitor,
  Plug,
  Rocket,
  Search,
  Sliders,
} from 'lucide-react';
import { FEATURE_GROUPS } from '../data/blueprintData';
import { FeatureGroup } from '../types/blueprint';

interface FeatureMatrixCardProps {
  selectedFeatures: Set<string>;
  onToggleFeature: (featureId: string) => void;
  onToggleGroup: (groupId: string) => void;
  onToggleAll: (selectAll: boolean) => void;
}

function getGroupIcon(iconKey: FeatureGroup['iconKey']) {
  switch (iconKey) {
    case 'desktop':
      return Monitor;
    case 'plug':
      return Plug;
    case 'sliders':
      return Sliders;
    case 'database':
      return Database;
    case 'rocket':
      return Rocket;
  }
}

export const FeatureMatrixCard: React.FC<FeatureMatrixCardProps> = ({
  selectedFeatures,
  onToggleFeature,
  onToggleGroup,
  onToggleAll,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [openGroups, setOpenGroups] = useState<Set<string>>(
    () => new Set([FEATURE_GROUPS[0].id])
  );

  const toggleAccordion = (groupId: string) => {
    setOpenGroups((prev) => {
      const next = new Set(prev);
      if (next.has(groupId)) next.delete(groupId);
      else next.add(groupId);
      return next;
    });
  };

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredGroups = useMemo(() => {
    if (!normalizedQuery) return FEATURE_GROUPS;
    return FEATURE_GROUPS.map((group) => ({
      ...group,
      items: group.items.filter(
        (item) =>
          item.name.toLowerCase().includes(normalizedQuery) ||
          item.desc.toLowerCase().includes(normalizedQuery) ||
          item.code.includes(normalizedQuery)
      ),
    })).filter((g) => g.items.length > 0);
  }, [normalizedQuery]);

  return (
    <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-bold text-base text-slate-900 dark:text-white">
            02. مصفوفة المتطلبات الهندسية
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            حدد الوحدات والخصائص المطلوب توليد مخططاتها
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onToggleAll(true)}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600/10 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-600/20 transition-colors cursor-pointer whitespace-nowrap"
          >
            تحديد الكل
          </button>
          <button
            type="button"
            onClick={() => onToggleAll(false)}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer whitespace-nowrap"
          >
            إلغاء الكل
          </button>
        </div>
      </div>

      <div className="px-5 pt-4">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ابحث داخل البنود (مثال: واتساب، CRUD، صلاحيات، PayPal، أيقونات...)"
            className="w-full pr-10 pl-3.5 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:border-indigo-500 outline-none"
          />
        </div>
      </div>

      <div className="p-5 space-y-2.5 max-h-[580px] overflow-y-auto">
        {filteredGroups.length === 0 ? (
          <div className="py-10 text-center text-xs text-slate-500 dark:text-slate-400">
            لا توجد بنود مطابقة لبحثك.
          </div>
        ) : (
          filteredGroups.map((group) => {
            const Icon = getGroupIcon(group.iconKey);
            const isOpen = normalizedQuery ? true : openGroups.has(group.id);
            const selectedInGroup = group.items.filter((item) =>
              selectedFeatures.has(item.id)
            ).length;

            return (
              <div
                key={group.id}
                className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/50 overflow-hidden"
              >
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => toggleAccordion(group.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      toggleAccordion(group.id);
                    }
                  }}
                  className="px-3.5 py-3 flex items-center justify-between gap-2 cursor-pointer select-none hover:bg-slate-100/80 dark:hover:bg-slate-900/80 transition-colors"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Icon className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                    <span className="font-bold text-xs sm:text-sm text-slate-800 dark:text-slate-100 truncate">
                      {group.title}
                    </span>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                      {selectedInGroup}/{group.items.length}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleGroup(group.id);
                      }}
                      className="text-[11px] font-medium text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                    >
                      عكس
                    </button>
                    <ChevronDown
                      className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </div>
                </div>

                {isOpen && (
                  <div className="border-t border-slate-200 dark:border-slate-800 divide-y divide-slate-200/70 dark:divide-slate-800/70 bg-white dark:bg-slate-900/60">
                    {group.items.map((item) => {
                      const isChecked = selectedFeatures.has(item.id);
                      return (
                        <label
                          key={item.id}
                          className={`flex items-start gap-3 px-3.5 py-2.5 cursor-pointer transition-colors ${
                            isChecked
                              ? 'bg-indigo-50/40 dark:bg-indigo-950/20'
                              : 'opacity-70 hover:opacity-100'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => onToggleFeature(item.id)}
                            className="mt-1 w-4 h-4 rounded accent-indigo-600 cursor-pointer shrink-0"
                          />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-baseline gap-2">
                              <span className="font-mono tabular-nums text-[11px] text-slate-400 dark:text-slate-500 font-semibold">
                                {item.code}.
                              </span>
                              <span className="font-semibold text-xs sm:text-[13px] text-slate-800 dark:text-slate-100">
                                {item.name}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                              {item.desc}
                            </p>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </section>
  );
};
