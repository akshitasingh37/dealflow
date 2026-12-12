import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Building2, CheckCircle2, Info } from 'lucide-react';
import { INDUSTRIES, IndustryCategory } from '../types/coredealing';
import { CoredealingBrand } from './CoredealingLogo';

export interface RegistrationFormData {
  companyName: string;
  representativeName: string;
  email: string;
  password: string;
  industry: IndustryCategory | string;
  city: string;
  state: string;
}

interface AuthViewsProps {
  mode: 'login' | 'register';
  onSwitchMode: (mode: 'login' | 'register') => void;
  onBackToLanding: () => void;
  onDemoLogin: () => void;
  onGoogleAuth: (registrationDraft?: Partial<RegistrationFormData>) => Promise<void>;
  onEmailRegister: (data: RegistrationFormData) => Promise<void>;
  onEmailLogin: (email: string, password: string) => Promise<void>;
  authError: string | null;
  authNotice: string | null;
  loading: boolean;
}

const INDIAN_STATES = [
  'Madhya Pradesh',
  'Maharashtra',
  'Gujarat',
  'Karnataka',
  'Tamil Nadu',
  'Telangana',
  'Rajasthan',
  'Delhi NCR',
  'Uttar Pradesh',
  'Chhattisgarh',
  'West Bengal',
  'Haryana',
];

