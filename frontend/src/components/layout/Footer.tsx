import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Logo } from '@/components/common/Logo';

export function Footer() {
  const location = useLocation();
  const navigate = useNavigate();

  const goToSection = (id: string) => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const behavior: ScrollBehavior = prefersReduced ? 'auto' : 'smooth';

    if (location.pathname !== '/') {
      navigate(id === 'home' ? '/' : `/#${id}`);
      return;
    }

    if (id === 'home') {
      window.scrollTo({ top: 0, behavior });
      return;
    }

    const target = document.getElementById(id);
    if (target) {
      target.scrollIntoView({ behavior, block: 'start' });
    }
  };

  return (
    <footer className="border-t border-[var(--border-subtle)] bg-[var(--surface-bg)] dark:bg-[#05121E] text-[var(--text-secondary)]">
      <div className="site-container py-12 sm:py-16">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          <div className="md:col-span-5 space-y-4">
            <Link
              to="/"
              onClick={(e) => {
                if (location.pathname === '/') {
                  e.preventDefault();
                  goToSection('home');
                }
              }}
              className="inline-block rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--emerald)]"
            >
              <Logo size="md" showTagline />
            </Link>
            <p className="max-w-md text-sm leading-relaxed text-[var(--text-muted)]">
              An AI-assisted recruitment safety platform helping students and job seekers recognize
              suspicious job postings, misleading internships, and early warning signs before
              applying.
            </p>
          </div>

          <div className="md:col-span-3 space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-primary)]">
              Navigation
            </h2>
            <ul className="space-y-2.5 text-sm">
              {[
                { id: 'home', label: 'Home' },
                { id: 'how-it-works', label: 'How It Works' },
                { id: 'features', label: 'Features' },
                { id: 'safety-guide', label: 'Safety Guide' },
                { id: 'about', label: 'About' },
                { id: 'contact', label: 'Contact' },
              ].map((item) => (
                <li key={item.id}>
                  <a
                    href={`/#${item.id}`}
                    onClick={(e) => {
                      e.preventDefault();
                      goToSection(item.id);
                    }}
                    className="link-underline inline-block text-[var(--text-secondary)] hover:text-[var(--emerald)] dark:hover:text-[#66D1B6] transition-colors"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-2 space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-primary)]">
              Platform
            </h2>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link
                  to="/scan"
                  className="link-underline inline-block text-[var(--text-secondary)] hover:text-[var(--emerald)] dark:hover:text-[#66D1B6] transition-colors"
                >
                  Job Scanner
                </Link>
              </li>
              <li>
                <a
                  href="/#features"
                  onClick={(e) => {
                    e.preventDefault();
                    goToSection('features');
                  }}
                  className="link-underline inline-block text-[var(--text-secondary)] hover:text-[var(--emerald)] dark:hover:text-[#66D1B6] transition-colors"
                >
                  Capabilities
                </a>
              </li>
              <li>
                <a
                  href="/#safety-guide"
                  onClick={(e) => {
                    e.preventDefault();
                    goToSection('safety-guide');
                  }}
                  className="link-underline inline-block text-[var(--text-secondary)] hover:text-[var(--emerald)] dark:hover:text-[#66D1B6] transition-colors"
                >
                  Scam Prevention
                </a>
              </li>
              <li>
                <Link
                  to="/login"
                  className="link-underline inline-block text-[var(--text-secondary)] hover:text-[var(--emerald)] dark:hover:text-[#66D1B6] transition-colors"
                >
                  Login
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2 space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-primary)]">
              Legal
            </h2>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link
                  to="/privacy"
                  className="link-underline inline-block text-[var(--text-secondary)] hover:text-[var(--emerald)] dark:hover:text-[#66D1B6] transition-colors"
                >
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link
                  to="/terms"
                  className="link-underline inline-block text-[var(--text-secondary)] hover:text-[var(--emerald)] dark:hover:text-[#66D1B6] transition-colors"
                >
                  Terms of Use
                </Link>
              </li>
              <li>
                <Link
                  to="/admin/login"
                  className="link-underline inline-block text-[var(--text-secondary)] hover:text-[var(--emerald)] dark:hover:text-[#66D1B6] transition-colors"
                >
                  Admin Portal
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-[var(--border-subtle)] pt-6 text-xs text-[var(--text-muted)] sm:flex-row sm:items-center sm:justify-between">
          <p>&copy; {new Date().getFullYear()} JobSentinel AI. Advisory risk signals only — verify employers independently.</p>
          <p className="font-mono text-[11px]">
            Understand the risk. Protect your next move.
          </p>
        </div>
      </div>
    </footer>
  );
}
