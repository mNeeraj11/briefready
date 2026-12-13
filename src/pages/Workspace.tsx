import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, History, Lightbulb, Loader2, Sparkles, Trash2, AlertCircle } from 'lucide-react';
import { Layout } from '@/components/Layout';
import { Card, EmptyState, Spinner } from '@/components/ui';
import { EXAMPLE_REQUESTS } from '@/lib/examples';
import { analyzeRequest } from '@/engine/analyzer';
import { deleteProject, listProjects, saveAnalysis } from '@/lib/supabase';

interface RecentProject {
  id: string;
  project_title: string;
  created_at: string;
}

const MIN_LENGTH = 30;

export default function Workspace() {
  const navigate = useNavigate();
  const [request, setRequest] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [recent, setRecent] = useState<RecentProject[] | null>(null);

  useEffect(() => {
    listProjects()
      .then(setRecent)
      .catch(() => setRecent([]));
  }, []);

  const trimmed = request.trim();

  function handleAnalyse() {
    if (!trimmed) {
      setError('Please paste a project request before analysing.');
      return;
    }
    if (trimmed.length < MIN_LENGTH) {
      setError(`The request is very short (${trimmed.length} characters). Paste the full client message so the analysis has something to work with.`);
      return;
    }
    setError(null);
    setAnalyzing(true);
    // Let the spinner paint before the synchronous engine run.
    setTimeout(async () => {
      try {
        const result = analyzeRequest(trimmed);
        const projectId = await saveAnalysis(trimmed, result);
        navigate(`/analysis/${projectId}`, { state: { fresh: true } });
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Something went wrong while saving the analysis. Please try again.');
        setAnalyzing(false);
      }
    }, 400);
  }

  async function handleDelete(id: string) {
    try {
      await deleteProject(id);
      setRecent((prev) => prev?.filter((p) => p.id !== id) ?? null);
    } catch {
      setError('Could not delete that analysis. Please try again.');
    }
  }

  if (analyzing) {
    return (
      <Layout>
        <div className="mx-auto max-w-3xl px-4 py-24 sm:px-6">
          <Spinner label="Analysing your project request… extracting requirements, checking for vague terms, and building your brief." />
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">Project Workspace</h1>
        <p className="mt-2 text-slate-600">
          Paste the original project request exactly as you received it. BriefReady keeps every word
          intact and builds the analysis from your text alone.
        </p>

        <Card className="mt-8 p-5 sm:p-6">
          <label htmlFor="request" className="text-sm font-semibold text-slate-900">
            Original project request
          </label>
          <textarea
            id="request"
            value={request}
            onChange={(e) => { setRequest(e.target.value); if (error) setError(null); }}
            placeholder="Paste the client's email or chat message here. For example: &quot;Hi, we need a website for our bakery with online ordering, around 5 pages, we can provide photos, launch by end of May…&quot;"
            rows={12}
            className="mt-3 w-full resize-y rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm leading-relaxed text-slate-800 placeholder:text-slate-400 focus:border-navy-500 focus:outline-none focus:ring-2 focus:ring-navy-500/20"
          />
          <div className="mt-1 flex items-center justify-between text-xs text-slate-400">
            <span>{trimmed.length < MIN_LENGTH ? `${trimmed.length}/${MIN_LENGTH} characters minimum` : `${trimmed.length} characters`}</span>
            {request && (
              <button onClick={() => setRequest('')} className="font-medium text-slate-500 transition hover:text-slate-700">
                Clear
              </button>
            )}
          </div>

          {error && (
            <div className="mt-4 flex items-start gap-2 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700 ring-1 ring-rose-200">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              {error}
            </div>
          )}

          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <button
              onClick={handleAnalyse}
              disabled={!trimmed}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-navy-700 px-6 py-3 text-sm font-semibold text-white shadow-md shadow-navy-700/20 transition hover:bg-navy-800 active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-slate-300 disabled:shadow-none"
            >
              <Sparkles className="h-4 w-4" />
              Analyse Request
            </button>
            <p className="text-xs text-slate-400">Nothing is invented — every result is traced back to your text.</p>
          </div>
        </Card>

        <div className="mt-8">
          <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-slate-500">
            <Lightbulb className="h-4 w-4" /> Example project requests
          </h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {EXAMPLE_REQUESTS.map((ex) => (
              <button
                key={ex.label}
                onClick={() => { setRequest(ex.text); setError(null); }}
                className="group rounded-xl border border-slate-200 bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-navy-300 hover:shadow-md"
              >
                <span className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-slate-900">{ex.label}</span>
                  <ArrowRight className="h-4 w-4 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-navy-500" />
                </span>
                <span className="mt-1 line-clamp-2 block text-xs leading-relaxed text-slate-500">{ex.text}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="mt-10">
          <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-slate-500">
            <History className="h-4 w-4" /> Recent analyses
          </h2>
          {recent === null ? (
            <Spinner label="Loading recent analyses…" />
          ) : recent.length === 0 ? (
            <EmptyState
              icon={History}
              title="No analyses yet"
              description="Analysed projects are saved here automatically so you can come back and keep editing them."
            />
          ) : (
            <div className="mt-3 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
              {recent.map((p, i) => (
                <div
                  key={p.id}
                  className={`flex items-center justify-between gap-3 px-4 py-3 transition hover:bg-slate-50 ${i > 0 ? 'border-t border-slate-100' : ''}`}
                >
                  <button onClick={() => navigate(`/analysis/${p.id}`)} className="min-w-0 flex-1 text-left">
                    <span className="block truncate text-sm font-medium text-slate-900">{p.project_title}</span>
                    <span className="text-xs text-slate-400">
                      {new Date(p.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                      {' · '}
                      {new Date(p.created_at).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </button>
                  <button
                    onClick={() => handleDelete(p.id)}
                    className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                    aria-label={`Delete ${p.project_title}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