export const AuthViews: React.FC<AuthViewsProps> = ({
  mode,
  onSwitchMode,
  onBackToLanding,
  onDemoLogin,
  onGoogleAuth,
  onEmailRegister,
  onEmailLogin,
  authError,
  authNotice,
  loading,
}) => {
  const [companyName, setCompanyName] = useState('');
  const [representativeName, setRepresentativeName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [industry, setIndustry] = useState<string>('Food Manufacturing');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('Madhya Pradesh');
  const [formError, setFormError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setFormError('Please enter a valid business email address.');
      return;
    }
    if (password.length < 6) {
      setFormError('Password must be at least 6 characters.');
      return;
    }

    if (mode === 'register') {
      if (companyName.trim().length < 2) {
        setFormError('Please enter your company name.');
        return;
      }
      if (representativeName.trim().length < 2) {
        setFormError('Please enter the owner or representative name.');
        return;
      }
      if (city.trim().length < 2) {
        setFormError('Please enter your primary business city.');
        return;
      }

      await onEmailRegister({
        companyName: companyName.trim(),
        representativeName: representativeName.trim(),
        email: email.trim(),
        password,
        industry,
        city: city.trim(),
        state: stateName,
      });
    } else {
      await onEmailLogin(email.trim(), password);
    }
  };

  const inputClass =
    'w-full px-3.5 py-2 text-sm bg-[#F7F5F0] text-[#0E2240] placeholder:text-[#64748B] border border-[#CFC7B8] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#B98B32]/40 focus:border-[#0E2240]';

  return (
    <div className="min-h-screen bg-[#F7F5F0] text-[#0E2240] flex flex-col">
      <header className="bg-[#FFFFFF]/95 backdrop-blur-md border-b border-[#E2DDD2] px-6 h-16 flex items-center justify-between">
        <button
          type="button"
          onClick={onBackToLanding}
          className="inline-flex items-center gap-2 text-sm font-medium text-[#3B4D66] hover:text-[#0E2240] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 text-[#B98B32]" />
          Back to Coredealing
        </button>
        <CoredealingBrand
          size={30}
          textClassName="font-display font-bold text-[#0E2240] text-lg tracking-tight"
        />
      </header>

      <main className="flex-1 flex items-center justify-center p-6 py-12">
        <div className="max-w-5xl w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Demo Login + Value Summary */}
          <div className="lg:col-span-5 space-y-6">
            <div>
              <h1 className="font-display text-2xl lg:text-3xl font-bold text-[#0E2240] tracking-tight mb-2">
                {mode === 'register'
                  ? 'Register your business on Coredealing'
                  : 'Sign in to your matchmaking workspace'}
              </h1>
              <p className="text-sm text-[#3B4D66] leading-relaxed">
                {mode === 'register'
                  ? 'After registration, complete your company profile to access explainable supplier matches and inbound opportunities.'
                  : 'Access your active requirements, qualified partner scores, and connection requests.'}
              </p>
            </div>

            {/* Clearly Labelled Demo Login Option */}
            <div className="bg-[#FFFFFF] border border-[#B98B32]/50 rounded-xl p-6">
              <div className="flex items-center justify-between gap-2 mb-2">
                <p className="text-xs font-semibold text-[#996E1E]">
                  Interactive Demo Account
                </p>
                <span className="text-xs text-[#64748B]">Fictional Dataset</span>
              </div>
              <h2 className="font-display text-base font-semibold text-[#0E2240] mb-1.5">
                Demo Login: Sharma Foods (Bhopal, MP)
              </h2>
              <p className="text-xs text-[#3B4D66] leading-relaxed mb-4">
                Explore the full platform pre-loaded as Sharma Foods—sourcing 20,000 FSSAI printed
                packaging pouches/month while offering 40 tons/month spare food manufacturing
                capacity across 18 fictional Indian businesses.
              </p>
              <button
                type="button"
                onClick={onDemoLogin}
                disabled={loading}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#FFFFFF] bg-[#0E2240] hover:bg-[#17335C] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
              >
                <Building2 className="w-4 h-4 text-[#DFC070]" />
                Enter Demo as Sharma Foods
              </button>
            </div>

            <div className="space-y-3 text-xs text-[#3B4D66] pt-2">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#0F6E4A] shrink-0 mt-0.5" />
                <span>Real registered businesses persist securely in Cloud Firestore with owner-only editing.</span>
              </div>
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#B98B32] shrink-0 mt-0.5" />
                <span>Demo directory businesses are always clearly labelled and separated from real accounts.</span>
              </div>
            </div>
          </div>

          {/* Right Column: Registration / Login Form */}
          <div className="lg:col-span-7 bg-[#FFFFFF] border border-[#E2DDD2] rounded-xl p-7 lg:p-8">
            <div className="flex items-center gap-1 p-1 bg-[#F7F5F0] border border-[#E2DDD2] rounded-lg mb-6 w-fit">
              <button
                type="button"
                onClick={() => {
                  setFormError(null);
                  onSwitchMode('login');
                }}
                className={`px-4 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  mode === 'login'
                    ? 'bg-[#0E2240] text-[#FFFFFF]'
                    : 'text-[#3B4D66] hover:text-[#0E2240]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setFormError(null);
                  onSwitchMode('register');
                }}
                className={`px-4 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  mode === 'register'
                    ? 'bg-[#0E2240] text-[#FFFFFF]'
                    : 'text-[#3B4D66] hover:text-[#0E2240]'
                }`}
              >
                Register Business
              </button>
            </div>

            {/* Google Firebase Authentication */}
            <button
              type="button"
              onClick={() =>
                onGoogleAuth(
                  mode === 'register'
                    ? { companyName, representativeName, industry, city, state: stateName }
                    : undefined
                )
              }
              disabled={loading}
              className="w-full flex items-center justify-center gap-3 px-4 py-2.5 text-sm font-medium text-[#0E2240] bg-[#FFFFFF] hover:bg-[#F7F5F0] border border-[#CFC7B8] rounded-lg transition-colors disabled:opacity-60 cursor-pointer"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                />
                <path
                  fill="#34A853"
                  d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 000 10.76l3.98-3.09z"
                />
                <path
                  fill="#EA4335"
                  d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                />
              </svg>
              {mode === 'register'
                ? 'Continue with Google (Firestore Verified Account)'
                : 'Sign In with Google (Firestore Account)'}
            </button>

            <div className="relative my-6">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-[#E2DDD2]" />
              </div>
              <div className="relative flex justify-center text-xs">
                <span className="bg-[#FFFFFF] px-3 text-[#64748B]">or use business email</span>
              </div>
            </div>

            {(formError || authError) && (
              <div className="mb-4 p-3.5 rounded-lg bg-[#FDF0F1] border border-[#F2C6CB] text-xs text-[#B42332]">
                {formError || authError}
              </div>
            )}

            {authNotice && (
              <div className="mb-4 p-3.5 rounded-lg bg-[#FDF7EA] border border-[#EBD6A7] text-xs text-[#8A5A10] flex items-start gap-2">
                <Info className="w-4 h-4 shrink-0 mt-0.5 text-[#B98B32]" />
                <span>{authNotice}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'register' && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-[#3B4D66] mb-1.5">
                        Company Name
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={140}
                        value={companyName}
                        onChange={(e) => setCompanyName(e.target.value)}
                        placeholder="e.g., Horizon Agro Packaging"
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#3B4D66] mb-1.5">
                        Owner or Representative Name
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={120}
                        value={representativeName}
                        onChange={(e) => setRepresentativeName(e.target.value)}
                        placeholder="e.g., Aarav Mehta"
                        className={inputClass}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-[#3B4D66] mb-1.5">
                        Industry
                      </label>
                      <select
                        value={industry}
                        onChange={(e) => setIndustry(e.target.value)}
                        className={inputClass}
                      >
                        {INDUSTRIES.map((ind) => (
                          <option key={ind} value={ind}>
                            {ind}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#3B4D66] mb-1.5">
                        City
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={80}
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder="e.g., Bhopal"
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#3B4D66] mb-1.5">
                        State / Region
                      </label>
                      <select
                        value={stateName}
                        onChange={(e) => setStateName(e.target.value)}
                        className={inputClass}
                      >
                        {INDIAN_STATES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </>
              )}

              <div>
                <label className="block text-xs font-medium text-[#3B4D66] mb-1.5">
                  Business Email
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.in"
                  className={inputClass}
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#3B4D66] mb-1.5">
                  Password
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className={inputClass}
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#FFFFFF] bg-[#0E2240] hover:bg-[#17335C] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
              >
                {loading
                  ? 'Please wait...'
                  : mode === 'register'
                  ? 'Create Account & Set Up Company Profile'
                  : 'Sign In to Workspace'}
                {!loading && <ArrowRight className="w-4 h-4 text-[#DFC070]" />}
              </button>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
};
