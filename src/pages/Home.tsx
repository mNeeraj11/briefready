import { Link } from 'react-router-dom';
import {
  ArrowRight, Brain, FileCheck, ListChecks, HelpCircle, Pencil,
  FileDown, Copy, ShieldCheck, Sparkles, Search, ClipboardList, Send,
} from 'lucide-react';
import { Layout } from '@/components/Layout';

const FEATURES = [
  {
    icon: Brain,
    title: 'Intelligent Requirement Extraction',
    description: 'Paste any project request and BriefReady identifies objectives, features, pages, deadlines and responsibilities — each labelled Confirmed, Unclear or Missing with the exact supporting phrase.',
  },
  {
    icon: Search,
    title: 'Vague Term Detection',
    description: 'Words like "modern", "simple" or "ASAP" hide real decisions. BriefReady flags them, explains why they are risky, and lists what still needs to be decided.',
  },
  {
    icon: FileCheck,
    title: 'Editable Project Brief',
    description: 'Get a structured brief covering objectives, deliverables, design and technical requirements, responsibilities and acceptance criteria. Every section is editable.',
  },
  {
    icon: ListChecks,
    title: 'Deliverables Checklist',
    description: 'A working checklist built from confirmed requirements only, with completion tracking and clear flags on items that still need client confirmation.',
  },
  {
    icon: HelpCircle,
    title: 'Prioritised Client Questions',
    description: 'Ready-to-send questions sorted by priority, so you can get the answers you need before writing a single line of code.',
  },
  {
    icon: Pencil,
    title: 'Full Control',
    description: 'Edit, copy, and export everything. Your original request is preserved word-for-word, and nothing is invented that was not in it.',
  },
];

const STEPS = [
  { icon: ClipboardList, title: 'Paste the request', description: 'Drop the client\'s email or chat message into the workspace.' },
  { icon: Sparkles, title: 'Analyse it', description: 'The engine extracts requirements and classifies each one as Confirmed, Unclear or Missing — with evidence.' },
  { icon: Send, title: 'Clarify and build', description: 'Send the prioritised questions, track deliverables, and export the finished brief as a PDF.' },
];

