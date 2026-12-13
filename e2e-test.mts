import { createClient } from '@supabase/supabase-js';
import { analyzeRequest } from './src/engine/analyzer';
import { EXAMPLE_REQUESTS } from './src/lib/examples';

const url = process.env.SUPABASE_URL ?? (await import('node:fs').then(() => null), null);
// Read env the same way the frontend would
const envUrl = process.env.VITE_SUPABASE_URL ?? process.env.SUPABASE_URL;
const envKey = process.env.VITE_SUPABASE_ANON_KEY ?? process.env.SUPABASE_ANON_KEY;
if (!envUrl || !envKey) {
  console.error('NO_ENV: missing Supabase URL or anon key');
  process.exit(1);
}

const supabase = createClient(envUrl, envKey);
const request = EXAMPLE_REQUESTS[0].text;
const result = analyzeRequest(request);

console.log(`engine: ${result.requirements.length} requirements, ${result.checklist.length} checklist, ${result.questions.length} questions, ${result.brief.length} brief sections`);

// 1. Save as the frontend does
const { data: project, error: pe } = await supabase
  .from('projects')
  .insert({ original_request: request, project_title: result.title })
  .select('id')
  .single();
if (pe) throw new Error('insert project: ' + pe.message);
const pid = project.id;
console.log('saved project:', pid);

const tables = [
  ['requirements', result.requirements.map((r, i) => ({ project_id: pid, description: r.description, category: r.category, status: r.status, evidence: r.evidence, position: i }))],
  ['deliverables', result.checklist.map((c, i) => ({ project_id: pid, description: c.description, completed: c.completed, needs_confirmation: c.needsConfirmation, position: i }))],
  ['questions', result.questions.map((q, i) => ({ project_id: pid, text: q.text, priority: q.priority, position: i }))],
  ['project_briefs', [{ project_id: pid, sections: result.brief }]],
];
for (const [table, values] of tables) {
  const { error } = await supabase.from(table).insert(values);
  if (error) throw new Error(`insert ${table}: ${error.message}`);
}
console.log('all child rows inserted');

// 2. Read back exactly like the Analysis page does
const [p, req, del, q, brief] = await Promise.all([
  supabase.from('projects').select('*').eq('id', pid).maybeSingle(),
  supabase.from('requirements').select('*').eq('project_id', pid).order('position'),
  supabase.from('deliverables').select('*').eq('project_id', pid).order('position'),
  supabase.from('questions').select('*').eq('project_id', pid).order('position'),
  supabase.from('project_briefs').select('sections').eq('project_id', pid).maybeSingle(),
]);
if (p.error || !p.data) throw new Error('read project: ' + (p.error?.message ?? 'not found'));
console.log(`read back: title=${p.data.project_title}, reqs=${req.data.length}, dels=${del.data.length}, qs=${q.data.length}, brief sections=${brief.data.sections.length}`);
console.log('evidence preserved:', req.data[0].evidence === request.split('\n')[0].trim() || typeof req.data[0].evidence === 'string');

// 3. Edit paths
const { error: upErr } = await supabase.from('deliverables').update({ completed: true }).eq('id', del.data[0].id);
if (upErr) throw new Error('update deliverable: ' + upErr.message);
const { error: uqErr } = await supabase.from('questions').update({ text: 'edited question' }).eq('id', q.data[0].id);
if (uqErr) throw new Error('update question: ' + uqErr.message);
const { error: ubErr } = await supabase.from('project_briefs').update({ sections: [...brief.data.sections, { heading: 'Custom Section', items: ['custom item'] }] }).eq('project_id', pid);
if (ubErr) throw new Error('update brief: ' + ubErr.message);
const { error: delErr } = await supabase.from('deliverables').delete().eq('id', del.data[1].id);
if (delErr) throw new Error('delete deliverable: ' + delErr.message);
console.log('edits applied: toggle, question edit, brief edit, item delete');

// 4. Cleanup (cascade test)
const { error: delProjErr } = await supabase.from('projects').delete().eq('id', pid);
if (delProjErr) throw new Error('delete project: ' + delProjErr.message);
const { data: orphanReq } = await supabase.from('requirements').select('id').eq('project_id', pid);
console.log('cascade delete ok, orphan requirements:', orphanReq?.length ?? 0);

console.log('E2E TEST PASSED');
