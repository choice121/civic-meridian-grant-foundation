/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Toaster } from 'sonner';
import { AppProvider, useApp } from './context/AppContext';
import { PublicLayout } from './components/layout/PublicLayout';
import { HomePage } from './pages/HomePage';
import {
  AboutPage,
  ContactPage,
  EligibilityPage,
  FaqPage,
  HowItWorksPage,
  PolicyPage,
  ProgramPage,
} from './pages/PublicSubpages';
import { ApplyPage } from './pages/ApplyPage';
import { ApplicantPortalPage } from './pages/ApplicantPortalPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';

const POLICY_ROUTES = new Set([
  '/privacy',
  '/terms',
  '/guidelines',
  '/application-info',
  '/accessibility',
  '/support',
]);

function RouteSwitch() {
  const { route, loading, error, refreshSnapshot } = useApp();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAF8F4] flex items-center justify-center p-6">
        <div className="text-center space-y-2">
          <p className="font-serif text-2xl font-medium text-[#14452F]">Civic Meridian</p>
          <p className="text-xs text-[#5C564D]">Loading grant platform...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-[#FAF8F4] flex items-center justify-center p-6">
        <div className="bg-white border border-[#DFD9CE] p-8 max-w-md text-center space-y-4">
          <h1 className="font-serif text-2xl font-medium text-[#1C1A17]">Connection Issue</h1>
          <p className="text-sm text-[#5C564D]">{error}</p>
          <button
            type="button"
            onClick={() => refreshSnapshot()}
            className="px-5 py-2.5 text-sm font-medium bg-[#14452F] text-white cursor-pointer"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  // Dedicated standalone Admin Console shell
  if (route === '/admin') {
    return <AdminDashboardPage />;
  }

  // Dedicated Applicant Portal shell
  if (route === '/portal') {
    return <ApplicantPortalPage />;
  }

  // Public website & 7-step application wrapped in consistent editorial shell
  let content: React.ReactNode;
  if (route === '/about') content = <AboutPage />;
  else if (route === '/program') content = <ProgramPage />;
  else if (route === '/eligibility') content = <EligibilityPage />;
  else if (route === '/how-it-works') content = <HowItWorksPage />;
  else if (route === '/faq') content = <FaqPage />;
  else if (route === '/contact') content = <ContactPage />;
  else if (route === '/apply') content = <ApplyPage />;
  else if (POLICY_ROUTES.has(route)) content = <PolicyPage slug={route.slice(1)} />;
  else content = <HomePage />;

  return <PublicLayout>{content}</PublicLayout>;
}

export default function App() {
  return (
    <AppProvider>
      <RouteSwitch />
      <Toaster position="bottom-right" richColors />
    </AppProvider>
  );
}
