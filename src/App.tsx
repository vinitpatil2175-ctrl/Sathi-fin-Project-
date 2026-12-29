import { useState, useEffect, useMemo, useCallback } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  BookOpen,
  FileSearch,
  Globe,
  Home,
  Landmark,
  LogOut,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HomeView } from './components/HomeView';
import { LoanLensView } from './components/LoanLensView';
import { LoginView } from './components/LoginView';
import { ScamGuardView } from './components/ScamGuardView';
import { SchemesView } from './components/SchemesView';
import { TrustModal } from './components/TrustModal';
import { VoiceLedgerView } from './components/VoiceLedgerView';
import { LANGUAGES } from './config/appConfig';
import { auth, googleProvider, isFirebaseConfigured, testConnection } from './firebase';
import { computeLedgerMetrics } from './lib/financialMath';
import { getCopy } from './lib/i18n';
import { stopSpeaking } from './lib/speech';
import {
  addLedgerEntryRecord,
  addScanSummaryRecord,
  defaultProfile,
  deleteLedgerEntryRecord,
  loadUserData,
  saveUserProfile,
  toggleSavedSchemeRecord,
} from './lib/storage';
import type {
  AppTab,
  LanguageCode,
  LedgerEntry,
  SavedScheme,
  ScanSummary,
  UserProfile,
} from './types/app';

const DEMO_UID = 'demo_guest_citizen';

