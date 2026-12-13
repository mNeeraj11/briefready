import { createClient } from '@supabase/supabase-js';
import type { AnalysisResult, BriefSection, StoredProject } from '@/engine/types';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export interface ProjectBundle {
  project: StoredProject;
  requirements: Array<{ id: string; description: string; category: string; status: string; evidence: string | null; position: number }>;
  deliverables: Array<{ id: string; description: string; completed: boolean; needs_confirmation: boolean; position: number }>;
  questions: Array<{ id: string; text: string; priority: string; position: number }>;
  briefSections: BriefSection[];
}

/** Persist a full analysis result as a new project with all child rows. Returns the project id. */
export async function saveAnalysis(originalRequest: string, result: AnalysisResult): Promise<string> {
  const { data: project, error: projectError } = await supabase
    .from('projects')
    .insert({ original_request: originalRequest, project_title: result.title })
    .select('id')
    .single();

  if (projectError || !project) throw new Error(projectError?.message ?? 'Failed to create project');

  const projectId = project.id as string;

  const rows = {
    requirements: result.requirements.map((r, i) => ({
      project_id: projectId,
      description: r.description,
      category: r.category,
      status: r.status,
      evidence: r.evidence,
      position: i,
    })),
    deliverables: result.checklist.map((c, i) => ({
      project_id: projectId,
      description: c.description,
      completed: c.completed,
      needs_confirmation: c.needsConfirmation,
      position: i,
    })),
    questions: result.questions.map((q, i) => ({
      project_id: projectId,
      text: q.text,
      priority: q.priority,
      position: i,
    })),
    project_briefs: [{ project_id: projectId, sections: result.brief }],
  };

  for (const [table, values] of Object.entries(rows)) {
    const { error } = await supabase.from(table).insert(values);
    if (error) throw new Error(`Failed to save ${table}: ${error.message}`);
  }

  return projectId;
}

export async function listProjects(): Promise<Array<Pick<StoredProject, 'id' | 'project_title' | 'created_at'>>> {
  const { data, error } = await supabase
    .from('projects')
    .select('id, project_title, created_at')
    .order('created_at', { ascending: false })
    .limit(10);

  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function loadProject(id: string): Promise<ProjectBundle> {
  const [projectRes, reqRes, delRes, qRes, briefRes] = await Promise.all([
    supabase.from('projects').select('*').eq('id', id).maybeSingle(),
    supabase.from('requirements').select('*').eq('project_id', id).order('position'),
    supabase.from('deliverables').select('*').eq('project_id', id).order('position'),
    supabase.from('questions').select('*').eq('project_id', id).order('position'),
    supabase.from('project_briefs').select('sections').eq('project_id', id).maybeSingle(),
  ]);

  if (projectRes.error) throw new Error(projectRes.error.message);
  if (!projectRes.data) throw new Error('Project not found');

  if (reqRes.error) throw new Error(reqRes.error.message);
  if (delRes.error) throw new Error(delRes.error.message);
  if (qRes.error) throw new Error(qRes.error.message);
  if (briefRes.error) throw new Error(briefRes.error.message);

  return {
    project: projectRes.data,
    requirements: reqRes.data ?? [],
    deliverables: delRes.data ?? [],
    questions: qRes.data ?? [],
    briefSections: briefRes.data?.sections ?? [],
  };
}

export async function updateDeliverable(id: string, patch: { description?: string; completed?: boolean; needs_confirmation?: boolean }): Promise<void> {
  const { error } = await supabase.from('deliverables').update(patch).eq('id', id);
  if (error) throw new Error(error.message);
}

export async function deleteDeliverable(id: string): Promise<void> {
  const { error } = await supabase.from('deliverables').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export async function addDeliverable(projectId: string, description: string): Promise<void> {
  const { error } = await supabase.from('deliverables').insert({ project_id: projectId, description, position: 9999 });
  if (error) throw new Error(error.message);
}

export async function updateQuestion(id: string, text: string): Promise<void> {
  const { error } = await supabase.from('questions').update({ text }).eq('id', id);
  if (error) throw new Error(error.message);
}

export async function updateBrief(projectId: string, sections: BriefSection[]): Promise<void> {
  const { error } = await supabase.from('project_briefs').update({ sections }).eq('project_id', projectId);
  if (error) throw new Error(error.message);
}

export async function updateProjectTitle(id: string, title: string): Promise<void> {
  const { error } = await supabase.from('projects').update({ project_title: title, updated_at: new Date().toISOString() }).eq('id', id);
  if (error) throw new Error(error.message);
}

export async function deleteProject(id: string): Promise<void> {
  const { error } = await supabase.from('projects').delete().eq('id', id);
  if (error) throw new Error(error.message);
}
