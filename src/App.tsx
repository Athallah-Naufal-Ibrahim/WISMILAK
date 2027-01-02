/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { ClickEffects } from './components/ClickEffects';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer } from './components/Footer';
import { HeroBanner } from './components/HeroBanner';
import { Navbar } from './components/Navbar';
import { RegistrationView } from './components/RegistrationView';
import { RosterView } from './components/RosterView';
import { TriumphSection } from './components/TriumphSection';
import { AuthProvider, useAuth } from './context/AuthContext';
import { isQuotaExceededError } from './firebase';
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
import {
  isRosterCacheFresh,
  readRosterCache,
  removeRosterCacheEntry,
  writeRosterCache,
} from './utils/rosterCache';

function getInitialView(): PageView {
  const hash = window.location.hash.replace('#', '').toLowerCase();
  if (hash === 'pejuang' || hash === 'roster') return 'roster';
  if (hash === 'register') return 'register';
  return 'home';
}

function AllianceApp() {
  const { user, authReady, isAdmin } = useAuth();
  const [currentView, setCurrentView] = useState<PageView>(getInitialView);
  const [roster, setRoster] = useState<PublicRosterEntry[]>(() => readRosterCache()?.entries ?? []);
  const [registrations, setRegistrations] = useState<RegistrationEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const rosterFetchedRef = useRef(false);
  const registrationsKeyRef = useRef<string | null>(null);

  const loadPublicRoster = useCallback(async (forceRefresh = false) => {
    const cached = readRosterCache();
    if (!forceRefresh && isRosterCacheFresh(cached)) {
      setRoster(cached!.entries);
      setLoadError(null);
      setLoading(false);
      rosterFetchedRef.current = true;
      return;
    }

    if (cached && cached.entries.length > 0) {
      setRoster(cached.entries);
    }
    setLoading(cached ? cached.entries.length === 0 : true);
    setLoadError(null);
    try {
      const publicEntries = await fetchPublicRoster();
      setRoster(publicEntries);
      writeRosterCache(publicEntries);
      rosterFetchedRef.current = true;
    } catch (error) {
      if (isQuotaExceededError(error)) {
        setLoadError(
          cached && cached.entries.length > 0
            ? 'Daily database read quota is full. Showing last saved Pejuang list until the daily reset.'
            : 'Daily database read quota is full. Please try again after the daily reset.',
        );
      } else {
        setLoadError(
          cached && cached.entries.length > 0
            ? 'Could not refresh Pejuang list right now. Showing last saved data.'
            : 'Could not load Pejuang from database. Check your internet connection or open this link in Chrome/Safari.',
        );
      }
    } finally {
      setLoading(false);
    }
  }, []);

  const loadPrivateRegistrations = useCallback(
    async (forceRefresh = false) => {
      if (!user) {
        setRegistrations([]);
        registrationsKeyRef.current = null;
        return;
      }
      const key = `${user.uid}:${isAdmin ? 'admin' : 'member'}`;
      if (!forceRefresh && registrationsKeyRef.current === key) {
        return;
      }
      try {
        const regEntries = await fetchRegistrations(isAdmin ? undefined : user.uid);
        setRegistrations(regEntries);
        registrationsKeyRef.current = key;
      } catch {
        // Keep public Pejuang list usable even if private registration sync fails
        setRegistrations([]);
      }
    },
    [user, isAdmin],
  );

  // Save Firestore quota: only fetch public Pejuang when the user actually opens the Pejuang view
  useEffect(() => {
    if (currentView !== 'roster') return;
    if (rosterFetchedRef.current) return;
    void loadPublicRoster(false);
  }, [currentView, loadPublicRoster]);

  // Only fetch private registrations when viewing the Pejuang tab as a signed-in user
  useEffect(() => {
    if (currentView !== 'roster' || !authReady) return;
    void loadPrivateRegistrations(false);
  }, [currentView, authReady, loadPrivateRegistrations]);

  // Clear stale private registration state on sign-out
  useEffect(() => {
    if (!authReady || user) return;
    setRegistrations([]);
    registrationsKeyRef.current = null;
  }, [authReady, user]);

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
    // Invalidate private registration cache so My Submissions / Pending refreshes on visit
    registrationsKeyRef.current = null;
    setToast('Account screenshot submitted for officer review.');
  };

  const handleApproveEntry = async (
    entry: RegistrationEntry,
    verified: RosterApprovalInput,
  ) => {
    await approveRegistrationAtomically(entry, verified);
    setToast(`${verified.inGameName.trim()} approved and added to the Pejuang list.`);
    await Promise.all([loadPublicRoster(true), loadPrivateRegistrations(true)]);
  };

  const handleRejectEntry = async (id: string) => {
    await rejectRegistration(id);
    setToast('Registration marked as rejected.');
    setRegistrations((prev) =>
      prev.map((item) => (item.id === id ? { ...item, status: 'rejected' } : item)),
    );
  };

  const handleDeleteRegistration = async (id: string) => {
    await deleteRegistration(id);
    setToast('Registration deleted.');
    setRegistrations((prev) => prev.filter((item) => item.id !== id));
  };

  const handleDeleteRosterEntry = async (id: string) => {
    await deleteRosterEntry(id);
    setToast('Pejuang removed.');
    removeRosterCacheEntry(id);
    setRoster((prev) => prev.filter((item) => item.id !== id));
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
            onRetry={() => void loadPublicRoster(true)}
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
