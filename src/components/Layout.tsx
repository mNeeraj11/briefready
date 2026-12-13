import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FileText, Menu, X, ArrowRight } from 'lucide-react';

export function Logo({ className = '' }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-navy-700 text-white">
        <FileText className="h-4 w-4" />
      </span>
      <span className="text-lg font-bold tracking-tight text-slate-900">
        Brief<span className="text-navy-600">Ready</span>
      </span>
    </span>
  );
}

export function Layout({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  const navLink = 'rounded-lg px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900';

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link to="/" aria-label="BriefReady home">
            <Logo />
          </Link>

          <nav className="hidden items-center gap-1 md:flex">
            <Link to="/" className={navLink}>Home</Link>
            <Link to="/workspace" className={navLink}>Workspace</Link>
            <button
              onClick={() => navigate('/workspace')}
              className="ml-2 inline-flex items-center gap-2 rounded-lg bg-navy-700 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-navy-800 active:scale-[0.98]"
            >
              Get Started <ArrowRight className="h-4 w-4" />
            </button>
          </nav>

          <button
            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 md:hidden"
            onClick={() => setOpen((v) => !v)}
            aria-label="Toggle menu"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {open && (
          <div className="border-t border-slate-200 bg-white px-4 pb-4 pt-2 md:hidden">
            <div className="flex flex-col gap-1">
              <Link to="/" className={navLink} onClick={() => setOpen(false)}>Home</Link>
              <Link to="/workspace" className={navLink} onClick={() => setOpen(false)}>Workspace</Link>
              <button
                onClick={() => { setOpen(false); navigate('/workspace'); }}
                className="mt-2 inline-flex items-center justify-center gap-2 rounded-lg bg-navy-700 px-4 py-2 text-sm font-semibold text-white"
              >
                Get Started <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-8 text-sm text-slate-500 sm:flex-row sm:px-6">
          <Logo />
          <p>Turning unclear project requests into clear project plans.</p>
        </div>
      </footer>
    </div>
  );
}
