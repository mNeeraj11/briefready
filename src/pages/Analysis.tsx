import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle, ArrowLeft, ArrowRight, Check, CheckCircle2, ChevronRight, Copy,
  FileDown, FileText, HelpCircle, ListChecks, Pencil, Plus, Sparkles, Trash2, X,
} from 'lucide-react';
import { Layout } from '@/components/Layout';
import { Card, EmptyState, Spinner, StatusBadge } from '@/components/ui';
import { CATEGORY_LABELS, STATUS_LABELS, type AnalysisResult, type BriefSection, type ClientQuestion, type ReqCategory, type ReqStatus } from '@/engine/types';
import {
  addDeliverable, deleteDeliverable, loadProject, updateBrief,
  updateDeliverable, updateProjectTitle, updateQuestion, type ProjectBundle,
} from '@/lib/supabase';
import { briefToPlainText, copyToClipboard, downloadTextFile, exportBriefPdf, questionsToPlainText } from '@/lib/export';

const TABS = [
  { id: 'overview', label: 'Overview', icon: Sparkles },
  { id: 'requirements', label: 'Requirements', icon: ListChecks },
  { id: 'brief', label: 'Project Brief', icon: FileText },
  { id: 'checklist', label: 'Deliverables Checklist', icon: CheckCircle2 },
  { id: 'questions', label: 'Client Questions', icon: HelpCircle },
] as const;

type TabId = (typeof TABS)[number]['id'];

interface EditableResult extends AnalysisResult {
  projectId: string;
  originalRequest: string;
  persisted: {
    deliverables: Array<{ id: string; description: string; completed: boolean; needs_confirmation: boolean }>;
    questions: Array<{ id: string; text: string; priority: string }>;
    briefSections: BriefSection[];
    title: string;
  };
}

export default function Analysis() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const [tab, setTab] = useState<TabId>('overview');
  const [data, setData] = useState<EditableResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    loadProject(id)
      .then((bundle) => setData(toEditable(bundle)))
      .catch((err) => setLoadError(err instanceof Error ? err.message : 'Failed to load this analysis.'))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    const state = location.state as { tab?: TabId } | null;
    if (state?.tab) setTab(state.tab);
  }, [location.state]);

  function showToast(message: string) {
    setToast(message);
    setTimeout(() => setToast(null), 2500);
  }

  if (loading) {
    return (
      <Layout>
        <Spinner label="Loading analysis…" />
      </Layout>
    );
  }

  if (loadError || !data) {
    return (
      <Layout>
        <div className="mx-auto max-w-2xl px-4 py-20 sm:px-6">
          <EmptyState
            icon={AlertCircle}
            title="Analysis not found"
            description={loadError ?? 'This analysis does not exist.'}
            action={
              <button onClick={() => navigate('/workspace')} className="mt-2 inline-flex items-center gap-2 rounded-xl bg-navy-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-navy-800">
                Back to Workspace
              </button>
            }
          />
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <Toast message={toast} />
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        <button onClick={() => navigate('/workspace')} className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-slate-800">
          <ArrowLeft className="h-4 w-4" /> Workspace
        </button>

        <TitleEditor
          title={data.title}
          onSave={async (next) => {
            const prev = data.title;
            setData({ ...data, title: next });
            try {
              await updateProjectTitle(data.projectId, next);
            } catch {
              setData({ ...data, title: prev });
              showToast('Could not save the new title.');
            }
          }}
        />

        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StatChip status="confirmed" count={data.requirements.filter((r) => r.status === 'confirmed').length} />
          <StatChip status="unclear" count={data.requirements.filter((r) => r.status === 'unclear').length} />
          <StatChip status="missing" count={data.requirements.filter((r) => r.status === 'missing').length} />
          <StatChip count={data.vagueTerms.length} label="Vague terms" tone="slate" />
        </div>

        <div className="mt-6 border-b border-slate-200">
          <div className="-mb-px flex gap-1 overflow-x-auto">
            {TABS.map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`flex shrink-0 items-center gap-2 border-b-2 px-4 py-3 text-sm font-medium transition ${
                  tab === t.id
                    ? 'border-navy-600 text-navy-700'
                    : 'border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-700'
                }`}
              >
                <t.icon className="h-4 w-4" />
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="py-8">
          {tab === 'overview' && <OverviewTab data={data} />}
          {tab === 'requirements' && <RequirementsTab data={data} />}
          {tab === 'brief' && <BriefTab data={data} onToast={showToast} onDataChange={(next) => setData(next)} />}
          {tab === 'checklist' && <ChecklistTab data={data} onToast={showToast} onDataChange={(next) => setData(next)} />}
          {tab === 'questions' && <QuestionsTab data={data} onToast={showToast} onDataChange={(next) => setData(next)} />}
        </div>

        <div className="flex flex-col items-center gap-4 rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm sm:flex-row sm:justify-between sm:text-left">
          <div>
            <h3 className="font-semibold text-slate-900">Start a new analysis</h3>
            <p className="text-sm text-slate-500">This project stays saved in your workspace.</p>
          </div>
          <button
            onClick={() => navigate('/workspace')}
            className="inline-flex items-center gap-2 rounded-xl bg-navy-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-navy-800 active:scale-[0.98]"
          >
            New Analysis <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </Layout>
  );
}

