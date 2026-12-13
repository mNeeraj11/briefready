import type { BriefSection, ClientQuestion, ChecklistItem, StoredProject } from '@/engine/types';

export function downloadTextFile(content: string, filename: string, mime = 'text/plain'): void {
  const blob = new Blob([content], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function briefToPlainText(title: string, sections: BriefSection[]): string {
  const lines: string[] = [`PROJECT BRIEF: ${title}`, ''.padEnd(title.length + 15, '='), ''];
  for (const section of sections) {
    lines.push(section.heading.toUpperCase());
    for (const item of section.items) lines.push(`  - ${item}`);
    lines.push('');
  }
  return lines.join('\n');
}

/**
 * Export the brief as a downloadable PDF using the browser's print pipeline:
 * a self-contained HTML document styled for print, opened in a new window
 * where the user's browser "Save as PDF" produces the final file.
 */
export function exportBriefPdf(title: string, sections: BriefSection[], checklist: ChecklistItem[]): void {
  const win = window.open('', '_blank');
  if (!win) {
    alert('Please allow pop-ups for this site to export the PDF.');
    return;
  }

  const sectionsHtml = sections
    .map(
      (s) => `
      <section>
        <h2>${escapeHtml(s.heading)}</h2>
        <ul>
          ${s.items.map((i) => `<li class="${i.startsWith('To be confirmed') ? 'tbc' : ''}">${escapeHtml(i)}</li>`).join('')}
        </ul>
      </section>`
    )
    .join('');

  const pending = checklist.filter((c) => c.needsConfirmation);
  const checklistHtml = checklist.length
    ? `
      <section>
        <h2>Deliverables Checklist</h2>
        <ul>
          ${checklist.map((c) => `<li class="${c.completed ? 'done' : ''}">${c.completed ? '\u2611' : '\u2610'} ${escapeHtml(c.description)}${c.needsConfirmation ? ' <em>(needs client confirmation)</em>' : ''}</li>`).join('')}
        </ul>
        ${pending.length ? `<p class="note">${pending.length} item(s) still need client confirmation before work can start.</p>` : ''}
      </section>`
    : '';

  win.document.write(`<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<title>${escapeHtml(title)} — Project Brief</title>
<style>
  body { font-family: Georgia, 'Times New Roman', serif; color: #1e293b; margin: 48px; line-height: 1.6; }
  h1 { font-size: 26px; border-bottom: 3px solid #1e3a5f; padding-bottom: 12px; }
  h2 { font-size: 17px; color: #1e3a5f; margin-top: 28px; margin-bottom: 8px; }
  ul { padding-left: 20px; }
  li { margin-bottom: 6px; }
  li.tbc { color: #92400e; }
  li.done { color: #64748b; text-decoration: line-through; }
  .note { background: #fff7ed; border-left: 4px solid #f59e0b; padding: 8px 12px; font-size: 13px; }
  em { color: #92400e; }
  footer { margin-top: 40px; font-size: 12px; color: #94a3b8; border-top: 1px solid #e2e8f0; padding-top: 12px; }
  @media print { body { margin: 24px; } }
</style>
</head>
<body>
  <h1>${escapeHtml(title)}</h1>
  <p>Project brief generated with BriefReady</p>
  ${sectionsHtml}
  ${checklistHtml}
  <footer>Generated ${new Date().toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })} — Items marked "To be confirmed" are not yet agreed facts.</footer>
</body>
</html>`);
  win.document.close();
  win.focus();
  setTimeout(() => win.print(), 300);
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  }
}

export interface DownloadPayload {
  project: StoredProject;
  requirements: ChecklistItem[] | ClientQuestion[] | BriefSection[];
  brief: BriefSection[];
}

export function questionsToPlainText(questions: ClientQuestion[]): string {
  const groups: Record<string, string> = { high: 'HIGH PRIORITY', medium: 'MEDIUM PRIORITY', low: 'LOW PRIORITY' };
  const lines: string[] = ['CLIENT CLARIFICATION QUESTIONS', ''];
  for (const priority of ['high', 'medium', 'low'] as const) {
    const group = questions.filter((q) => q.priority === priority);
    if (group.length === 0) continue;
    lines.push(groups[priority]);
    group.forEach((q, i) => lines.push(`  ${i + 1}. ${q.text}`));
    lines.push('');
  }
  return lines.join('\n');
}
