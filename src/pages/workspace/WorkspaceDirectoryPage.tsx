import React, { useState } from 'react';
import { Copy, Plus, Search, Trash2 } from 'lucide-react';
import { usePlatform } from '../../context/PlatformContext';
import { createStableId } from '../../lib/campusPackage';
import type { ApprovalStatus } from '../../types/platform';

interface WorkspaceDirectoryPageProps {
  mode: 'departments' | 'facilities' | 'services';
}

export const WorkspaceDirectoryPage: React.FC<WorkspaceDirectoryPageProps> = ({ mode }) => {
  const { activeWorkspace, activePersona, updateWorkspace, customizeDemoWorkspace, pushToast } = usePlatform();
  const [query, setQuery] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);

  // Shared form fields
  const [name, setName] = useState('');
  const [secondary, setSecondary] = useState('');
  const [locationOrBuilding, setLocationOrBuilding] = useState('');
  const [hoursOrSteps, setHoursOrSteps] = useState('');
  const [summaryOrNotes, setSummaryOrNotes] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [feeAmount, setFeeAmount] = useState('');
  const [feePeriod, setFeePeriod] = useState('one-time');

  if (!activeWorkspace) return null;
  const pkg = activeWorkspace.packageData;
  const canEdit = !activeWorkspace.isReadOnlyTemplate && activePersona === 'admin';

  const titles = {
    departments: {
      heading: 'Departments & Contacts',
      sub: 'Academic, clinical, administrative, or operational desks with hours and locations.',
      addLabel: 'Add Department',
    },
    facilities: {
      heading: 'Facilities & Locations',
      sub: 'Buildings, libraries, labs, parking, housing, and visitor spaces across the campus.',
      addLabel: 'Add Facility',
    },
    services: {
      heading: 'Services & Procedures',
      sub: 'Step-by-step campus procedures and any stored service fees.',
      addLabel: 'Add Service',
    },
  }[mode];

  const resetForm = () => {
    setName('');
    setSecondary('');
    setLocationOrBuilding('');
    setHoursOrSteps('');
    setSummaryOrNotes('');
    setContactEmail('');
    setContactPhone('');
    setFeeAmount('');
    setFeePeriod('one-time');
    setShowAddForm(false);
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    await updateWorkspace(activeWorkspace.id, (prev) => {
      if (mode === 'departments') {
        prev.packageData.departments.unshift({
          id: createStableId('dept', name),
          name: name.trim(),
          code: secondary.trim() || undefined,
          summary: summaryOrNotes.trim() || 'Campus department record.',
          location: locationOrBuilding.trim() || 'Main Building',
          hours: hoursOrSteps.trim() || undefined,
          contactEmail: contactEmail.trim() || undefined,
          contactPhone: contactPhone.trim() || undefined,
          approvalStatus: 'approved',
        });
      } else if (mode === 'facilities') {
        prev.packageData.facilities.unshift({
          id: createStableId('fac', name),
          name: name.trim(),
          type: secondary.trim() || 'Facility',
          building: locationOrBuilding.trim() || 'Main Campus',
          hours: hoursOrSteps.trim() || 'Mon–Fri 09:00–17:00',
          accessNotes: summaryOrNotes.trim() || 'Standard campus access.',
          approvalStatus: 'approved',
        });
      } else {
        const numericFee = feeAmount.trim() !== '' && !Number.isNaN(Number(feeAmount)) ? Number(feeAmount) : undefined;
        prev.packageData.services.unshift({
          id: createStableId('srv', name),
          name: name.trim(),
          category: secondary.trim() || 'General Service',
          summary: summaryOrNotes.trim() || 'Campus service procedure.',
          steps: hoursOrSteps
            .split('\n')
            .map((s) => s.trim())
            .filter(Boolean),
          feeAmount: numericFee,
          feeCurrency: typeof numericFee === 'number' ? prev.packageData.manifest.currency : undefined,
          feePeriod: typeof numericFee === 'number' ? feePeriod.trim() || 'one-time' : undefined,
          approvalStatus: 'approved',
        });
      }
      return prev;
    });

    pushToast(`Added "${name.trim()}" to ${titles.heading}.`, 'success');
    resetForm();
  };

  const handleStatusChange = async (id: string, nextStatus: ApprovalStatus) => {
    await updateWorkspace(activeWorkspace.id, (prev) => {
      const list = prev.packageData[mode] as Array<{ id: string; approvalStatus: ApprovalStatus }>;
      const target = list.find((item) => item.id === id);
      if (target) target.approvalStatus = nextStatus;
      return prev;
    });
    pushToast(`Record marked ${nextStatus}. Assistant grounding updated immediately.`, 'info');
  };

  const handleDelete = async (id: string) => {
    await updateWorkspace(activeWorkspace.id, (prev) => {
      if (mode === 'departments') {
        prev.packageData.departments = prev.packageData.departments.filter((d) => d.id !== id);
      } else if (mode === 'facilities') {
        prev.packageData.facilities = prev.packageData.facilities.filter((f) => f.id !== id);
      } else {
        prev.packageData.services = prev.packageData.services.filter((s) => s.id !== id);
      }
      return prev;
    });
    pushToast('Record deleted from workspace.', 'info');
  };

  const q = query.trim().toLowerCase();

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display font-bold text-2xl text-slate-900 dark:text-white">{titles.heading}</h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">{titles.sub}</p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {activeWorkspace.isReadOnlyTemplate ? (
            <button
              type="button"
              onClick={() => customizeDemoWorkspace(activeWorkspace.id)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0F4C81] hover:bg-[#0D3F6B] dark:bg-teal-600 dark:hover:bg-teal-500 rounded-lg cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>Customize demo to edit</span>
            </button>
          ) : canEdit ? (
            <button
              type="button"
              onClick={() => setShowAddForm((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0F4C81] hover:bg-[#0D3F6B] dark:bg-teal-600 dark:hover:bg-teal-500 rounded-lg cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{titles.addLabel}</span>
            </button>
          ) : null}
        </div>
      </div>

      {/* Add Form */}
      {showAddForm && canEdit && (
        <form
          onSubmit={handleAdd}
          className="p-5 rounded-xl bg-white dark:bg-[#0E1B2F] border border-slate-200 dark:border-slate-800 space-y-4"
        >
          <h2 className="font-display font-bold text-base text-slate-900 dark:text-white">{titles.addLabel}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={mode === 'departments' ? 'Department name' : mode === 'facilities' ? 'Facility name' : 'Service name'}
              className="px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-[#0B1729] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
            />
            <input
              type="text"
              value={secondary}
              onChange={(e) => setSecondary(e.target.value)}
              placeholder={mode === 'departments' ? 'Short code (optional)' : mode === 'facilities' ? 'Type (e.g., Library, Lab)' : 'Category'}
              className="px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-[#0B1729] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
            />
            {mode !== 'services' && (
              <input
                type="text"
                value={locationOrBuilding}
                onChange={(e) => setLocationOrBuilding(e.target.value)}
                placeholder="Building / Room / Location"
                className="px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-[#0B1729] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
              />
            )}
            {mode !== 'services' ? (
              <input
                type="text"
                value={hoursOrSteps}
                onChange={(e) => setHoursOrSteps(e.target.value)}
                placeholder="Hours (e.g., Mon–Fri 09:00–17:00)"
                className="px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-[#0B1729] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
              />
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  min="0"
                  value={feeAmount}
                  onChange={(e) => setFeeAmount(e.target.value)}
                  placeholder={`Fee (${pkg.manifest.currency}, optional)`}
                  className="px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-[#0B1729] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                />
                <input
                  type="text"
                  value={feePeriod}
                  onChange={(e) => setFeePeriod(e.target.value)}
                  placeholder="Period (e.g., one-time)"
                  className="px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-[#0B1729] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>
            )}
            {mode === 'departments' && (
              <>
                <input
                  type="email"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  placeholder="Contact email (optional)"
                  className="px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-[#0B1729] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                />
                <input
                  type="text"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  placeholder="Contact phone (optional)"
                  className="px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-[#0B1729] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </>
            )}
          </div>
          <textarea
            rows={2}
            value={summaryOrNotes}
            onChange={(e) => setSummaryOrNotes(e.target.value)}
            placeholder={mode === 'facilities' ? 'Access notes and requirements' : 'Summary description'}
            className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-[#0B1729] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
          />
          {mode === 'services' && (
            <textarea
              rows={3}
              value={hoursOrSteps}
              onChange={(e) => setHoursOrSteps(e.target.value)}
              placeholder="Procedure steps (one step per line)"
              className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-[#0B1729] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
            />
          )}
          <div className="flex items-center gap-2.5">
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-[#0F4C81] hover:bg-[#0D3F6B] dark:bg-teal-600 dark:hover:bg-teal-500 rounded-lg cursor-pointer"
            >
              Save Record
            </button>
            <button
              type="button"
              onClick={resetForm}
              className="px-3 py-2 text-xs text-slate-600 dark:text-slate-300 hover:underline cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Search Bar */}
      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={`Search ${titles.heading.toLowerCase()}...`}
          className="w-full pl-10 pr-4 py-2 text-sm rounded-lg bg-white dark:bg-[#0E1B2F] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
        />
      </div>

      {/* Records List */}
      {mode === 'departments' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {pkg.departments
            .filter((d) => canEdit || d.approvalStatus === 'approved')
            .filter((d) => `${d.name} ${d.code || ''} ${d.summary} ${d.location}`.toLowerCase().includes(q))
            .map((d) => (
              <article
                key={d.id}
                className="p-5 rounded-xl bg-white dark:bg-[#0E1B2F] border border-slate-200 dark:border-slate-800 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="font-display font-bold text-base text-slate-900 dark:text-white">
                      {d.name} {d.code && <span className="font-mono text-xs text-slate-500">({d.code})</span>}
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{d.location}</p>
                  </div>
                  {canEdit && (
                    <div className="flex items-center gap-1.5 shrink-0">
                      <select
                        aria-label={`Approval status for ${d.name}`}
                        value={d.approvalStatus}
                        onChange={(e) => handleStatusChange(d.id, e.target.value as ApprovalStatus)}
                        className="px-2 py-1 text-[11px] rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200"
                      >
                        <option value="approved">Approved</option>
                        <option value="draft">Draft</option>
                        <option value="unpublished">Unpublished</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => handleDelete(d.id)}
                        className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                        aria-label={`Delete ${d.name}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{d.summary}</p>
                <div className="text-xs text-slate-500 dark:text-slate-400 space-y-0.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                  {d.hours && <p>Hours: {d.hours}</p>}
                  {d.contactEmail && <p>Email: {d.contactEmail}</p>}
                  {d.contactPhone && <p>Phone: {d.contactPhone}</p>}
                </div>
              </article>
            ))}
        </div>
      )}

      {mode === 'facilities' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {pkg.facilities
            .filter((f) => canEdit || f.approvalStatus === 'approved')
            .filter((f) => `${f.name} ${f.type} ${f.building} ${f.accessNotes}`.toLowerCase().includes(q))
            .map((f) => (
              <article
                key={f.id}
                className="p-5 rounded-xl bg-white dark:bg-[#0E1B2F] border border-slate-200 dark:border-slate-800 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-semibold text-teal-700 dark:text-teal-300">{f.type}</p>
                    <h2 className="font-display font-bold text-base text-slate-900 dark:text-white">{f.name}</h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{f.building}</p>
                  </div>
                  {canEdit && (
                    <div className="flex items-center gap-1.5 shrink-0">
                      <select
                        aria-label={`Approval status for ${f.name}`}
                        value={f.approvalStatus}
                        onChange={(e) => handleStatusChange(f.id, e.target.value as ApprovalStatus)}
                        className="px-2 py-1 text-[11px] rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200"
                      >
                        <option value="approved">Approved</option>
                        <option value="draft">Draft</option>
                        <option value="unpublished">Unpublished</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => handleDelete(f.id)}
                        className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                        aria-label={`Delete ${f.name}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
                <p className="text-xs font-medium text-slate-700 dark:text-slate-200">Hours: {f.hours}</p>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{f.accessNotes}</p>
              </article>
            ))}
        </div>
      )}

      {mode === 'services' && (
        <div className="space-y-4">
          {pkg.services
            .filter((s) => canEdit || s.approvalStatus === 'approved')
            .filter((s) => `${s.name} ${s.category} ${s.summary}`.toLowerCase().includes(q))
            .map((s) => (
              <article
                key={s.id}
                className="p-5 rounded-xl bg-white dark:bg-[#0E1B2F] border border-slate-200 dark:border-slate-800 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-semibold text-teal-700 dark:text-teal-300">{s.category}</p>
                    <h2 className="font-display font-bold text-base text-slate-900 dark:text-white">{s.name}</h2>
                  </div>
                  <div className="flex items-center gap-2">
                    {typeof s.feeAmount === 'number' && (
                      <span className="text-xs font-mono font-semibold text-slate-700 dark:text-teal-200 bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-md">
                        {s.feeCurrency || pkg.manifest.currency} {s.feeAmount.toLocaleString()} {s.feePeriod || ''}
                      </span>
                    )}
                    {canEdit && (
                      <>
                        <select
                          aria-label={`Approval status for ${s.name}`}
                          value={s.approvalStatus}
                          onChange={(e) => handleStatusChange(s.id, e.target.value as ApprovalStatus)}
                          className="px-2 py-1 text-[11px] rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200"
                        >
                          <option value="approved">Approved</option>
                          <option value="draft">Draft</option>
                          <option value="unpublished">Unpublished</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => handleDelete(s.id)}
                          className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                          aria-label={`Delete ${s.name}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-300">{s.summary}</p>
                {s.steps.length > 0 && (
                  <ol className="list-decimal pl-5 space-y-1 text-xs sm:text-sm text-slate-700 dark:text-slate-200">
                    {s.steps.map((st, idx) => (
                      <li key={idx}>{st}</li>
                    ))}
                  </ol>
                )}
                {s.feeNote && <p className="text-xs text-slate-500 dark:text-slate-400">{s.feeNote}</p>}
              </article>
            ))}
        </div>
      )}
    </div>
  );
};