export default function Home() {
  return (
    <Layout>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-navy-50/80 via-white to-white" />
        <div className="relative mx-auto max-w-6xl px-4 pb-20 pt-20 text-center sm:px-6 sm:pt-28">
          <span className="inline-flex items-center gap-2 rounded-full border border-navy-100 bg-navy-50 px-4 py-1.5 text-xs font-medium text-navy-700">
            <Sparkles className="h-3.5 w-3.5" />
            For freelancers and small teams
          </span>
          <h1 className="mx-auto mt-6 max-w-3xl text-4xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-5xl md:text-6xl">
            Turn Unclear Requests into{' '}
            <span className="text-navy-600">Clear Project Plans</span>
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-slate-600">
            BriefReady analyses the project requests sitting in your inbox, separates what was actually
            confirmed from what is unclear or missing, and builds the brief, checklist and client
            questions for you.
          </p>
          <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              to="/workspace"
              className="inline-flex items-center gap-2 rounded-xl bg-navy-700 px-7 py-3.5 text-base font-semibold text-white shadow-md shadow-navy-700/20 transition hover:bg-navy-800 hover:shadow-lg active:scale-[0.98]"
            >
              Get Started <ArrowRight className="h-5 w-5" />
            </Link>
            <a
              href="#how-it-works"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-7 py-3.5 text-base font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              See how it works
            </a>
          </div>

          <div className="mx-auto mt-16 grid max-w-3xl grid-cols-1 gap-4 sm:grid-cols-3">
            {[
              { value: '3', label: 'Status categories — Confirmed, Unclear, Missing' },
              { value: '100%', label: 'Traceable to the original request' },
              { value: '0', label: 'Assumptions presented as facts' },
            ].map((stat) => (
              <div key={stat.label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="text-3xl font-extrabold text-navy-600">{stat.value}</div>
                <div className="mt-1 text-xs leading-snug text-slate-500">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <div className="max-w-2xl">
          <h2 className="text-3xl font-bold tracking-tight text-slate-900">Everything you need to scope with confidence</h2>
          <p className="mt-3 text-slate-600">
            Stop scoping projects from memory. BriefReady gives you a complete, honest picture of what the client asked for.
          </p>
        </div>
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <div key={f.title} className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
              <div className="inline-flex rounded-xl bg-navy-50 p-3 text-navy-600 transition group-hover:bg-navy-100">
                <f.icon className="h-6 w-6" />
              </div>
              <h3 className="mt-4 text-base font-semibold text-slate-900">{f.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{f.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="border-y border-slate-200 bg-white py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-bold tracking-tight text-slate-900">How it works</h2>
            <p className="mt-3 text-slate-600">Three steps between a confusing email and a project you can price and plan.</p>
          </div>
          <div className="mt-12 grid gap-8 md:grid-cols-3">
            {STEPS.map((step, i) => (
              <div key={step.title} className="relative rounded-2xl border border-slate-200 bg-slate-50 p-6">
                <span className="absolute -top-3 right-5 rounded-full bg-navy-700 px-3 py-1 text-xs font-bold text-white">
                  Step {i + 1}
                </span>
                <div className="inline-flex rounded-xl bg-white p-3 text-navy-600 shadow-sm ring-1 ring-slate-200">
                  <step.icon className="h-6 w-6" />
                </div>
                <h3 className="mt-4 text-base font-semibold text-slate-900">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{step.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Trust / principles */}
      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <div>
            <h2 className="text-3xl font-bold tracking-tight text-slate-900">Honest by design</h2>
            <p className="mt-4 leading-relaxed text-slate-600">
              BriefReady never turns an assumption into a confirmed requirement. Every extracted item
              carries the exact phrase it came from, and anything open to interpretation is marked
              <span className="mx-1 rounded bg-amber-50 px-1.5 py-0.5 text-amber-700 ring-1 ring-amber-200">Unclear</span>
              or
              <span className="mx-1 rounded bg-rose-50 px-1.5 py-0.5 text-rose-700 ring-1 ring-rose-200">Missing</span>
              until you and the client agree.
            </p>
            <ul className="mt-6 space-y-3 text-sm text-slate-600">
              {[
                { icon: ShieldCheck, text: 'Your request stays word-for-word intact and is never rewritten.' },
                { icon: Copy, text: 'Copy any section, or the entire brief, to send it wherever you work.' },
                { icon: FileDown, text: 'Export a print-ready PDF to share with clients or keep on file.' },
              ].map((item) => (
                <li key={item.text} className="flex items-start gap-3">
                  <item.icon className="mt-0.5 h-4 w-4 text-navy-600 shrink-0" />
                  <span>{item.text}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">From a client email</p>
            <p className="mt-3 rounded-xl bg-slate-50 p-4 text-sm italic leading-relaxed text-slate-700">
              "We want something modern and simple for the site, launch it ASAP, I'll send content later."
            </p>
            <div className="mt-4 space-y-2 text-sm">
              <div className="flex items-center gap-2 rounded-lg bg-amber-50 px-3 py-2 text-amber-800 ring-1 ring-amber-200">
                <span className="font-medium">Unclear:</span> "modern and simple" — needs a concrete definition
              </div>
              <div className="flex items-center gap-2 rounded-lg bg-rose-50 px-3 py-2 text-rose-800 ring-1 ring-rose-200">
                <span className="font-medium">Missing:</span> no launch date, pages, or content source given
              </div>
            </div>
            <Link
              to="/workspace"
              className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-navy-600 transition hover:text-navy-800"
            >
              Try it with your own request <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="border-t border-slate-200 bg-navy-700 py-16">
        <div className="mx-auto max-w-3xl px-4 text-center sm:px-6">
          <h2 className="text-3xl font-bold text-white">Ready to scope your next project?</h2>
          <p className="mt-3 text-navy-100">Paste a request and get a complete brief in seconds.</p>
          <Link
            to="/workspace"
            className="mt-8 inline-flex items-center gap-2 rounded-xl bg-white px-7 py-3.5 text-base font-semibold text-navy-700 shadow-md transition hover:bg-slate-100 active:scale-[0.98]"
          >
            Get Started <ArrowRight className="h-5 w-5" />
          </Link>
        </div>
      </section>
    </Layout>
  );
}
