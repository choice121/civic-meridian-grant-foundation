import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Button } from '../ui/Primitives';

const NAV_LINKS = [
  { label: 'Program', path: '/program' },
  { label: 'Eligibility', path: '/eligibility' },
  { label: 'How It Works', path: '/how-it-works' },
  { label: 'FAQ', path: '/faq' },
  { label: 'About', path: '/about' },
];

export function PublicLayout({ children }: { children: React.ReactNode }) {
  const { route, navigate } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (path: string) => {
    setMobileOpen(false);
    navigate(path);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F4] text-[#1C1A17]">
      {/* Strict 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-40 bg-[#FAF8F4]/95 backdrop-blur-sm border-b border-[#DFD9CE]">
        <div className="max-w-[1200px] mx-auto px-5 md:px-8 h-16 md:h-[72px] flex items-center justify-between gap-8">
          {/* Zone 1: Single-line serif wordmark */}
          <button
            type="button"
            onClick={() => handleNav('/')}
            className="font-serif text-xl md:text-[22px] font-semibold tracking-tight text-[#14452F] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Civic Meridian
          </button>

          {/* Zone 2: 5 concise single-line text links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#5C564D]" aria-label="Main Navigation">
            {NAV_LINKS.map((link) => {
              const active = route === link.path;
              return (
                <button
                  key={link.path}
                  type="button"
                  onClick={() => handleNav(link.path)}
                  className={`relative py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'text-[#14452F] font-semibold'
                      : 'hover:text-[#1C1A17]'
                  }`}
                >
                  {link.label}
                  {active && (
                    <span className="absolute left-0 right-0 -bottom-[1px] h-[1.5px] bg-[#14452F]" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action (plus mobile menu icon strictly on <md) */}
          <div className="flex items-center gap-3 shrink-0">
            <Button size="sm" onClick={() => handleNav('/apply')} className="hidden sm:inline-flex">
              Apply Now
            </Button>
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              className="md:hidden p-2 -mr-2 text-[#1C1A17] hover:bg-[#F0ECE3] min-w-[44px] min-h-[44px] flex items-center justify-center cursor-pointer"
              aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile navigation drawer */}
        {mobileOpen && (
          <div className="md:hidden border-t border-[#DFD9CE] bg-[#FAF8F4] px-5 py-5 space-y-4">
            <nav className="flex flex-col space-y-1" aria-label="Mobile Navigation">
              {NAV_LINKS.map((link) => (
                <button
                  key={link.path}
                  type="button"
                  onClick={() => handleNav(link.path)}
                  className={`text-left py-2.5 text-base border-b border-[#DFD9CE]/60 cursor-pointer ${
                    route === link.path ? 'text-[#14452F] font-semibold' : 'text-[#1C1A17]'
                  }`}
                >
                  {link.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => handleNav('/contact')}
                className="text-left py-2.5 text-base border-b border-[#DFD9CE]/60 text-[#1C1A17] cursor-pointer"
              >
                Contact Us
              </button>
              <button
                type="button"
                onClick={() => handleNav('/portal')}
                className="text-left py-2.5 text-base border-b border-[#DFD9CE]/60 text-[#14452F] font-medium cursor-pointer"
              >
                Applicant Portal
              </button>
              <button
                type="button"
                onClick={() => handleNav('/admin')}
                className="text-left py-2.5 text-base text-[#5C564D] cursor-pointer"
              >
                Administration Console
              </button>
            </nav>
            <Button className="w-full" onClick={() => handleNav('/apply')}>
              Apply Now
            </Button>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-[#DFD9CE] bg-[#F0ECE3] text-[#1C1A17]">
        <div className="max-w-[1200px] mx-auto px-5 md:px-8 py-14 md:py-16">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-[#DFD9CE]">
            <div className="md:col-span-4 space-y-4">
              <p className="font-serif text-xl font-semibold text-[#14452F]">
                Civic Meridian Grant Foundation
              </p>
              <p className="text-sm text-[#5C564D] leading-relaxed max-w-sm">
                Operating one dedicated national direct cash grant program ($10,000–$50,000) to help
                individuals across the United States overcome financial hardship and move forward with
                stability.
              </p>
              <p className="text-xs text-[#5C564D] tabular-nums">
                1420 Meridian Plaza, Suite 400 · Washington, DC 20005
                <br />
                (800) 555-0194 · grants@civicmeridian.org
              </p>
            </div>

            <div className="md:col-span-3 space-y-3">
              <p className="text-xs font-semibold tracking-wider text-[#8C6A2E]">Grant Program</p>
              <ul className="space-y-2 text-sm text-[#5C564D]">
                <li>
                  <button type="button" onClick={() => navigate('/program')} className="hover:text-[#14452F] cursor-pointer">
                    Program Overview
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => navigate('/eligibility')} className="hover:text-[#14452F] cursor-pointer">
                    Eligibility Requirements
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => navigate('/how-it-works')} className="hover:text-[#14452F] cursor-pointer">
                    How It Works
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => navigate('/application-info')} className="hover:text-[#14452F] cursor-pointer">
                    Application Information
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => navigate('/guidelines')} className="hover:text-[#14452F] cursor-pointer">
                    Grant Program Guidelines
                  </button>
                </li>
              </ul>
            </div>

            <div className="md:col-span-3 space-y-3">
              <p className="text-xs font-semibold tracking-wider text-[#8C6A2E]">Foundation & Support</p>
              <ul className="space-y-2 text-sm text-[#5C564D]">
                <li>
                  <button type="button" onClick={() => navigate('/about')} className="hover:text-[#14452F] cursor-pointer">
                    About Us
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => navigate('/faq')} className="hover:text-[#14452F] cursor-pointer">
                    Frequently Asked Questions
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => navigate('/contact')} className="hover:text-[#14452F] cursor-pointer">
                    Contact Us
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => navigate('/support')} className="hover:text-[#14452F] cursor-pointer">
                    Contact and Support
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => navigate('/portal')} className="hover:text-[#14452F] font-medium text-[#14452F] cursor-pointer">
                    Applicant Portal
                  </button>
                </li>
              </ul>
            </div>

            <div className="md:col-span-2 space-y-3">
              <p className="text-xs font-semibold tracking-wider text-[#8C6A2E]">Policies</p>
              <ul className="space-y-2 text-sm text-[#5C564D]">
                <li>
                  <button type="button" onClick={() => navigate('/privacy')} className="hover:text-[#14452F] cursor-pointer">
                    Privacy Policy
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => navigate('/terms')} className="hover:text-[#14452F] cursor-pointer">
                    Terms & Conditions
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => navigate('/accessibility')} className="hover:text-[#14452F] cursor-pointer">
                    Accessibility
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => navigate('/admin')} className="hover:text-[#14452F] cursor-pointer">
                    Staff Console
                  </button>
                </li>
              </ul>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-[#5C564D]">
            <p>© {new Date().getFullYear()} Civic Meridian Grant Foundation. All rights reserved.</p>
            <p>Direct cash grants require no repayment and carry zero application fees.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