export default function App() {
  const [authReady, setAuthReady] = useState(!isFirebaseConfigured);
  const [user, setUser] = useState<User | null>(null);
  const [isDemo, setIsDemo] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [prefill, setPrefill] = useState<{ tab: AppTab; text: string } | null>(null);
  const [trustModalOpen, setTrustModalOpen] = useState(false);
  const [dataLoading, setDataLoading] = useState(false);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);

  const [language, setLanguage] = useState<LanguageCode>('en');
  const [profile, setProfile] = useState<UserProfile>(defaultProfile(DEMO_UID, 'Citizen', 'en'));
  const [ledger, setLedger] = useState<LedgerEntry[]>([]);
  const [scans, setScans] = useState<ScanSummary[]>([]);
  const [schemes, setSchemes] = useState<SavedScheme[]>([]);

  const copy = useMemo(() => getCopy(language), [language]);
  const ledgerMetrics = useMemo(() => computeLedgerMetrics(ledger), [ledger]);

  const activeUid = user?.uid || (isDemo ? DEMO_UID : null);
  const displayName =
    user?.displayName || profile.displayName || (isDemo ? 'Guest Citizen' : 'Citizen');

  // Startup connectivity check + auth listener
  useEffect(() => {
    void testConnection();
    if (!auth) {
      setAuthReady(true);
      return;
    }
    const unsubscribe = onAuthStateChanged(auth, (fbUser) => {
      setUser(fbUser);
      if (fbUser) {
        setIsDemo(false);
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  // Load user records keyed to active UID
  useEffect(() => {
    if (!authReady || !activeUid) return;
    let cancelled = false;
    setDataLoading(true);
    setSyncNotice(null);

    loadUserData(activeUid, user?.displayName || 'Guest Citizen', isDemo || !user)
      .then((res) => {
        if (cancelled) return;
        setProfile(res.profile);
        setLanguage(res.profile.language || 'en');
        setLedger(res.ledger);
        setScans(res.scans);
        setSchemes(res.schemes);
      })
      .catch((err) => {
        console.error('Data sync fallback:', err);
        if (!cancelled) {
          setSyncNotice('Running with local device memory while cloud sync reconnects.');
          // Graceful local fallback for the user session
          setProfile(defaultProfile(activeUid, user?.displayName || 'Guest Citizen', language));
        }
      })
      .finally(() => {
        if (!cancelled) setDataLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [authReady, activeUid, isDemo, user]);

  const handleGoogleSignIn = async () => {
    if (!auth) {
      setAuthError('Google Sign-In is unavailable right now. Please use Demo Mode.');
      return;
    }
    setAuthError(null);
    setAuthLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
      setIsDemo(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('popup-closed-by-user')) {
        setAuthError('Sign-in popup was closed. Tap again or try Demo Mode.');
      } else {
        setAuthError('Could not complete Google Sign-In right now. You can use Demo Mode anytime.');
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    stopSpeaking();
    setActiveTab('home');
    if (user && auth) {
      await signOut(auth);
    }
    setUser(null);
    setIsDemo(false);
    setLedger([]);
    setScans([]);
    setSchemes([]);
  };

  const handleLanguageChange = useCallback(
    async (nextLang: LanguageCode) => {
      stopSpeaking();
      setLanguage(nextLang);
      const nextProfile: UserProfile = { ...profile, language: nextLang };
      setProfile(nextProfile);
      if (activeUid) {
        try {
          await saveUserProfile(activeUid, nextProfile, isDemo || !user);
        } catch (err) {
          console.error('Failed saving language pref:', err);
        }
      }
    },
    [activeUid, isDemo, profile, user],
  );

  const handleSaveProfile = useCallback(
    async (next: UserProfile) => {
      setProfile(next);
      if (activeUid) {
        await saveUserProfile(activeUid, next, isDemo || !user);
      }
    },
    [activeUid, isDemo, user],
  );

  const handleSaveTrustedContact = useCallback(
    async (name: string, phone: string) => {
      const next = {
        ...profile,
        trustedContactName: name,
        trustedContactPhone: phone,
      };
      await handleSaveProfile(next);
    },
    [handleSaveProfile, profile],
  );

  const handleAddLedgerEntries = useCallback(
    async (items: Omit<LedgerEntry, 'id' | 'ownerId'>[]) => {
      if (!activeUid) return;
      let running = [...ledger];
      for (const item of items) {
        const created = await addLedgerEntryRecord(activeUid, item, running, isDemo || !user);
        running = [created, ...running];
      }
      setLedger(running);
    },
    [activeUid, isDemo, ledger, user],
  );

  const handleDeleteLedgerEntry = useCallback(
    async (id: string) => {
      if (!activeUid) return;
      await deleteLedgerEntryRecord(activeUid, id, ledger, isDemo || !user);
      setLedger((prev) => prev.filter((item) => item.id !== id));
    },
    [activeUid, isDemo, ledger, user],
  );

  const handleSaveScan = useCallback(
    async (scan: Omit<ScanSummary, 'id' | 'ownerId'>) => {
      if (!activeUid) return;
      const created = await addScanSummaryRecord(activeUid, scan, scans, isDemo || !user);
      setScans((prev) => [created, ...prev].slice(0, 30));
    },
    [activeUid, isDemo, scans, user],
  );

  const handleToggleSaveScheme = useCallback(
    async (code: string, title: string, status: SavedScheme['status']) => {
      if (!activeUid) return;
      const next = await toggleSavedSchemeRecord(
        activeUid,
        code,
        title,
        status,
        schemes,
        isDemo || !user,
      );
      setSchemes(next);
    },
    [activeUid, isDemo, schemes, user],
  );

  const handleNavigate = useCallback((tab: AppTab, prefillText?: string) => {
    stopSpeaking();
    setActiveTab(tab);
    if (prefillText) {
      setPrefill({ tab, text: prefillText });
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="text-sm font-medium text-slate-600">Loading Sathi-Fin…</div>
      </div>
    );
  }

  if (!user && !isDemo) {
    return (
      <ErrorBoundary>
        <LoginView
          language={language}
          onLanguageChange={(l) => setLanguage(l)}
          onGoogleSignIn={() => void handleGoogleSignIn()}
          onStartDemo={() => setIsDemo(true)}
          authLoading={authLoading}
          authError={authError}
        />
      </ErrorBoundary>
    );
  }

  const navItems: { id: AppTab; label: string; icon: typeof Home }[] = [
    { id: 'home', label: copy.nav.home, icon: Home },
    { id: 'loan', label: copy.nav.loan, icon: FileSearch },
    { id: 'scam', label: copy.nav.scam, icon: ShieldAlert },
    { id: 'ledger', label: copy.nav.ledger, icon: BookOpen },
    { id: 'schemes', label: copy.nav.schemes, icon: Landmark },
  ];

  const userInitial = (displayName || 'C').charAt(0).toUpperCase();

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col md:flex-row">
        {/* Desktop Left Sidebar */}
        <aside className="hidden md:flex md:flex-col md:w-64 md:fixed md:inset-y-0 bg-white border-r border-slate-200 z-30 no-print">
          <div className="px-6 py-5 border-b border-slate-100">
            <div className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap">
              {copy.brandTitle}
            </div>
            <p className="text-xs text-slate-500 mt-0.5 truncate">{copy.brandSubtitle}</p>
          </div>

          <nav className="flex-1 p-3 space-y-1" aria-label="Main navigation">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavigate(item.id)}
                  className={`w-full min-h-[46px] px-3.5 py-2.5 rounded-xl flex items-center gap-3 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'bg-emerald-50 text-emerald-800 font-semibold'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <Icon className={`w-5 h-5 shrink-0 ${isActive ? 'text-emerald-700' : 'text-slate-400'}`} />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="p-3 border-t border-slate-100 space-y-2">
            <button
              type="button"
              onClick={() => setTrustModalOpen(true)}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-medium text-emerald-800 bg-emerald-50/70 hover:bg-emerald-50 flex items-center gap-2.5 transition-colors cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span className="truncate">{copy.trustButton}</span>
            </button>

            <div className="flex items-center justify-between gap-2 px-2 py-2">
              <div className="flex items-center gap-2.5 min-w-0">
                {user?.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={displayName}
                    referrerPolicy="no-referrer"
                    className="w-8 h-8 rounded-full object-cover shrink-0 border border-slate-200"
                  />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-slate-900 text-white text-xs font-semibold flex items-center justify-center shrink-0">
                    {userInitial}
                  </div>
                )}
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-slate-900 truncate">{displayName}</div>
                  <div className="text-[11px] text-slate-500 truncate">
                    {isDemo ? copy.demoTag : 'Google Account'}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void handleSignOut()}
                aria-label={copy.signOut}
                title={copy.signOut}
                className="min-h-[38px] min-w-[38px] rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer shrink-0"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </aside>

        {/* Main Column */}
        <div className="flex-1 md:pl-64 flex flex-col min-h-screen">
          {/* Top Bar (3 clean zones: Brand/Context | Language | Trust/Auth on mobile) */}
          <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200 h-14 px-4 sm:px-6 flex items-center justify-between gap-4 no-print">
            <div className="flex items-center gap-2 min-w-0">
              <span className="md:hidden text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
                {copy.brandTitle}
              </span>
              <span className="hidden md:inline text-sm font-medium text-slate-600 whitespace-nowrap truncate">
                {copy.nav[activeTab]}
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <label className="relative inline-flex items-center">
                <Globe className="w-4 h-4 text-emerald-700 absolute left-2.5 pointer-events-none" />
                <select
                  aria-label="Select language"
                  value={language}
                  onChange={(e) => void handleLanguageChange(e.target.value as LanguageCode)}
                  className="min-h-[38px] pl-8 pr-3 rounded-lg bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-600 cursor-pointer"
                >
                  {LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.nativeLabel}
                    </option>
                  ))}
                </select>
              </label>

              <button
                type="button"
                onClick={() => setTrustModalOpen(true)}
                aria-label={copy.trustButton}
                className="md:hidden min-h-[38px] min-w-[38px] rounded-lg bg-emerald-50 text-emerald-800 flex items-center justify-center cursor-pointer shrink-0"
              >
                <ShieldCheck className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => void handleSignOut()}
                aria-label={copy.signOut}
                className="md:hidden min-h-[38px] min-w-[38px] rounded-lg text-slate-600 hover:bg-slate-100 flex items-center justify-center cursor-pointer shrink-0"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </header>

          {/* Main Scrollable Content */}
          <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 md:pb-10">
            {syncNotice && (
              <div className="mb-4 rounded-xl bg-amber-50 border border-amber-200 px-4 py-2.5 text-xs text-amber-900 no-print">
                {syncNotice}
              </div>
            )}

            {dataLoading ? (
              <div className="space-y-4 animate-pulse">
                <div className="h-10 bg-slate-200/70 rounded-xl w-2/3" />
                <div className="h-44 bg-slate-200/70 rounded-2xl w-full" />
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="h-24 bg-slate-200/70 rounded-2xl" />
                  <div className="h-24 bg-slate-200/70 rounded-2xl" />
                  <div className="h-24 bg-slate-200/70 rounded-2xl" />
                  <div className="h-24 bg-slate-200/70 rounded-2xl" />
                </div>
              </div>
            ) : (
              <>
                {activeTab === 'home' && (
                  <HomeView
                    userName={displayName}
                    language={language}
                    copy={copy}
                    ledgerMetrics={ledgerMetrics}
                    scans={scans}
                    savedSchemesCount={schemes.length}
                    onNavigate={handleNavigate}
                  />
                )}
                {activeTab === 'loan' && (
                  <LoanLensView
                    language={language}
                    copy={copy}
                    prefillText={prefill?.tab === 'loan' ? prefill.text : undefined}
                    onClearPrefill={() => setPrefill(null)}
                    trustedContactName={profile.trustedContactName}
                    trustedContactPhone={profile.trustedContactPhone}
                    onOpenTrustSettings={() => setTrustModalOpen(true)}
                    onSaveScan={handleSaveScan}
                  />
                )}
                {activeTab === 'scam' && (
                  <ScamGuardView
                    language={language}
                    copy={copy}
                    prefillText={prefill?.tab === 'scam' ? prefill.text : undefined}
                    onClearPrefill={() => setPrefill(null)}
                    trustedContactName={profile.trustedContactName}
                    trustedContactPhone={profile.trustedContactPhone}
                    onOpenTrustSettings={() => setTrustModalOpen(true)}
                    onSaveScan={handleSaveScan}
                  />
                )}
                {activeTab === 'ledger' && (
                  <VoiceLedgerView
                    userName={displayName}
                    language={language}
                    copy={copy}
                    prefillText={prefill?.tab === 'ledger' ? prefill.text : undefined}
                    onClearPrefill={() => setPrefill(null)}
                    entries={ledger}
                    metrics={ledgerMetrics}
                    onAddEntries={handleAddLedgerEntries}
                    onDeleteEntry={handleDeleteLedgerEntry}
                  />
                )}
                {activeTab === 'schemes' && (
                  <SchemesView
                    language={language}
                    copy={copy}
                    profile={profile}
                    savedSchemes={schemes}
                    onSaveProfile={handleSaveProfile}
                    onToggleSaveScheme={handleToggleSaveScheme}
                    onOpenTrustSettings={() => setTrustModalOpen(true)}
                  />
                )}
              </>
            )}
          </main>

          {/* Mobile Fixed Bottom Navigation Bar (5 Tabs) */}
          <nav
            aria-label="Mobile navigation"
            className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 grid grid-cols-5 h-16 pb-safe no-print"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavigate(item.id)}
                  className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] transition-colors cursor-pointer ${
                    isActive ? 'text-emerald-700' : 'text-slate-500'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  <span className="text-[10px] font-medium truncate max-w-[68px]">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <TrustModal
          open={trustModalOpen}
          onClose={() => setTrustModalOpen(false)}
          profile={profile}
          onSaveTrustedContact={handleSaveTrustedContact}
        />
      </div>
    </ErrorBoundary>
  );
}
