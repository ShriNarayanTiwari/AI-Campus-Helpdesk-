import React, { useState } from 'react';
import { Clock, Info, Plus, Ticket } from 'lucide-react';
import { usePlatform } from '../../context/PlatformContext';
import type { SupportRequest } from '../../types/platform';

const STATUS_OPTIONS: SupportRequest['status'][] = ['Submitted', 'In Review', 'Resolved', 'Closed'];

export const WorkspaceSupportPage: React.FC = () => {
  const {
    activeProfile,
    activeWorkspace,
    getSupportRequests,
    createSupportRequest,
    updateSupportRequestStatus,
  } = usePlatform();

  const [requesterName, setRequesterName] = useState(activeProfile?.displayName || '');
  const [category, setCategory] = useState('General Inquiry');
  const [priority, setPriority] = useState<'Low' | 'Medium' | 'High'>('Medium');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!activeWorkspace) return null;
  const requests = getSupportRequests(activeWorkspace.id);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !description.trim()) return;
    setSubmitting(true);
    try {
      await createSupportRequest({
        workspaceId: activeWorkspace.id,
        requesterName: requesterName.trim() || activeProfile?.displayName || 'Guest Explorer',
        category,
        subject: subject.trim(),
        description: description.trim(),
        priority,
      });
      setSubject('');
      setDescription('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="font-display font-bold text-2xl text-slate-900 dark:text-white">Support Requests</h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Log and track campus support requests with reference numbers and status history for{' '}
          <strong className="font-semibold text-slate-900 dark:text-white">{activeWorkspace.packageData.manifest.name}</strong>.
        </p>
      </div>

      {/* Clear Demo Request Honesty Notice */}
      <div className="p-3.5 rounded-xl bg-slate-100 dark:bg-[#0D1C31] border border-slate-200 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300 flex items-start gap-2.5">
        <Info className="w-4 h-4 text-[#0F4C81] dark:text-teal-400 shrink-0 mt-0.5" />
        <span>
          <strong>Local Demo Requests:</strong> Requests logged here are saved in your browser with a local reference number for demonstration and are not transmitted to external staff or ticketing servers.
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 p-5 rounded-xl bg-white dark:bg-[#0E1B2F] border border-slate-200 dark:border-slate-800 space-y-4"
        >
          <h2 className="font-display font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
            <Plus className="w-4 h-4 text-[#0F4C81] dark:text-teal-400" />
            <span>Log Local Support Request</span>
          </h2>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Your Name</label>
            <input
              type="text"
              required
              value={requesterName}
              onChange={(e) => setRequesterName(e.target.value)}
              placeholder="Requester name"
              className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-[#0B1729] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-[#0B1729] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
              >
                <option value="General Inquiry">General Inquiry</option>
                <option value="Facilities & Access">Facilities &amp; Access</option>
                <option value="Records & Administration">Records &amp; Administration</option>
                <option value="IT & Connectivity">IT &amp; Connectivity</option>
                <option value="Maintenance">Maintenance</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Priority</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as 'Low' | 'Medium' | 'High')}
                className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-[#0B1729] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Subject</label>
            <input
              type="text"
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Brief summary of your request"
              className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-[#0B1729] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Details</label>
            <textarea
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Location, relevant department, or dates..."
              className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-[#0B1729] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#0F4C81] hover:bg-[#0D3F6B] dark:bg-teal-600 dark:hover:bg-teal-500 rounded-lg cursor-pointer disabled:opacity-50"
          >
            Submit Demo Support Request
          </button>
        </form>

        {/* Saved Requests List */}
        <section className="lg:col-span-7 space-y-3">
          <h2 className="font-display font-bold text-base text-slate-900 dark:text-white">
            Saved Requests ({requests.length})
          </h2>

          {requests.length === 0 ? (
            <div className="p-8 rounded-xl bg-white dark:bg-[#0E1B2F] border border-dashed border-slate-300 dark:border-slate-700 text-center space-y-2">
              <Ticket className="w-7 h-7 text-slate-400 mx-auto" />
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">No support requests logged yet</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Submitted demo requests receive a persisted reference number and status history.
              </p>
            </div>
          ) : (
            requests.map((req) => (
              <article
                key={req.id}
                className="p-5 rounded-xl bg-white dark:bg-[#0E1B2F] border border-slate-200 dark:border-slate-800 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-mono font-semibold text-[#0F4C81] dark:text-teal-300">
                        {req.referenceNumber}
                      </span>
                      <span>·</span>
                      <span>{req.category}</span>
                      <span>·</span>
                      <span>Priority: {req.priority}</span>
                      <span>·</span>
                      <span>Demo request</span>
                    </div>
                    <h3 className="font-display font-bold text-base text-slate-900 dark:text-white mt-0.5">
                      {req.subject}
                    </h3>
                  </div>

                  <select
                    aria-label={`Update status for ${req.referenceNumber}`}
                    value={req.status}
                    onChange={(e) =>
                      updateSupportRequestStatus(
                        req.id,
                        e.target.value as SupportRequest['status'],
                        `Demo status updated to ${e.target.value}.`
                      )
                    }
                    className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100"
                  >
                    {STATUS_OPTIONS.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                <p className="text-sm text-slate-600 dark:text-slate-300">{req.description}</p>

                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    <span>Status History</span>
                  </p>
                  <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-300">
                    {req.history.map((h, i) => (
                      <li key={i} className="flex flex-wrap items-center justify-between gap-2">
                        <span>
                          <strong className="font-semibold text-slate-800 dark:text-slate-100">{h.status}:</strong>{' '}
                          {h.note}
                        </span>
                        <span className="font-mono text-[11px] text-slate-400">
                          {new Date(h.timestamp).toLocaleString()}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </article>
            ))
          )}
        </section>
      </div>
    </div>
  );
};
