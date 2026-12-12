import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendEmailVerification,
  User,
} from 'firebase/auth';
import {
  Building2,
  GitCompareArrows,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { auth, googleProvider } from './lib/firebase';
import {
  createActivityLog,
  createConnectionRequestDoc,
  deletePendingConnectionRequest,
  fetchActivityLogs,
  fetchMyCompany,
  fetchPublicCompanies,
  sanitizeId,
  saveMyCompany,
  subscribeConnectionRequests,
  updateConnectionRequestStatus,
  upsertUserAccount,
} from './lib/firestoreService';
import {
  DEMO_COMPANIES,
  INITIAL_DEMO_ACTIVITIES,
  INITIAL_DEMO_REQUESTS,
  SHARMA_FOODS_ID,
} from './data/demoCompanies';
import {
  computeOpportunitiesForCompany,
  computeSupplierMatches,
} from './shared/matchingEngine';
import {
  ActivityLog,
  CompanyProfile,
  ConnectionRequest,
  MatchResult,
  StructuredRequirement,
} from './types/coredealing';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LandingPage } from './components/LandingPage';
import { AuthViews, RegistrationFormData } from './components/AuthViews';
import { DashboardView } from './components/DashboardView';
import { MatchesExplorer } from './components/MatchesExplorer';
import { SmartRequirementExtractor } from './components/SmartRequirementExtractor';
import { ConnectionsView } from './components/ConnectionsView';
import { CompanyProfileView } from './components/CompanyProfileView';
import { ConnectModal } from './components/ConnectModal';
import { CoredealingBrand } from './components/CoredealingLogo';
import { CoredealingAssistant } from './components/CoredealingAssistant';

type AppScreen = 'landing' | 'login' | 'register' | 'workspace';
type WorkspaceTab = 'dashboard' | 'matches' | 'opportunities' | 'extractor' | 'connections' | 'profile';

const DEMO_STORAGE_KEY = 'coredealing_demo_state_v1';
const LOCAL_REGISTERED_STORAGE_KEY = 'coredealing_local_registered_v1';

interface DemoPersistedState {
  sharmaCompany: CompanyProfile;
  requests: ConnectionRequest[];
  activities: ActivityLog[];
}

interface LocalRegisteredPersistedState {
  company: CompanyProfile;
  requests: ConnectionRequest[];
  activities: ActivityLog[];
  isOnboarding: boolean;
}

function loadDemoState(): DemoPersistedState {
  const defaultSharma = DEMO_COMPANIES.find((c) => c.id === SHARMA_FOODS_ID) || DEMO_COMPANIES[0];
  try {
    const raw = localStorage.getItem(DEMO_STORAGE_KEY);
    if (!raw) {
      return {
        sharmaCompany: defaultSharma,
        requests: INITIAL_DEMO_REQUESTS,
        activities: INITIAL_DEMO_ACTIVITIES,
      };
    }
    const parsed = JSON.parse(raw) as Partial<DemoPersistedState>;
    return {
      sharmaCompany: parsed.sharmaCompany?.id ? parsed.sharmaCompany : defaultSharma,
      requests: Array.isArray(parsed.requests) ? parsed.requests : INITIAL_DEMO_REQUESTS,
      activities: Array.isArray(parsed.activities) ? parsed.activities : INITIAL_DEMO_ACTIVITIES,
    };
  } catch {
    return {
      sharmaCompany: defaultSharma,
      requests: INITIAL_DEMO_REQUESTS,
      activities: INITIAL_DEMO_ACTIVITIES,
    };
  }
}

