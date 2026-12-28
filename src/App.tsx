/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import { ClickEffects } from './components/ClickEffects';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer } from './components/Footer';
import { HeroBanner } from './components/HeroBanner';
import { Navbar } from './components/Navbar';
import { RegistrationView } from './components/RegistrationView';
import { RosterView } from './components/RosterView';
import { TriumphSection } from './components/TriumphSection';
import { AuthProvider, useAuth } from './context/AuthContext';
import {
  approveRegistrationAtomically,
  deleteRegistration,
  deleteRosterEntry,
  fetchPublicRoster,
  fetchRegistrations,
  rejectRegistration,
  submitRegistrationToFirestore,
} from './services/firestoreService';
import {
  PageView,
  PublicRosterEntry,
  RegistrationEntry,
  RosterApprovalInput,
  ScreenshotSubmissionInput,
} from './types';

function getInitialView(): PageView {
  const hash = window.location.hash.replace('#', '').toLowerCase();
  if (hash === 'pejuang' || hash === 'roster') return 'roster';
  if (hash === 'register') return 'register';
  return 'home';
}

function AllianceApp() {
  const { user, authReady, isAdmin } = useAuth();
  const [currentView, setCurrentView] = useState<PageView>(getInitialView);
  const [roster, setRoster] = useState<PublicRosterEntry[]>([]);
  const [registrations, setRegistrations] = useState<RegistrationEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const loadPublicRoster = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const publicEntries = await fetchPublicRoster();
      setRoster(publicEntries);
    } catch {
      setLoadError(
        'Could not load Pejuang from database. Check your internet connection or open this link in Chrome/Safari.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  const loadPrivateRegistrations = useCallback(async () => {
    if (!user) {
      setRegistrations([]);
      return;
    }
    try {
      const regEntries = await fetchRegistrations(isAdmin ? undefined : user.uid);
      setRegistrations(regEntries);
    } catch {
      // Keep public Pejuang list usable even if private registration sync fails on mobile
      setRegistrations([]);
    }
  }, [user, isAdmin]);

  const loadData = useCallback(async () => {
    await Promise.all([loadPublicRoster(), loadPrivateRegistrations()]);
  }, [loadPublicRoster, loadPrivateRegistrations]);

  // Fetch public Pejuang immediately — never block on Auth initialization on iOS/Android
  useEffect(() => {
    void loadPublicRoster();
  }, [loadPublicRoster]);

  useEffect(() => {
    if (!authReady) return;
    void loadPrivateRegistrations();
  }, [authReady, loadPrivateRegistrations]);

  useEffect(() => {
    const onHashChange = () => {
      const next = getInitialView();
      setCurrentView(next);
      if (next === 'roster' || next === 'register') {
        window.scrollTo({ top: 0 });
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const handleNavigate = (view: PageView, sectionId?: string) => {
    setCurrentView(view);

    if (view === 'roster') {
      window.location.hash = 'pejuang';
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (view === 'register') {
      window.location.hash = 'register';
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (sectionId && sectionId !== 'top') {
      window.location.hash = sectionId;
      window.requestAnimationFrame(() => {
        window.setTimeout(() => {
          document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
        }, 40);
      });
    } else {
      window.location.hash = 'top';
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleSubmitRegistration = async (input: ScreenshotSubmissionInput) => {
    if (!user) throw new Error('Sign in required');
    await submitRegistrationToFirestore(input, user.uid);
    setToast('Account screenshot submitted for officer review.');
    await loadData();
  };

  const handleApproveEntry = async (
    entry: RegistrationEntry,
    verified: RosterApprovalInput,
  ) => {
    await approveRegistrationAtomically(entry, verified);
    setToast(`${verified.inGameName.trim()} approved and added to the Pejuang list.`);
    await loadData();
  };

  const handleRejectEntry = async (id: string) => {
    await rejectRegistration(id);
    setToast('Registration marked as rejected.');
    await loadData();
  };

  const handleDeleteRegistration = async (id: string) => {
    await deleteRegistration(id);
    setToast('Registration deleted.');
    await loadData();
  };

  const handleDeleteRosterEntry = async (id: string) => {
    await deleteRosterEntry(id);
    setToast('Pejuang removed.');
    await loadData();
  };

  return (
    <div className="min-h-screen bg-[#0a0908] text-[#f5f0e6]">
      <ClickEffects />
      <Navbar currentView={currentView} onNavigate={handleNavigate} />

      <HeroBanner
        compact={currentView !== 'home'}
        onRegisterClick={currentView === 'home' ? () => handleNavigate('register') : undefined}
        onRosterClick={currentView === 'home' ? () => handleNavigate('roster') : undefined}
      />

      <div key={currentView} className="view-enter">
        {currentView === 'home' && <TriumphSection />}

        {currentView === 'roster' && (
          <RosterView
            roster={roster}
            registrations={registrations}
            loading={loading}
            loadError={loadError}
            onRetry={() => void loadPublicRoster()}
            onApproveEntry={handleApproveEntry}
            onRejectEntry={handleRejectEntry}
            onDeleteRegistration={handleDeleteRegistration}
            onDeleteRosterEntry={handleDeleteRosterEntry}
            onGoToRegister={() => handleNavigate('register')}
          />
        )}

        {currentView === 'register' && (
          <RegistrationView
            onSubmitRegistration={handleSubmitRegistration}
            onGoToRoster={() => handleNavigate('roster')}
          />
        )}
      </div>

      <Footer />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 rounded-md border border-[#e8be5a]/70 bg-[#171410] px-4 py-3 text-sm font-medium text-[#f5f0e6] shadow-xl"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <AllianceApp />
      </AuthProvider>
    </ErrorBoundary>
  );
}