function toEditable(bundle: ProjectBundle): EditableResult {
  const title = bundle.project.project_title;
  const overview = bundle.briefSections.find((s) => s.heading === 'Project Overview')?.items.join(' ') ?? '';

  return {
    projectId: bundle.project.id,
    originalRequest: bundle.project.original_request,
    title,
    overview,
    requirements: bundle.requirements.map((r) => ({
      id: r.id,
      description: r.description,
      category: (CATEGORY_LABELS[r.category as ReqCategory] ? r.category : 'other') as ReqCategory,
      status: r.status as ReqStatus,
      evidence: r.evidence,
    })),
    vagueTerms: [],
    checklist: bundle.deliverables.map((d) => ({ id: d.id, description: d.description, completed: d.completed, needsConfirmation: d.needs_confirmation })),
    questions: bundle.questions.map((q) => ({ id: q.id, text: q.text, priority: q.priority as ClientQuestion['priority'] })),
    brief: bundle.briefSections,
    persisted: {
      deliverables: bundle.deliverables,
      questions: bundle.questions,
      briefSections: bundle.briefSections,
      title,
    },
  };
}

function TitleEditor({ title, onSave }: { title: string; onSave: (next: string) => void }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(title);

  useEffect(() => setDraft(title), [title]);

  if (editing) {
    return (
      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          className="w-full rounded-xl border border-navy-300 px-4 py-2.5 text-2xl font-bold text-slate-900 focus:border-navy-500 focus:outline-none focus:ring-2 focus:ring-navy-500/20"
          autoFocus
        />
        <div className="flex gap-2">
          <button
            onClick={() => { onSave(draft.trim() || title); setEditing(false); }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-navy-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-navy-800"
          >
            <Check className="h-4 w-4" /> Save
          </button>
          <button onClick={() => setEditing(false)} className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50">
            Cancel
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="group mt-4 flex items-center gap-3">
      <h1 className="text-3xl font-bold tracking-tight text-slate-900">{title}</h1>
      <button
        onClick={() => setEditing(true)}
        className="rounded-lg p-2 text-slate-400 opacity-0 transition group-hover:opacity-100 hover:bg-slate-100 hover:text-slate-700"
        aria-label="Rename project"
      >
        <Pencil className="h-4 w-4" />
      </button>
    </div>
  );
}

function StatChip({ status, count, label, tone = 'status' }: { status?: ReqStatus; count: number; label?: string; tone?: 'status' | 'slate' }) {
  const styles = {
    confirmed: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
    unclear: 'bg-amber-50 text-amber-800 ring-amber-200',
    missing: 'bg-rose-50 text-rose-800 ring-rose-200',
    slate: 'bg-slate-100 text-slate-700 ring-slate-200',
  }[status ? `${status}` : tone] ?? 'bg-slate-100 text-slate-700 ring-slate-200';
  const text = label ?? (status ? STATUS_LABELS[status] : '');

  return (
    <div className={`rounded-xl px-4 py-3 ring-1 ${styles}`}>
      <div className="text-2xl font-bold">{count}</div>
      <div className="text-xs font-medium">{text}</div>
    </div>
  );
}

function Toast({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-xl bg-slate-900 px-5 py-3 text-sm font-medium text-white shadow-lg">
      {message}
    </div>
  );
}

function CopyButton({ text, label, onToast }: { text: string; label: string; onToast: (m: string) => void }) {
  return (
    <button
      onClick={async () => {
        const ok = await copyToClipboard(text);
        onToast(ok ? `${label} copied to clipboard` : 'Copy failed — please select the text manually');
      }}
      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50"
    >
      <Copy className="h-3.5 w-3.5" /> {label}
    </button>
  );
}

/* ------------------------------ Overview tab ------------------------------ */

function OverviewTab({ data }: { data: EditableResult }) {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card className="p-6">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-slate-900">Original Request</h2>
          <span className="text-xs text-slate-400">Preserved word-for-word</span>
        </div>
        <pre className="mt-4 max-h-96 overflow-y-auto whitespace-pre-wrap rounded-xl bg-slate-50 p-4 font-sans text-sm leading-relaxed text-slate-700">
{data.originalRequest}
        </pre>
      </Card>

      <div className="space-y-6">
        <Card className="p-6">
          <h2 className="font-semibold text-slate-900">How this analysis works</h2>
          <ul className="mt-4 space-y-3 text-sm text-slate-600">
            <li className="flex gap-2.5">
              <span className="mt-0.5 h-2 w-2 shrink-0 rounded-full bg-emerald-500" />
              <span><strong className="text-slate-800">Confirmed</strong> — explicitly stated in the request, backed by the exact phrase.</span>
            </li>
            <li className="flex gap-2.5">
              <span className="mt-0.5 h-2 w-2 shrink-0 rounded-full bg-amber-500" />
              <span><strong className="text-slate-800">Unclear</strong> — mentioned but ambiguous, or hedged with words like "maybe".</span>
            </li>
            <li className="flex gap-2.5">
              <span className="mt-0.5 h-2 w-2 shrink-0 rounded-full bg-rose-500" />
              <span><strong className="text-slate-800">Missing</strong> — important information the request never covered.</span>
            </li>
          </ul>
          <p className="mt-4 border-t border-slate-100 pt-4 text-xs leading-relaxed text-slate-500">
            Nothing was invented. Every item traces back to your text, and open questions are always
            labelled rather than filled in with assumptions.
          </p>
        </Card>

        {data.vagueTerms.length > 0 ? (
          <Card className="p-6">
            <h2 className="font-semibold text-slate-900">Vague Terms Detected</h2>
            <p className="mt-1 text-xs text-slate-400">These words hide decisions that are still unresolved.</p>
            <div className="mt-4 space-y-4">
              {data.vagueTerms.map((vt) => (
                <div key={vt.id} className="rounded-xl bg-amber-50 p-4 ring-1 ring-amber-200">
                  <p className="text-sm font-semibold text-amber-900">"{vt.term}"</p>
                  <p className="mt-1 text-sm leading-relaxed text-amber-800">{vt.why}</p>
                  <ul className="mt-2 space-y-1 text-xs text-amber-700">
                    {vt.unresolved.map((u) => (
                      <li key={u} className="flex gap-1.5"><ChevronRight className="mt-0.5 h-3 w-3 shrink-0" />{u}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </Card>
        ) : (
          <Card className="p-6">
            <h2 className="font-semibold text-slate-900">Vague Terms Detected</h2>
            <p className="mt-2 text-sm text-slate-500">No common vague terms were found in this request — good sign.</p>
          </Card>
        )}
      </div>
    </div>
  );
}

/* ---------------------------- Requirements tab ---------------------------- */

function RequirementsTab({ data }: { data: EditableResult }) {
  const categories = [...new Set(data.requirements.map((r) => r.category))];
  const [filter, setFilter] = useState<ReqStatus | 'all'>('all');

  const visible = data.requirements.filter((r) => filter === 'all' || r.status === filter);

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {(['all', 'confirmed', 'unclear', 'missing'] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`rounded-full px-4 py-1.5 text-xs font-medium ring-1 transition ${
              filter === f ? 'bg-navy-700 text-white ring-navy-700' : 'bg-white text-slate-600 ring-slate-300 hover:bg-slate-50'
            }`}
          >
            {f === 'all' ? 'All' : STATUS_LABELS[f]}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <EmptyState icon={ListChecks} title="Nothing in this category" description="Try a different status filter." />
      ) : (
        <div className="mt-6 space-y-8">
          {categories.map((cat) => {
            const items = visible.filter((r) => r.category === cat);
            if (items.length === 0) return null;
            return (
              <div key={cat}>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">{CATEGORY_LABELS[cat]}</h3>
                <div className="mt-3 space-y-3">
                  {items.map((req) => (
                    <Card key={req.id} className="p-4">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <p className="text-sm leading-relaxed text-slate-800">{req.description}</p>
                        <StatusBadge status={req.status} size="sm" />
                      </div>
                      {req.evidence && (
                        <p className="mt-3 border-l-2 border-slate-200 pl-3 text-xs italic leading-relaxed text-slate-500">
                          Supporting evidence: "{req.evidence}"
                        </p>
                      )}
                    </Card>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ------------------------------- Brief tab ------------------------------- */

function BriefTab({ data, onToast, onDataChange }: { data: EditableResult; onToast: (m: string) => void; onDataChange: (d: EditableResult) => void }) {
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [draft, setDraft] = useState('');

  function saveSection(index: number, items: string[]) {
    const brief = data.brief.map((s, i) => (i === index ? { ...s, items } : s));
    onDataChange({ ...data, brief });
    updateBrief(data.projectId, brief).then(() => onToast('Brief saved')).catch(() => onToast('Could not save the brief.'));
  }

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        <CopyButton text={briefToPlainText(data.title, data.brief)} label="Copy Complete Brief" onToast={onToast} />
        <button
          onClick={() => exportBriefPdf(data.title, data.brief, data.checklist)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-navy-700 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-navy-800"
        >
          <FileDown className="h-3.5 w-3.5" /> Export as PDF
        </button>
        <button
          onClick={() => downloadTextFile(briefToPlainText(data.title, data.brief), `${data.title.replace(/[^\w\s-]/g, '')} — Project Brief.txt`)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50"
        >
          <FileDown className="h-3.5 w-3.5" /> Download as Text
        </button>
      </div>

      {data.brief.length === 0 ? (
        <EmptyState icon={FileText} title="No brief content" description="The analysis did not produce enough confirmed information to build a brief." />
      ) : (
        <div className="mt-6 space-y-4">
          {data.brief.map((section, si) => (
            <Card key={`${section.heading}-${si}`} className="p-5">
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-semibold text-slate-900">{section.heading}</h3>
                {editingIndex === si ? (
                  <div className="flex gap-1.5">
                    <button
                      onClick={() => { saveSection(si, draft.split('\n').map((l) => l.trim()).filter(Boolean)); setEditingIndex(null); }}
                      className="rounded-lg bg-navy-700 p-1.5 text-white transition hover:bg-navy-800" aria-label="Save section"
                    >
                      <Check className="h-4 w-4" />
                    </button>
                    <button onClick={() => setEditingIndex(null)} className="rounded-lg border border-slate-300 p-1.5 text-slate-500 transition hover:bg-slate-50" aria-label="Cancel">
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => { setDraft(section.items.join('\n')); setEditingIndex(si); }}
                    className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700" aria-label={`Edit ${section.heading}`}
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                )}
              </div>

              {editingIndex === si ? (
                <textarea
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  rows={Math.max(4, section.items.length + 2)}
                  className="mt-3 w-full resize-y rounded-xl border border-navy-300 px-3 py-2 text-sm leading-relaxed text-slate-800 focus:border-navy-500 focus:outline-none focus:ring-2 focus:ring-navy-500/20"
                />
              ) : (
                <ul className="mt-3 space-y-2">
                  {section.items.map((item, ii) => {
                    const tbc = item.startsWith('To be confirmed');
                    return (
                      <li key={ii} className={`flex gap-2.5 text-sm leading-relaxed ${tbc ? 'text-amber-800' : 'text-slate-700'}`}>
                        {tbc ? (
                          <span className="mt-0.5 h-2 w-2 shrink-0 rounded-full bg-amber-500" />
                        ) : (
                          <ChevronRight className="mt-0.5 h-4 w-4 shrink-0 text-navy-500" />
                        )}
                        <span>{tbc ? <em className="not-italic font-medium">To be confirmed — </em> : null}{tbc ? item.replace(/^To be confirmed:\s*/, '') : item}</span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

/* ----------------------------- Checklist tab ----------------------------- */

function ChecklistTab({ data, onToast, onDataChange }: { data: EditableResult; onToast: (m: string) => void; onDataChange: (d: EditableResult) => void }) {
  const [newItem, setNewItem] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState('');

  const total = data.checklist.length;
  const done = data.checklist.filter((c) => c.completed).length;
  const percent = total === 0 ? 0 : Math.round((done / total) * 100);

  async function toggle(item: EditableResult['checklist'][number]) {
    const next = data.checklist.map((c) => (c.id === item.id ? { ...c, completed: !c.completed } : c));
    onDataChange({ ...data, checklist: next });
    try { await updateDeliverable(item.id, { completed: !item.completed }); }
    catch { onToast('Could not update the checklist.'); }
  }

  async function saveEdit(item: EditableResult['checklist'][number]) {
    const text = draft.trim();
    setEditingId(null);
    if (!text || text === item.description) return;
    const next = data.checklist.map((c) => (c.id === item.id ? { ...c, description: text } : c));
    onDataChange({ ...data, checklist: next });
    try { await updateDeliverable(item.id, { description: text }); }
    catch { onToast('Could not save the edit.'); }
  }

  async function remove(item: EditableResult['checklist'][number]) {
    const next = data.checklist.filter((c) => c.id !== item.id);
    onDataChange({ ...data, checklist: next });
    try { await deleteDeliverable(item.id); }
    catch { onToast('Could not delete the item.'); }
  }

  async function add() {
    const text = newItem.trim();
    if (!text) return;
    setNewItem('');
    const optimistic = { id: `temp-${Date.now()}`, description: text, completed: false, needsConfirmation: false };
    onDataChange({ ...data, checklist: [...data.checklist, optimistic] });
    try {
      await addDeliverable(data.projectId, text);
      const bundle = await loadProject(data.projectId);
      onDataChange({ ...toEditable(bundle), originalRequest: data.originalRequest, vagueTerms: data.vagueTerms });
    } catch {
      onDataChange({ ...data, checklist: data.checklist });
      onToast('Could not add the item.');
    }
  }

  return (
    <div>
      <Card className="p-5">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h3 className="font-semibold text-slate-900">Completion</h3>
            <p className="text-xs text-slate-500">{done} of {total} items completed</p>
          </div>
          <div className="text-3xl font-extrabold text-navy-600">{percent}%</div>
        </div>
        <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-slate-100">
          <div className="h-full rounded-full bg-navy-600 transition-all duration-500" style={{ width: `${percent}%` }} />
        </div>
      </Card>

      <div className="mt-5 flex gap-2">
        <input
          value={newItem}
          onChange={(e) => setNewItem(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') add(); }}
          placeholder="Add a deliverable…"
          className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm focus:border-navy-500 focus:outline-none focus:ring-2 focus:ring-navy-500/20"
        />
        <button onClick={add} className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-navy-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-navy-800">
          <Plus className="h-4 w-4" /> Add
        </button>
      </div>

      {total === 0 ? (
        <EmptyState icon={CheckCircle2} title="Checklist is empty" description="Add deliverables above to track your project tasks." />
      ) : (
        <div className="mt-5 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          {data.checklist.map((item, i) => (
            <div key={item.id} className={`flex items-start gap-3 px-4 py-3 ${i > 0 ? 'border-t border-slate-100' : ''} ${item.completed ? 'bg-slate-50/60' : ''}`}>
              <button
                onClick={() => toggle(item)}
                className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition ${
                  item.completed ? 'border-emerald-500 bg-emerald-500 text-white' : 'border-slate-300 bg-white hover:border-navy-400'
                }`}
                aria-label={item.completed ? 'Mark as not completed' : 'Mark as completed'}
              >
                {item.completed && <Check className="h-3.5 w-3.5" />}
              </button>

              <div className="min-w-0 flex-1">
                {editingId === item.id ? (
                  <div className="flex gap-2">
                    <input
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                      onKeyDown={(e) => { if (e.key === 'Enter') saveEdit(item); }}
                      className="w-full rounded-lg border border-navy-300 px-3 py-1.5 text-sm focus:border-navy-500 focus:outline-none"
                      autoFocus
                    />
                    <button onClick={() => saveEdit(item)} className="rounded-lg bg-navy-700 p-1.5 text-white" aria-label="Save"><Check className="h-4 w-4" /></button>
                    <button onClick={() => setEditingId(null)} className="rounded-lg border border-slate-300 p-1.5 text-slate-500" aria-label="Cancel"><X className="h-4 w-4" /></button>
                  </div>
                ) : (
                  <p className={`text-sm leading-relaxed ${item.completed ? 'text-slate-400 line-through' : 'text-slate-800'}`}>
                    {item.description}
                    {item.needsConfirmation && (
                      <span className="ml-2 inline-flex items-center rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700 ring-1 ring-amber-200">
                        Needs client confirmation
                      </span>
                    )}
                  </p>
                )}
              </div>

              {editingId !== item.id && (
                <div className="flex shrink-0 gap-1">
                  <button onClick={() => { setDraft(item.description); setEditingId(item.id); }} className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700" aria-label="Edit item">
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button onClick={() => remove(item)} className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600" aria-label="Delete item">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ------------------------------ Questions tab ----------------------------- */

const PRIORITY_META = {
  high: { label: 'High Priority', desc: 'Essential information required before development.', cls: 'bg-rose-50 text-rose-700 ring-rose-200' },
  medium: { label: 'Medium Priority', desc: 'Important project decisions.', cls: 'bg-amber-50 text-amber-700 ring-amber-200' },
  low: { label: 'Low Priority', desc: 'Additional preferences and improvements.', cls: 'bg-emerald-50 text-emerald-700 ring-emerald-200' },
} as const;

function QuestionsTab({ data, onToast, onDataChange }: { data: EditableResult; onToast: (m: string) => void; onDataChange: (d: EditableResult) => void }) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState('');

  async function saveEdit(q: ClientQuestion) {
    const text = draft.trim();
    setEditingId(null);
    if (!text || text === q.text) return;
    const next = { ...data, questions: data.questions.map((x) => (x.id === q.id ? { ...x, text } : x)) };
    onDataChange(next);
    try { await updateQuestion(q.id, text); }
    catch { onToast('Could not save the question.'); }
  }

  const grouped = useMemo(() => (['high', 'medium', 'low'] as const)
    .map((p) => ({ priority: p, items: data.questions.filter((q) => q.priority === p) }))
    .filter((g) => g.items.length > 0), [data.questions]);

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        <CopyButton text={questionsToPlainText(data.questions)} label="Copy Questions" onToast={onToast} />
        <button
          onClick={() => downloadTextFile(questionsToPlainText(data.questions), `${data.title.replace(/[^\w\s-]/g, '')} — Client Questions.txt`)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50"
        >
          <FileDown className="h-3.5 w-3.5" /> Download
        </button>
      </div>

      {grouped.length === 0 ? (
        <EmptyState icon={HelpCircle} title="No open questions" description="The request was complete enough that no clarifications are needed. Impressive!" />
      ) : (
        <div className="mt-6 space-y-8">
          {grouped.map((group) => {
            const meta = PRIORITY_META[group.priority];
            return (
              <div key={group.priority}>
                <div className="flex items-center gap-2.5">
                  <span className={`rounded-full px-3 py-1 text-xs font-semibold ring-1 ${meta.cls}`}>{meta.label}</span>
                  <span className="text-xs text-slate-400">{meta.desc}</span>
                </div>
                <div className="mt-3 space-y-2.5">
                  {group.items.map((q, i) => (
                    <Card key={q.id} className="p-4">
                      {editingId === q.id ? (
                        <div className="flex gap-2">
                          <textarea
                            value={draft}
                            onChange={(e) => setDraft(e.target.value)}
                            rows={2}
                            className="w-full resize-y rounded-lg border border-navy-300 px-3 py-2 text-sm focus:border-navy-500 focus:outline-none"
                            autoFocus
                          />
                          <div className="flex flex-col gap-1.5">
                            <button onClick={() => saveEdit(q)} className="rounded-lg bg-navy-700 p-1.5 text-white" aria-label="Save"><Check className="h-4 w-4" /></button>
                            <button onClick={() => setEditingId(null)} className="rounded-lg border border-slate-300 p-1.5 text-slate-500" aria-label="Cancel"><X className="h-4 w-4" /></button>
                          </div>
                        </div>
                      ) : (
                        <div className="group flex items-start justify-between gap-3">
                          <p className="text-sm leading-relaxed text-slate-800">
                            <span className="mr-2 font-semibold text-slate-400">{i + 1}.</span>
                            {q.text}
                          </p>
                          <button
                            onClick={() => { setDraft(q.text); setEditingId(q.id); }}
                            className="rounded-lg p-1.5 text-slate-300 opacity-0 transition group-hover:opacity-100 hover:bg-slate-100 hover:text-slate-700"
                            aria-label="Edit question"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </Card>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