function loadLocalRegisteredState(): LocalRegisteredPersistedState | null {
  try {
    const raw = localStorage.getItem(LOCAL_REGISTERED_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LocalRegisteredPersistedState>;
    if (!parsed.company?.id) return null;
    return {
      company: parsed.company,
      requests: Array.isArray(parsed.requests) ? parsed.requests : [],
      activities: Array.isArray(parsed.activities) ? parsed.activities : [],
      isOnboarding: Boolean(parsed.isOnboarding),
    };
  } catch {
    return null;
  }
}

function createDraftCompany(
  uid: string,
  draft?: Partial<RegistrationFormData>,
  fallbackName?: string | null
): CompanyProfile {
  const city = draft?.city?.trim() || 'Bhopal';
  const state = draft?.state?.trim() || 'Madhya Pradesh';
  const companyName = draft?.companyName?.trim() || (fallbackName ? `${fallbackName} Enterprises` : 'My B2B Company');
  const industry = draft?.industry || 'Food Manufacturing';
  return {
    id: sanitizeId(`comp_${uid}`),
    ownerId: uid,
    name: companyName,
    representativeName: draft?.representativeName?.trim() || fallbackName || 'Business Representative',
    description: `${companyName} is a ${industry.toLowerCase()} business based in ${city}, ${state}, connecting with verified B2B suppliers, buyers, and collaboration partners on Coredealing.`,
    industry,
    city,
    state,
    companySize: '11-50',
    businessRoles: ['Buyer', 'Seller'],
    offerings: [`${industry} services`],
    capabilities: ['Quality-assured B2B fulfillment', 'Regional delivery support'],
    requirementSummary: '',
    requiredProduct: '',
    requiredIndustry: '',
    requiredQuantity: 0,
    requiredQuantityUnit: 'units/month',
    requiredDeliveryRegion: state,
    requiredCertifications: [],
    requiredBudgetLabel: '',
    moq: 1000,
    moqUnit: 'units/order',
    budgetMinInr: 100000,
    budgetMaxInr: 500000,
    regionsServed: [state],
    certifications: ['ISO 9001'],
    isPublicDirectory: true,
    isDemo: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

function CoredealingApp() {
  const [screen, setScreen] = useState<AppScreen>('landing');
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('dashboard');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  // Auth & Session Mode
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [sessionMode, setSessionMode] = useState<'none' | 'demo' | 'firebase' | 'local-registered'>('none');
  const [pendingRegDraft, setPendingRegDraft] = useState<Partial<RegistrationFormData> | null>(null);
  const [isOnboarding, setIsOnboarding] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  // Workspace Data
  const [myCompany, setMyCompany] = useState<CompanyProfile | null>(null);
  const [registeredDirectory, setRegisteredDirectory] = useState<CompanyProfile[]>([]);
  const [requests, setRequests] = useState<ConnectionRequest[]>([]);
  const [activities, setActivities] = useState<ActivityLog[]>([]);
  const [savingProfile, setSavingProfile] = useState(false);
  const [connectTarget, setConnectTarget] = useState<MatchResult | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const sessionModeRef = useRef(sessionMode);
  sessionModeRef.current = sessionMode;
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 4000);
  };

  // Subscribe to Firebase Auth state & restore verified or local-registered sessions on refresh
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);

      if (user && user.emailVerified && sessionModeRef.current === 'none') {
        setSessionMode('firebase');
        setScreen('workspace');
      } else if (!user && sessionModeRef.current === 'firebase') {
        setSessionMode('none');
        setMyCompany(null);
        setRequests([]);
        setActivities([]);
        setScreen('landing');
      } else if (!user && sessionModeRef.current === 'none') {
        const savedLocal = loadLocalRegisteredState();
        if (savedLocal) {
          setSessionMode('local-registered');
          setMyCompany(savedLocal.company);
          setRequests(savedLocal.requests);
          setActivities(savedLocal.activities);
          setIsOnboarding(savedLocal.isOnboarding);
          setScreen('workspace');
          setActiveTab(savedLocal.isOnboarding ? 'profile' : 'dashboard');
        }
      }
    });
    return unsub;
  }, []);

  // Load Firestore data when signed in via Firebase
  useEffect(() => {
    if (!authReady || !firebaseUser || !firebaseUser.emailVerified || sessionMode !== 'firebase') return;

    let unsubRequests: (() => void) | null = null;
    let cancelled = false;

    async function hydrateFirebaseWorkspace(user: User) {
      try {
        const [existingCompany, directory, logs] = await Promise.all([
          fetchMyCompany(user.uid),
          fetchPublicCompanies(),
          fetchActivityLogs(user.uid),
        ]);

        if (cancelled) return;

        setRegisteredDirectory(directory);
        setActivities(logs);

        if (existingCompany) {
          setMyCompany(existingCompany);
          setIsOnboarding(false);
        } else {
          const draft = createDraftCompany(user.uid, pendingRegDraft || undefined, user.displayName);
          const saved = await saveMyCompany(draft);
          await upsertUserAccount(
            user.uid,
            user.email || 'user@coredealing.app',
            saved.representativeName,
            saved.id
          );
          if (cancelled) return;
          setMyCompany(saved);
          setRegisteredDirectory((prev) => [...prev.filter((c) => c.id !== saved.id), saved]);
          setIsOnboarding(true);
          setActiveTab('profile');
        }

        unsubRequests = subscribeConnectionRequests(
          user.uid,
          (reqs) => {
            if (!cancelled) setRequests(reqs);
          },
          (errMsg) => {
            if (!cancelled) showToast(errMsg);
          }
        );
      } catch (err) {
        console.error('Failed to load Firestore workspace:', err);
        if (!cancelled) {
          setAuthError(
            err instanceof Error ? err.message : 'Unable to load your Firestore company profile.'
          );
        }
      }
    }

    hydrateFirebaseWorkspace(firebaseUser);

    return () => {
      cancelled = true;
      if (unsubRequests) unsubRequests();
    };
  }, [authReady, firebaseUser?.uid, sessionMode]);

  // Persist Demo Mode changes to localStorage
  useEffect(() => {
    if (sessionMode !== 'demo' || !myCompany) return;
    try {
      const payload: DemoPersistedState = {
        sharmaCompany: myCompany,
        requests,
        activities,
      };
      localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota issues
    }
  }, [sessionMode, myCompany, requests, activities]);

  // Persist Local-Registered session changes to localStorage
  useEffect(() => {
    if (sessionMode !== 'local-registered' || !myCompany) return;
    try {
      const payload: LocalRegisteredPersistedState = {
        company: myCompany,
        requests,
        activities,
        isOnboarding,
      };
      localStorage.setItem(LOCAL_REGISTERED_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota issues
    }
  }, [sessionMode, myCompany, requests, activities, isOnboarding]);

  // Merge all companies (Registered Firestore companies + Demo Directory companies)
  const allCompanies = useMemo(() => {
    const map = new Map<string, CompanyProfile>();
    for (const demo of DEMO_COMPANIES) {
      map.set(demo.id, demo);
    }
    for (const reg of registeredDirectory) {
      map.set(reg.id, reg);
    }
    if (myCompany) {
      map.set(myCompany.id, myCompany);
    }
    return Array.from(map.values());
  }, [registeredDirectory, myCompany]);

  const supplierMatches = useMemo(() => {
    if (!myCompany) return [];
    return computeSupplierMatches(myCompany, allCompanies);
  }, [myCompany, allCompanies]);

  const opportunities = useMemo(() => {
    if (!myCompany) return [];
    return computeOpportunitiesForCompany(myCompany, allCompanies);
  }, [myCompany, allCompanies]);

  // Handlers
  const handleEnterDemo = (initialTab: WorkspaceTab = 'dashboard') => {
    const demoState = loadDemoState();
    setSessionMode('demo');
    setMyCompany(demoState.sharmaCompany);
    setRequests(demoState.requests);
    setActivities(demoState.activities);
    setIsOnboarding(false);
    setAuthError(null);
    setAuthNotice(null);
    setScreen('workspace');
    setActiveTab(initialTab);
  };

  const handleGoogleAuth = async (draft?: Partial<RegistrationFormData>) => {
    setAuthLoading(true);
    setAuthError(null);
    setAuthNotice(null);
    if (draft) setPendingRegDraft(draft);
    try {
      await signInWithPopup(auth, googleProvider);
      setSessionMode('firebase');
      setScreen('workspace');
      setActiveTab('dashboard');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google Sign-In failed.';
      if (msg.includes('popup-closed-by-user')) {
        setAuthError('Sign-in popup was closed before completing authentication.');
      } else {
        setAuthError(msg);
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handleEmailRegister = async (data: RegistrationFormData) => {
    setAuthLoading(true);
    setAuthError(null);
    setAuthNotice(null);
    setPendingRegDraft(data);
    try {
      const cred = await createUserWithEmailAndPassword(auth, data.email, data.password);
      if (!cred.user.emailVerified) {
        try {
          await sendEmailVerification(cred.user);
        } catch {
          // Ignore verification dispatch errors and still prompt user
        }
        await signOut(auth);
        setAuthNotice(
          `Account created for ${data.email}. Please click the verification link sent to your inbox before signing in, or use "Sign In with Google" / Demo Login for immediate access.`
        );
        setScreen('login');
        return;
      }
      setFirebaseUser(cred.user);
      setSessionMode('firebase');
      setScreen('workspace');
      setActiveTab('profile');
      setIsOnboarding(true);
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/operation-not-allowed' || code === 'auth/configuration-not-found') {
        const localUid = sanitizeId(`local_${data.email.split('@')[0]}_${Date.now()}`);
        const draftCompany = createDraftCompany(localUid, data, data.representativeName);
        setSessionMode('local-registered');
        setMyCompany(draftCompany);
        setRequests([]);
        setActivities([
          {
            id: `act_init_${Date.now()}`,
            ownerId: localUid,
            type: 'profile_updated',
            title: 'Business account created',
            detail: `${draftCompany.name} registered (${draftCompany.city}, ${draftCompany.state}). Complete your profile to start matching.`,
            createdAt: new Date().toISOString(),
          },
        ]);
        setIsOnboarding(true);
        setScreen('workspace');
        setActiveTab('profile');
        showToast('Account registered locally. Use Google Sign-In anytime for cloud Firestore sync.');
      } else {
        setAuthError(err instanceof Error ? err.message : 'Registration failed.');
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handleEmailLogin = async (email: string, password: string) => {
    setAuthLoading(true);
    setAuthError(null);
    setAuthNotice(null);
    try {
      const cred = await signInWithEmailAndPassword(auth, email, password);
      if (!cred.user.emailVerified) {
        try {
          await sendEmailVerification(cred.user);
        } catch {
          // Ignore rate-limit or dispatch errors
        }
        await signOut(auth);
        setAuthNotice(
          'Your email address is not verified yet. We sent a fresh verification link to your inbox—please verify it before signing in, or use Google Sign-In / Demo Login.'
        );
        return;
      }
      setSessionMode('firebase');
      setScreen('workspace');
      setActiveTab('dashboard');
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/operation-not-allowed' || code === 'auth/configuration-not-found') {
        setAuthNotice(
          'Email/Password login is not enabled on this Firebase project yet. Please use "Sign In with Google" for cloud persistence, or click "Enter Demo as Sharma Foods" to test immediately.'
        );
      } else {
        setAuthError('Invalid email or password. Use Google Sign-In or Demo Login to continue.');
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    if (firebaseUser) {
      try {
        await signOut(auth);
      } catch {
        // Ignore signOut errors
      }
    }
    try {
      localStorage.removeItem(LOCAL_REGISTERED_STORAGE_KEY);
    } catch {
      // Ignore storage cleanup errors
    }
    setSessionMode('none');
    setMyCompany(null);
    setRequests([]);
    setActivities([]);
    setPendingRegDraft(null);
    setAuthError(null);
    setAuthNotice(null);
    setConnectTarget(null);
    setMobileNavOpen(false);
    setIsOnboarding(false);
    setScreen('landing');
  };

  const handleSaveCompany = async (updated: CompanyProfile) => {
    setSavingProfile(true);
    try {
      if (sessionMode === 'firebase' && firebaseUser) {
        const saved = await saveMyCompany(updated);
        setMyCompany(saved);
        setRegisteredDirectory((prev) => [...prev.filter((c) => c.id !== saved.id), saved]);
        const log = await createActivityLog(
          firebaseUser.uid,
          'profile_updated',
          'Company profile updated',
          `Updated offerings, capabilities, and active requirement for ${saved.name}.`
        );
        setActivities((prev) => [log, ...prev]);
      } else {
        const next: CompanyProfile = { ...updated, updatedAt: new Date().toISOString() };
        setMyCompany(next);
        setActivities((prev) => [
          {
            id: `act_${Date.now()}`,
            ownerId: next.ownerId,
            type: 'profile_updated',
            title: 'Company profile updated',
            detail: `Updated ${next.name} (${next.city}, ${next.state}) profile and match criteria.`,
            createdAt: new Date().toISOString(),
          },
          ...prev,
        ]);
      }

      if (isOnboarding) {
        setIsOnboarding(false);
        setActiveTab('dashboard');
      }
      showToast('Company profile saved and matches recalculated.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSaveRequirement = async (req: StructuredRequirement) => {
    if (!myCompany) return;
    const updated: CompanyProfile = {
      ...myCompany,
      ...req,
      updatedAt: new Date().toISOString(),
    };
    setSavingProfile(true);
    try {
      if (sessionMode === 'firebase' && firebaseUser) {
        const saved = await saveMyCompany(updated);
        setMyCompany(saved);
        setRegisteredDirectory((prev) => [...prev.filter((c) => c.id !== saved.id), saved]);
        const log = await createActivityLog(
          firebaseUser.uid,
          'requirement_extracted',
          'Active requirement updated',
          `${req.requiredProduct || 'Requirement'} · ${req.requiredDeliveryRegion || 'Any region'}`
        );
        setActivities((prev) => [log, ...prev]);
      } else {
        setMyCompany(updated);
        setActivities((prev) => [
          {
            id: `act_${Date.now()}`,
            ownerId: updated.ownerId,
            type: 'requirement_extracted',
            title: 'Active requirement updated',
            detail: `${req.requiredProduct || 'Requirement'} · ${req.requiredQuantity ? `${req.requiredQuantity.toLocaleString('en-IN')} ${req.requiredQuantityUnit}` : 'Flexible qty'} · ${req.requiredDeliveryRegion || 'Any region'}`,
            createdAt: new Date().toISOString(),
          },
          ...prev,
        ]);
      }
      showToast('Structured requirement saved. Match scores recalculated.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSendConnectionRequest = async (match: MatchResult, message: string) => {
    if (!myCompany) return;
    const currentUid = firebaseUser?.uid || myCompany.ownerId;

    if (sessionMode === 'firebase' && firebaseUser) {
      await createConnectionRequestDoc({
        senderUserId: firebaseUser.uid,
        senderCompanyId: myCompany.id,
        senderCompanyName: myCompany.name,
        targetUserId: match.company.ownerId,
        targetCompanyId: match.company.id,
        targetCompanyName: match.company.name,
        targetIsDemo: match.company.isDemo,
        direction: match.direction,
        matchScore: match.score,
        matchReasons: match.reasons,
        message,
      });
      const log = await createActivityLog(
        firebaseUser.uid,
        'connection_sent',
        `Connection request sent to ${match.company.name}`,
        `Match Score ${match.score}% · ${match.company.city}, ${match.company.state}`
      );
      setActivities((prev) => [log, ...prev]);
    } else {
      const now = new Date().toISOString();
      const newReq: ConnectionRequest = {
        id: `req_${Date.now()}`,
        senderUserId: currentUid,
        senderCompanyId: myCompany.id,
        senderCompanyName: myCompany.name,
        targetUserId: match.company.ownerId,
        targetCompanyId: match.company.id,
        targetCompanyName: match.company.name,
        targetIsDemo: match.company.isDemo,
        direction: match.direction,
        matchScore: match.score,
        matchReasons: match.reasons,
        message,
        status: 'pending',
        createdAt: now,
        updatedAt: now,
      };
      setRequests((prev) => [newReq, ...prev]);
      setActivities((prev) => [
        {
          id: `act_${Date.now()}`,
          ownerId: currentUid,
          type: 'connection_sent',
          title: `Connection request sent to ${match.company.name}`,
          detail: `Match Score ${match.score}% · ${match.company.city}, ${match.company.state}`,
          createdAt: now,
        },
        ...prev,
      ]);
    }
    showToast(`Connection request sent to ${match.company.name}.`);
  };

  const handleRespondToRequest = async (requestId: string, status: 'accepted' | 'rejected') => {
    const target = requests.find((r) => r.id === requestId);
    const partnerName =
      target && myCompany
        ? target.senderCompanyId === myCompany.id
          ? target.targetCompanyName
          : target.senderCompanyName
        : 'Partner';

    if (sessionMode === 'firebase' && firebaseUser) {
      await updateConnectionRequestStatus(requestId, status);
      const log = await createActivityLog(
        firebaseUser.uid,
        status === 'accepted' ? 'connection_accepted' : 'connection_rejected',
        `Connection ${status}: ${partnerName}`,
        `Partnership request status updated to ${status}.`
      );
      setActivities((prev) => [log, ...prev]);
    } else {
      const now = new Date().toISOString();
      setRequests((prev) =>
        prev.map((r) => (r.id === requestId ? { ...r, status, updatedAt: now } : r))
      );
      setActivities((prev) => [
        {
          id: `act_${Date.now()}`,
          ownerId: myCompany?.ownerId || 'demo',
          type: status === 'accepted' ? 'connection_accepted' : 'connection_rejected',
          title: `Connection ${status}: ${partnerName}`,
          detail: `Partnership request status updated to ${status}.`,
          createdAt: now,
        },
        ...prev,
      ]);
    }
    showToast(`Request marked as ${status}.`);
  };

  const handleWithdrawRequest = async (requestId: string) => {
    if (sessionMode === 'firebase' && firebaseUser) {
      await deletePendingConnectionRequest(requestId);
    } else {
      setRequests((prev) => prev.filter((r) => r.id !== requestId));
    }
    showToast('Pending request withdrawn.');
  };

  const renderWorkspace = () => {
    if (!myCompany) {
      return (
        <div className="min-h-screen bg-[#F7F5F0] flex items-center justify-center p-6">
          <div className="bg-[#FFFFFF] border border-[#E2DDD2] rounded-xl p-8 max-w-md w-full text-center space-y-3">
            <p className="font-display text-base font-semibold text-[#0E2240]">
              Loading your Coredealing workspace...
            </p>
            <p className="text-xs text-[#64748B]">
              Syncing your company profile, directory partners, and match scores.
            </p>
            {authError && (
              <div className="mt-4 p-3 rounded-lg bg-[#FDF0F1] border border-[#F2C6CB] text-xs text-[#B42332] text-left">
                {authError}
                <button
                  type="button"
                  onClick={() => handleEnterDemo('dashboard')}
                  className="block mt-2 font-semibold text-[#0E2240] underline cursor-pointer"
                >
                  Switch to Sharma Foods Demo Workspace
                </button>
              </div>
            )}
          </div>
        </div>
      );
    }

  const pendingBadgeCount = requests.filter((r) => r.status === 'pending').length;
  const qualifiedSupplierCount = supplierMatches.filter((m) => m.qualified).length;
  const qualifiedOppCount = opportunities.filter((m) => m.qualified).length;

  const navItems: Array<{
    id: WorkspaceTab;
    label: string;
    icon: React.ReactNode;
    count?: number;
  }> = [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
    {
      id: 'matches',
      label: 'Smart Matches',
      icon: <Search className="w-4 h-4" />,
      count: qualifiedSupplierCount,
    },
    {
      id: 'opportunities',
      label: 'Opportunities for You',
      icon: <GitCompareArrows className="w-4 h-4" />,
      count: qualifiedOppCount,
    },
    {
      id: 'extractor',
      label: 'Requirement AI',
      icon: <Sparkles className="w-4 h-4" />,
    },
    {
      id: 'connections',
      label: 'Connections',
      icon: <MessageSquare className="w-4 h-4" />,
      count: pendingBadgeCount > 0 ? pendingBadgeCount : undefined,
    },
    {
      id: 'profile',
      label: 'Company Profile',
      icon: <Building2 className="w-4 h-4" />,
    },
  ];

  const tabTitles: Record<WorkspaceTab, string> = {
    dashboard: 'Dashboard',
    matches: 'Smart Business Matches',
    opportunities: 'Opportunities for You',
    extractor: 'AI Requirement Extraction',
    connections: 'Connection Requests',
    profile: 'Company Profile',
  };

  return (
    <div className="min-h-screen bg-[#F7F5F0] text-[#0E2240] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col w-64 bg-[#FFFFFF] border-r border-[#E2DDD2] fixed inset-y-0 left-0 z-20">
        <div className="h-16 px-5 flex items-center border-b border-[#E2DDD2]">
          <button
            type="button"
            onClick={() => setActiveTab('dashboard')}
            className="cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B98B32] rounded-lg"
          >
            <CoredealingBrand
              size={30}
              textClassName="font-display text-lg font-bold tracking-tight text-[#0E2240]"
            />
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#0E2240] text-[#FFFFFF] border border-[#0E2240]'
                    : 'text-[#3B4D66] hover:bg-[#F7F5F0] hover:text-[#0E2240] border border-transparent'
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  {item.icon}
                  <span className="truncate">{item.label}</span>
                </span>
                {typeof item.count === 'number' && (
                  <span
                    className={`font-mono text-xs tabular-nums ${
                      active ? 'text-[#F4DC9A]' : 'text-[#64748B]'
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#E2DDD2] space-y-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#0E2240] truncate">{myCompany.name}</p>
            <p className="text-[11px] text-[#64748B] truncate">
              {sessionMode === 'demo'
                ? 'Demo Mode · Fictional Account'
                : sessionMode === 'firebase'
                ? 'Cloud Firestore Connected'
                : 'Local Registered Session'}
            </p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full inline-flex items-center gap-2 px-3 py-2 text-xs font-medium text-[#3B4D66] hover:text-[#0E2240] hover:bg-[#F7F5F0] rounded-lg transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5 text-[#996E1E]" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#0E2240]/45 backdrop-blur-[1px]"
            onClick={() => setMobileNavOpen(false)}
          />
          <div className="relative w-64 max-w-[80vw] bg-[#FFFFFF] h-full flex flex-col border-r border-[#E2DDD2] z-10">
            <div className="h-16 px-5 flex items-center justify-between border-b border-[#E2DDD2]">
              <CoredealingBrand
                size={28}
                textClassName="font-display text-lg font-bold tracking-tight text-[#0E2240]"
              />
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                aria-label="Close navigation"
                className="p-1.5 text-[#3B4D66] hover:text-[#0E2240]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    setMobileNavOpen(false);
                  }}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-sm font-medium ${
                    activeTab === item.id
                      ? 'bg-[#0E2240] text-[#FFFFFF] border border-[#0E2240]'
                      : 'text-[#3B4D66] hover:bg-[#F7F5F0] border border-transparent'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    {item.icon}
                    {item.label}
                  </span>
                  {typeof item.count === 'number' && (
                    <span
                      className={`font-mono text-xs tabular-nums ${
                        activeTab === item.id ? 'text-[#F4DC9A]' : 'text-[#64748B]'
                      }`}
                    >
                      {item.count}
                    </span>
                  )}
                </button>
              ))}
            </nav>
            <div className="p-4 border-t border-[#E2DDD2]">
              <button
                type="button"
                onClick={handleLogout}
                className="w-full inline-flex items-center gap-2 px-3 py-2 text-xs font-medium text-[#3B4D66] hover:bg-[#F7F5F0] rounded-lg"
              >
                <LogOut className="w-3.5 h-3.5 text-[#996E1E]" />
                Sign Out
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Workspace Top Bar */}
        <header className="sticky top-0 z-10 h-16 bg-[#FFFFFF]/95 backdrop-blur-md border-b border-[#E2DDD2] px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-2 text-[#3B4D66] hover:text-[#0E2240]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm truncate">
              <span className="text-[#64748B] hidden sm:inline">Workspace</span>
              <span className="text-[#CFC7B8] hidden sm:inline">/</span>
              <span className="font-display font-semibold text-[#0E2240] truncate">{tabTitles[activeTab]}</span>
            </div>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            {sessionMode === 'demo' && (
              <span className="hidden md:inline text-xs text-[#64748B] whitespace-nowrap">
                Demo Account: {myCompany.name}
                {myCompany.city ? ` (${myCompany.city})` : ''}
              </span>
            )}
            <button
              type="button"
              onClick={() => setActiveTab('extractor')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#FFFFFF] bg-[#0E2240] hover:bg-[#17335C] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#DFC070]" />
              New Requirement
            </button>
          </div>
        </header>

        {/* Subtle toast confirmation */}
        {toast && (
          <div className="fixed bottom-32 right-5 z-50 bg-[#0E2240] text-[#FFFFFF] text-xs font-medium px-4 py-3 rounded-lg shadow-lg border border-[#B98B32]/60">
            {toast}
          </div>
        )}

        <main className="flex-1 max-w-6xl w-full mx-auto p-6 lg:p-8">
          {activeTab === 'dashboard' && (
            <DashboardView
              myCompany={myCompany}
              supplierMatches={supplierMatches}
              opportunities={opportunities}
              requests={requests}
              activities={activities}
              allCompanies={allCompanies}
              onNavigate={(tab) => setActiveTab(tab)}
              onConnect={(m) => setConnectTarget(m)}
            />
          )}

          {activeTab === 'matches' && (
            <MatchesExplorer
              mode="supplier"
              myCompany={myCompany}
              matches={supplierMatches}
              requests={requests}
              onConnect={(m) => setConnectTarget(m)}
              onEditRequirements={() => setActiveTab('extractor')}
            />
          )}

          {activeTab === 'opportunities' && (
            <MatchesExplorer
              mode="opportunity"
              myCompany={myCompany}
              matches={opportunities}
              requests={requests}
              onConnect={(m) => setConnectTarget(m)}
              onEditRequirements={() => setActiveTab('profile')}
            />
          )}

          {activeTab === 'extractor' && (
            <SmartRequirementExtractor
              initialRequirement={{
                requirementSummary: myCompany.requirementSummary,
                requiredProduct: myCompany.requiredProduct,
                requiredIndustry: myCompany.requiredIndustry,
                requiredQuantity: myCompany.requiredQuantity,
                requiredQuantityUnit: myCompany.requiredQuantityUnit,
                requiredDeliveryRegion: myCompany.requiredDeliveryRegion,
                requiredCertifications: myCompany.requiredCertifications,
                requiredBudgetLabel: myCompany.requiredBudgetLabel,
              }}
              onSaveRequirement={handleSaveRequirement}
              saving={savingProfile}
            />
          )}

          {activeTab === 'connections' && (
            <ConnectionsView
              myCompany={myCompany}
              currentUserId={firebaseUser?.uid || myCompany.ownerId}
              requests={requests}
              onRespond={handleRespondToRequest}
              onWithdraw={handleWithdrawRequest}
              onExploreMatches={() => setActiveTab('matches')}
            />
          )}

          {activeTab === 'profile' && (
            <CompanyProfileView
              company={myCompany}
              isOnboarding={isOnboarding}
              saving={savingProfile}
              onSave={handleSaveCompany}
              onOpenExtractor={() => setActiveTab('extractor')}
            />
          )}
        </main>
      </div>

      {/* Connection Request Composer Modal */}
      <ConnectModal
        senderCompany={myCompany}
        match={connectTarget}
        onClose={() => setConnectTarget(null)}
        onSendRequest={handleSendConnectionRequest}
      />
    </div>
    );
  };

  let screenContent: React.ReactNode;
  if (screen === 'landing') {
    screenContent = (
      <LandingPage
        onGetStarted={() => {
          setAuthError(null);
          setAuthNotice(null);
          setScreen('register');
        }}
        onSignIn={() => {
          setAuthError(null);
          setAuthNotice(null);
          setScreen('login');
        }}
        onExploreDemo={() => handleEnterDemo('matches')}
        onExploreOpportunities={() => handleEnterDemo('opportunities')}
      />
    );
  } else if (screen === 'login' || screen === 'register') {
    screenContent = (
      <AuthViews
        mode={screen}
        onSwitchMode={(m) => {
          setAuthError(null);
          setAuthNotice(null);
          setScreen(m);
        }}
        onBackToLanding={() => {
          setAuthError(null);
          setAuthNotice(null);
          setScreen('landing');
        }}
        onDemoLogin={() => handleEnterDemo('dashboard')}
        onGoogleAuth={handleGoogleAuth}
        onEmailRegister={handleEmailRegister}
        onEmailLogin={handleEmailLogin}
        authError={authError}
        authNotice={authNotice}
        loading={authLoading}
      />
    );
  } else {
    screenContent = renderWorkspace();
  }

  return (
    <>
      {screenContent}
      <CoredealingAssistant
        activeCompany={myCompany}
        registeredCompanies={registeredDirectory}
        allCompanies={allCompanies}
        requests={requests}
        isSignedIn={sessionMode !== 'none'}
        onSendConnectionRequest={handleSendConnectionRequest}
        onEnterDemo={() => handleEnterDemo('dashboard')}
        onSignIn={() => {
          setAuthError(null);
          setAuthNotice(null);
          setScreen('login');
        }}
      />
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <CoredealingApp />
    </ErrorBoundary>
  );
}
