import React, { useState } from 'react';
import { Building2, Copy, Search } from 'lucide-react';
import { usePlatform } from '../../context/PlatformContext';
import { computeWorkspaceMetrics } from '../../lib/campusPackage';
import { getCategoryMeta } from '../../types/platform';

export const DemoGalleryPage: React.FC = () => {
  const { sharedDemos, navigateWorkspace, customizeDemoWorkspace } = usePlatform();
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  const filtered = sharedDemos.filter((demo) => {
    const pkg = demo.packageData;
    const matchesCat = categoryFilter === 'all' || pkg.manifest.category === categoryFilter;
    const hay = `${pkg.manifest.name} ${pkg.manifest.description} ${pkg.manifest.category} ${pkg.manifest.location}`.toLowerCase();
    return matchesCat && hay.includes(query.trim().toLowerCase());
  });

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="font-display font-bold text-2xl sm:text-3xl text-slate-900 dark:text-white">
          Explore Demo Campuses
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300 max-w-2xl">
          Shared fictional sample campuses are read-only so everyone sees a clean starter workspace. Click{' '}
          <strong className="font-semibold text-slate-900 dark:text-white">Customize this demo</strong> to create an editable local copy in your browser.
        </p>
      </div>

      {/* Filter Row */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter sample campuses by name, sector, or topic..."
            className="w-full pl-10 pr-4 py-2 text-sm rounded-lg bg-white dark:bg-[#0E1B2F] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
          />
        </div>
        <select
          aria-label="Filter by campus category"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="px-3.5 py-2 text-sm rounded-lg bg-white dark:bg-[#0E1B2F] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
        >
          <option value="all">All sample categories</option>
          <option value="university">University or College</option>
          <option value="hospital">Hospital or Medical Campus</option>
          <option value="military_admin">Military Administrative Campus</option>
          <option value="corporate_it">Corporate or IT Park</option>
        </select>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {filtered.map((demo) => {
          const pkg = demo.packageData;
          const cat = getCategoryMeta(pkg.manifest.category);
          const metrics = computeWorkspaceMetrics(pkg);
          return (
            <article
              key={demo.id}
              className="p-6 rounded-xl bg-white dark:bg-[#0E1B2F] border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-5"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-semibold text-teal-700 dark:text-teal-300">{cat.label}</span>
                  <span>Sample campus</span>
                </div>
                <div>
                  <h2 className="font-display font-bold text-xl text-slate-900 dark:text-white">
                    {pkg.manifest.name}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{pkg.manifest.location}</p>
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {pkg.manifest.description}
                </p>

                <div className="grid grid-cols-3 gap-2 pt-2 text-center">
                  <div className="p-2 rounded-lg bg-slate-50 dark:bg-[#0A1525] border border-slate-100 dark:border-slate-800">
                    <p className="font-display font-bold text-base text-slate-900 dark:text-white tabular-nums">
                      {metrics.departments}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Departments</p>
                  </div>
                  <div className="p-2 rounded-lg bg-slate-50 dark:bg-[#0A1525] border border-slate-100 dark:border-slate-800">
                    <p className="font-display font-bold text-base text-slate-900 dark:text-white tabular-nums">
                      {metrics.facilities}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Facilities</p>
                  </div>
                  <div className="p-2 rounded-lg bg-slate-50 dark:bg-[#0A1525] border border-slate-100 dark:border-slate-800">
                    <p className="font-display font-bold text-base text-slate-900 dark:text-white tabular-nums">
                      {metrics.services}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Services</p>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => navigateWorkspace(demo.id, 'overview')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0F4C81] hover:bg-[#0D3F6B] dark:bg-teal-600 dark:hover:bg-teal-500 rounded-lg transition-colors cursor-pointer"
                >
                  <Building2 className="w-3.5 h-3.5" />
                  <span>Open Preview</span>
                </button>
                <button
                  type="button"
                  onClick={() => customizeDemoWorkspace(demo.id)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Customize this demo</span>
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};
