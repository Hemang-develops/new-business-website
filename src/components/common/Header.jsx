import { Link } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { useState } from 'react';

// simple header with storefront links

export function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  // no global state used for nav

  return (
    <header className="sticky top-0 z-50 bg-[var(--site-surface)] border-b border-[var(--site-border)]">
      <nav className="container-custom flex items-center justify-between h-16">
        {/* Logo */}
        <Link to="/" className="text-2xl font-bold text-gradient">
          Spiritual Coaching
        </Link>

        {/* Desktop Navigation */}
        <div className="hidden md:flex items-center gap-8">
          <Link
            to="/#programs"
            className="hover:text-[var(--site-brand-secondary-text)] transition-colors text-[var(--site-text)]"
          >
            Offerings
          </Link>
          <a
            href="mailto:highfrequencies11@gmail.com"
            className="hover:text-[var(--site-brand-secondary-text)] transition-colors text-[var(--site-text)]"
          >
            Contact
          </a>
        </div>

        {/* Right Side - mobile menu toggle */}
        <div className="flex items-center gap-4">
          {/* Mobile Menu Button */}
          <button
            className="md:hidden p-2 hover:bg-[var(--site-surface)] rounded-lg"
            onClick={() => setMenuOpen(!menuOpen)}
          >
            {menuOpen ? (
              <X className="w-6 h-6" />
            ) : (
              <Menu className="w-6 h-6" />
            )}
          </button>
        </div>
      </nav>

      {/* Mobile Menu */}
      {menuOpen && (
        <div className="md:hidden border-t border-[var(--site-border)] bg-[var(--site-surface)]">
          <div className="container-custom py-4 flex flex-col gap-4">
            <Link
              to="/"
              className="text-[var(--site-text)] hover:text-[var(--site-brand-secondary-text)]"
              onClick={() => setMenuOpen(false)}
            >
              Home
            </Link>
            <Link
              to="/#programs"
              className="text-[var(--site-text)] hover:text-[var(--site-brand-secondary-text)]"
              onClick={() => setMenuOpen(false)}
            >
              Offerings
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
