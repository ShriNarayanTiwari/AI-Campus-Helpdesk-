import React, { useState } from 'react';
import { Calculator, Info } from 'lucide-react';
import { usePlatform } from '../../context/PlatformContext';

export const WorkspaceFeeEstimatorPage: React.FC = () => {
  const { activeWorkspace } = usePlatform();
  const extras = activeWorkspace?.packageData.educationExtras;

  const [selectedProgId, setSelectedProgId] = useState<string>(extras?.programmes[0]?.id || '');
  const [selectedHousingId, setSelectedHousingId] = useState<string>('');
  const [includeMeals, setIncludeMeals] = useState<boolean>(false);

  if (!activeWorkspace) return null;
  const pkg = activeWorkspace.packageData;

  if (!extras || extras.programmes.length === 0) {
    return (
      <div className="p-8 rounded-xl bg-white dark:bg-[#0E1B2F] border border-slate-200 dark:border-slate-800 space-y-2 text-center">
        <Calculator className="w-8 h-8 text-slate-400 mx-auto" />
        <h1 className="font-display font-bold text-xl text-slate-900 dark:text-white">No Fee Schedule Stored</h1>
        <p className="text-sm text-slate-600 dark:text-slate-300 max-w-md mx-auto">
          This education workspace does not currently have programme tuition data stored in its package.
        </p>
      </div>
    );
  }

  const prog = extras.programmes.find((p) => p.id === selectedProgId) || extras.programmes[0];
  const housing = extras.housingTiers.find((h) => h.id === selectedHousingId) || null;
  const mealFee = includeMeals && typeof extras.mealPlanAnnual === 'number' ? extras.mealPlanAnnual : 0;
  const annualTotal = (prog?.tuitionPerYear || 0) + (housing?.annualFee || 0) + mealFee;
  const currency = prog?.currency || pkg.manifest.currency;

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <p className="text-xs font-semibold text-teal-700 dark:text-teal-300">Education Workspace Module</p>
        <h1 className="font-display font-bold text-2xl text-slate-900 dark:text-white">Fee Estimator</h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Calculates estimates strictly from the stored fee schedule in {pkg.manifest.name}.
        </p>
      </div>

      <div className="p-4 rounded-xl bg-slate-100 dark:bg-[#0D1C31] border border-slate-200 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300 flex items-start gap-2.5">
        <Info className="w-4 h-4 text-[#0F4C81] dark:text-teal-400 shrink-0 mt-0.5" />
        <span>
          {pkg.manifest.isFictional ? <strong>Fictional Sample Fee Data: </strong> : null}
          {extras.coverageNote}
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 p-6 rounded-xl bg-white dark:bg-[#0E1B2F] border border-slate-200 dark:border-slate-800 space-y-5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Programme / Branch
            </label>
            <select
              value={prog.id}
              onChange={(e) => setSelectedProgId(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-slate-50 dark:bg-[#0B1729] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
            >
              {extras.programmes.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.programme} {p.branchOrTrack ? `— ${p.branchOrTrack}` : ''} ({p.currency}{' '}
                  {p.tuitionPerYear.toLocaleString()} {p.periodLabel})
                </option>
              ))}
            </select>
            {prog.notes && <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5">{prog.notes}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Campus Housing Tier (Optional)
            </label>
            <select
              value={selectedHousingId}
              onChange={(e) => setSelectedHousingId(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-slate-50 dark:bg-[#0B1729] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
            >
              <option value="">Day scholar / No campus housing</option>
              {extras.housingTiers.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.label} ({h.currency} {h.annualFee.toLocaleString()} {h.periodLabel})
                </option>
              ))}
            </select>
            {housing?.availabilityNote && (
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5">{housing.availabilityNote}</p>
            )}
          </div>

          {typeof extras.mealPlanAnnual === 'number' && (
            <label className="flex items-center gap-2.5 text-sm text-slate-700 dark:text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={includeMeals}
                onChange={(e) => setIncludeMeals(e.target.checked)}
                className="accent-[#0F4C81]"
              />
              <span>
                Include optional annual meal plan ({extras.mealPlanCurrency || currency}{' '}
                {extras.mealPlanAnnual.toLocaleString()} per year)
              </span>
            </label>
          )}
        </div>

        {/* Summary Card */}
        <aside className="lg:col-span-5 p-6 rounded-xl bg-white dark:bg-[#0E1B2F] border border-slate-200 dark:border-slate-800 space-y-4">
          <h2 className="font-display font-bold text-base text-slate-900 dark:text-white">Annual Breakdown</h2>
          <dl className="space-y-2.5 text-sm">
            <div className="flex items-center justify-between gap-2">
              <dt className="text-slate-600 dark:text-slate-300">
                Tuition ({prog.programme} {prog.branchOrTrack || ''})
              </dt>
              <dd className="font-mono font-semibold text-slate-900 dark:text-white tabular-nums">
                {currency} {prog.tuitionPerYear.toLocaleString()}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-slate-600 dark:text-slate-300">
                Housing ({housing ? housing.label : 'None selected'})
              </dt>
              <dd className="font-mono font-semibold text-slate-900 dark:text-white tabular-nums">
                {currency} {(housing?.annualFee || 0).toLocaleString()}
              </dd>
            </div>
            {typeof extras.mealPlanAnnual === 'number' && (
              <div className="flex items-center justify-between gap-2">
                <dt className="text-slate-600 dark:text-slate-300">Meal Plan</dt>
                <dd className="font-mono font-semibold text-slate-900 dark:text-white tabular-nums">
                  {currency} {mealFee.toLocaleString()}
                </dd>
              </div>
            )}
            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
              <dt className="font-display font-bold text-slate-900 dark:text-white">Estimated Annual Total</dt>
              <dd className="font-mono font-bold text-lg text-[#0F4C81] dark:text-teal-300 tabular-nums">
                {currency} {annualTotal.toLocaleString()} / year
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
              <dt>Per-semester equivalent (2 semesters)</dt>
              <dd className="font-mono tabular-nums">
                {currency} {Math.round(annualTotal / 2).toLocaleString()} / semester
              </dd>
            </div>
          </dl>
        </aside>
      </div>
    </div>
  );
};
