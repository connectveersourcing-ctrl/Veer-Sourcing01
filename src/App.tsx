import { useEffect, useState } from 'react';
import { MessageCircle } from 'lucide-react';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { AboutSection } from './components/AboutSection';
import { CategoriesSection } from './components/CategoriesSection';
import { RequirementBuilder, SubmittedRequirementInfo } from './components/RequirementBuilder';
import { ProcessAndWhy } from './components/ProcessAndWhy';
import { ProjectsSection } from './components/ProjectsSection';
import { FaqAndContact } from './components/FaqAndContact';
import { Footer } from './components/Footer';
import { SupplierModal } from './components/SupplierModal';
import { WhatsAppGateModal } from './components/WhatsAppGateModal';
import { LegalPageModal } from './components/LegalPageModal';
import { AdminView } from './components/AdminView';
import { DashboardView } from './components/DashboardView';
import { ProjectItem, SiteConfig } from './data/sourcingData';
import {
  fetchLiveSiteContent,
  getProjects,
  getSiteConfig,
  registerWebMCPTool,
  SITE_CONTENT_EVENT,
} from './utils/leadStore';

type AppRoute = 'site' | 'admin' | 'dashboard';

function getRouteFromLocation(): AppRoute {
  const params = new URLSearchParams(window.location.search);
  const v = params.get('view') || window.location.hash.replace(/^#\/?/, '');
  if (v === 'admin') return 'admin';
  if (v === 'dashboard') return 'dashboard';
  return 'site';
}

export default function App() {
  const [route, setRoute] = useState<AppRoute>(() =>
    typeof window !== 'undefined' ? getRouteFromLocation() : 'site'
  );
  const [config, setConfig] = useState<SiteConfig>(() => getSiteConfig());
  const [projects, setProjects] = useState<ProjectItem[]>(() => getProjects());

  const [preselectedCategoryId, setPreselectedCategoryId] = useState<string | null>(null);
  const [supplierOpen, setSupplierOpen] = useState(false);
  const [waGate, setWaGate] = useState<{ open: boolean; category: string }>({
    open: false,
    category: '',
  });
  const [lastSubmittedLead, setLastSubmittedLead] = useState<SubmittedRequirementInfo | null>(null);
  const [legalPage, setLegalPage] = useState<'about' | 'privacy' | 'terms' | null>(null);

  useEffect(() => {
    registerWebMCPTool();
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }
    const syncFromStore = () => {
      setConfig(getSiteConfig());
      setProjects(getProjects());
    };
    const onHash = () => setRoute(getRouteFromLocation());
    window.addEventListener('hashchange', onHash);
    window.addEventListener('popstate', onHash);
    window.addEventListener('storage', syncFromStore);
    window.addEventListener(SITE_CONTENT_EVENT, syncFromStore);

    // Pull latest published content from Google Sheet so admin edits appear live for every visitor
    fetchLiveSiteContent().then((res) => {
      if (res.config) setConfig(res.config);
      if (res.projects) setProjects(res.projects);
    });

    return () => {
      window.removeEventListener('hashchange', onHash);
      window.removeEventListener('popstate', onHash);
      window.removeEventListener('storage', syncFromStore);
      window.removeEventListener(SITE_CONTENT_EVENT, syncFromStore);
    };
  }, []);

  const navigate = (next: AppRoute) => {
    setRoute(next);
    window.location.hash = next === 'site' ? '' : `#/${next}`;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const scrollToBuilder = (categoryId?: string) => {
    if (categoryId) setPreselectedCategoryId(categoryId);
    const el = document.querySelector('#builder');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  if (route === 'admin') {
    return (
      <AdminView
        config={config}
        projects={projects}
        onConfigChange={setConfig}
        onProjectsChange={setProjects}
        onGoHome={() => navigate('site')}
        onGoDashboard={() => navigate('dashboard')}
      />
    );
  }

  if (route === 'dashboard') {
    return (
      <DashboardView
        config={config}
        onGoHome={() => navigate('site')}
        onGoAdmin={() => navigate('admin')}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <Header
        onSendRequirement={() => scrollToBuilder()}
        onBecomeSupplier={() => setSupplierOpen(true)}
      />

      <main>
        <Hero
          config={config}
          onSendRequirement={() => scrollToBuilder()}
          onBecomeSupplier={() => setSupplierOpen(true)}
        />

        <AboutSection config={config} />

        <CategoriesSection onSourceCategory={(id) => scrollToBuilder(id)} />

        <RequirementBuilder
          config={config}
          preselectedCategoryId={preselectedCategoryId}
          onOpenWhatsAppGate={(catName) => setWaGate({ open: true, category: catName })}
          onRequirementSubmitted={(info) => setLastSubmittedLead(info)}
        />

        <ProcessAndWhy />

        <ProjectsSection
          projects={projects}
          onBecomeSupplier={() => setSupplierOpen(true)}
        />

        <FaqAndContact
          config={config}
          onOpenWhatsAppGate={(catName) => setWaGate({ open: true, category: catName })}
          onSendRequirement={() => scrollToBuilder()}
        />
      </main>

      <Footer
        config={config}
        onOpenLegal={(page) => setLegalPage(page)}
        onOpenCategory={(id) => scrollToBuilder(id)}
        onOpenAdmin={() => navigate('admin')}
        onOpenDashboard={() => navigate('dashboard')}
      />

      {/* Floating WhatsApp button with gentle pulse above safe area */}
      <button
        type="button"
        onClick={() => setWaGate({ open: true, category: '' })}
        aria-label="Contact Veersourcing on WhatsApp"
        className="fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] right-5 z-40 inline-flex h-14 w-14 items-center justify-center rounded-full bg-[var(--accent)] text-[var(--accent-ink)] shadow-[0_12px_28px_-6px_rgba(28,179,164,0.65)] transition-transform duration-150 hover:scale-105 active:scale-95"
      >
        <span
          aria-hidden="true"
          className="wa-pulse-ring pointer-events-none absolute inset-0 rounded-full border-2 border-[var(--accent)]"
        />
        <MessageCircle className="h-6 w-6" aria-hidden="true" />
      </button>

      {/* Dialogs */}
      <SupplierModal
        open={supplierOpen}
        onClose={() => setSupplierOpen(false)}
        onOpenPrivacy={() => {
          setSupplierOpen(false);
          setLegalPage('privacy');
        }}
      />

      <WhatsAppGateModal
        open={waGate.open}
        categoryContext={waGate.category}
        config={config}
        prefilledLead={lastSubmittedLead}
        onClose={() => setWaGate({ open: false, category: '' })}
      />

      <LegalPageModal
        page={legalPage}
        config={config}
        onClose={() => setLegalPage(null)}
      />
    </div>
  );
}
