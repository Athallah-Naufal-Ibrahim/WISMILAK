import { FormEvent, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Loader2,
  LogIn,
  MessageCircle,
} from 'lucide-react';
import { ALLIANCE_CONFIG, SERVER_OPTIONS } from '../data/alliance';
import { useAuth } from '../context/AuthContext';
import {
  ContactMethod,
  RegistrationFormInput,
  ServerCode,
  ValidationErrors,
} from '../types';
import {
  BLUEPRINT_LIMITS,
  formatNumber,
  parseMeritInput,
  validateRegistration,
} from '../utils/allianceLogic';

interface RegistrationViewProps {
  onSubmitRegistration: (input: RegistrationFormInput) => Promise<void>;
  onGoToRoster: () => void;
}

type FormStep = 1 | 2 | 3;

const STEPS: { id: FormStep; code: string; label: string }[] = [
  { id: 1, code: '01', label: 'Profile' },
  { id: 2, code: '02', label: 'Contact' },
  { id: 3, code: '03', label: 'Merit S3' },
];

// Keep meritSS1 and meritSS2 silently at '0' for full compatibility with deployed Firestore rules
const INITIAL_FORM: RegistrationFormInput = {
  inGameName: '',
  playerId: '',
  server: ALLIANCE_CONFIG.homeServerCode,
  country: '',
  contactMethod: '',
  contact: '',
  meritSS1: '0',
  meritSS2: '0',
  meritSS3: '',
  notes: '',
};

const STEP_FIELDS: Record<FormStep, (keyof RegistrationFormInput)[]> = {
  1: ['inGameName', 'playerId', 'country'],
  2: ['server', 'contactMethod', 'contact'],
  3: ['meritSS3', 'notes'],
};

export function RegistrationView({
  onSubmitRegistration,
  onGoToRoster,
}: RegistrationViewProps) {
  const { user, authReady, authError, signIn } = useAuth();
  const [step, setStep] = useState<FormStep>(1);
  const [form, setForm] = useState<RegistrationFormInput>(INITIAL_FORM);
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submittedName, setSubmittedName] = useState<string | null>(null);

  const updateField = <K extends keyof RegistrationFormInput>(
    field: K,
    value: RegistrationFormInput[K],
  ) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
    if (submittedName) setSubmittedName(null);
    if (submitError) setSubmitError(null);
  };

  const validateStep = (targetStep: FormStep): boolean => {
    const result = validateRegistration({
      ...form,
      meritSS1: '0',
      meritSS2: '0',
    });
    const scopedErrors: ValidationErrors = {};
    for (const field of STEP_FIELDS[targetStep]) {
      if (result.errors[field]) {
        scopedErrors[field] = result.errors[field];
      }
    }
    setErrors((prev) => {
      const next = { ...prev };
      for (const field of STEP_FIELDS[targetStep]) {
        delete next[field];
      }
      return { ...next, ...scopedErrors };
    });
    return Object.keys(scopedErrors).length === 0;
  };

  const handleNext = () => {
    if (!validateStep(step)) return;
    if (step < 3) setStep((step + 1) as FormStep);
  };

  const handleJumpStep = (target: FormStep) => {
    if (target < step) {
      setStep(target);
      return;
    }
    // Validate intermediate steps before moving forward
    for (let s = step; s < target; s += 1) {
      if (!validateStep(s as FormStep)) return;
    }
    setStep(target);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (step < 3) {
      handleNext();
      return;
    }

    if (!user) {
      setSubmitError('Please sign in with Google before submitting your registration.');
      return;
    }

    const payload: RegistrationFormInput = {
      ...form,
      meritSS1: '0',
      meritSS2: '0',
    };

    const result = validateRegistration(payload);
    if (!result.valid) {
      setErrors(result.errors);
      if (STEP_FIELDS[1].some((f) => result.errors[f])) setStep(1);
      else if (STEP_FIELDS[2].some((f) => result.errors[f])) setStep(2);
      return;
    }

    setSubmitting(true);
    setSubmitError(null);
    try {
      const nameToShow = payload.inGameName.trim();
      await onSubmitRegistration(payload);
      setSubmittedName(nameToShow);
      setErrors({});
      setForm(INITIAL_FORM);
      setStep(1);
    } catch (error) {
      setSubmitError(
        error instanceof Error
          ? 'Could not save your registration right now. Please try again.'
          : 'Submission failed.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const parsedS3 = parseMeritInput(form.meritSS3);

  const contactPlaceholder =
    form.contactMethod === 'Discord'
      ? 'e.g. your_username'
      : form.contactMethod === 'WhatsApp'
        ? 'e.g. +62 812 3456 7890'
        : 'Select Discord or WhatsApp above';

  const inputClass = (hasError: boolean) =>
    `mt-2 w-full rounded-md border bg-[#0f0d0b] px-4 py-3 text-sm text-[#f5f0e6] placeholder:text-[#7c7366] focus:outline-none transition-colors ${
      hasError
        ? 'border-[#d4513f] focus:border-[#d4513f]'
        : 'border-[rgba(245,240,230,0.16)] focus:border-[#e8be5a]'
    }`;

  return (
    <main className="mx-auto max-w-[920px] px-5 py-12 sm:px-8 sm:py-16 lg:px-10">
      {/* Page Title */}
      <div className="border-b border-[rgba(232,190,90,0.2)] pb-7">
        <p className="text-xs font-semibold tracking-[0.14em] text-[#e8be5a] uppercase">
          {ALLIANCE_CONFIG.serverDisplay} · Season 4 Intake
        </p>
        <h2 className="section-heading-gold mt-2 text-[clamp(2rem,3.4vw,2.75rem)] font-bold leading-[1.12] tracking-tight">
          Apply to {ALLIANCE_CONFIG.name}
        </h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#a89f92] sm:text-base">
          Three quick steps using your Season 3 merit only. Approved players are listed on the
          Pejuang page, while your contact handle stays private for alliance officers.
        </p>
      </div>

      {/* Google Sign-In Notice */}
      {authReady && !user && (
        <div className="mt-6 flex flex-col gap-4 border-b border-[rgba(245,240,230,0.1)] pb-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-[#e8be5a]">Sign in with Google to submit</p>
            <p className="mt-1 text-xs text-[#a89f92]">
              Prevents duplicate spam and lets you track approval status on Pejuang.
            </p>
          </div>
          <button
            type="button"
            onClick={signIn}
            className="gold-cta-button inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-md px-5 py-2.5 text-sm font-bold"
          >
            <LogIn aria-hidden="true" className="h-4 w-4" />
            Sign in with Google
          </button>
        </div>
      )}

      {(authError || submitError) && (
        <div
          role="alert"
          className="mt-6 rounded-md border border-[#d4513f]/60 bg-[rgba(70,22,18,0.45)] p-4 text-sm text-[#f7c5be]"
        >
          {submitError || authError}
        </div>
      )}

      {submittedName && (
        <div
          role="status"
          className="mt-6 flex flex-col gap-3 rounded-lg border border-[rgba(134,239,172,0.45)] bg-[rgba(16,38,28,0.5)] p-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-3">
            <CheckCircle2 aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-[#86efac]" />
            <div>
              <p className="text-sm font-semibold text-[#f5f0e6]">
                Registration submitted for {submittedName}
              </p>
              <p className="mt-0.5 text-xs text-[#a89f92]">
                Saved online. An officer will review your Season 3 merit shortly.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onGoToRoster}
            className="shrink-0 cursor-pointer whitespace-nowrap rounded-md border border-[#86efac]/55 px-3.5 py-1.5 text-xs font-semibold text-[#86efac] transition-colors hover:bg-[rgba(134,239,172,0.12)]"
          >
            Open Pejuang
          </button>
        </div>
      )}

      {/* Horizontal 3-Step Progress Rail */}
      <nav aria-label="Registration steps" className="mt-8 grid grid-cols-3 gap-2 sm:gap-4">
        {STEPS.map((item) => {
          const isCurrent = step === item.id;
          const isCompleted = step > item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleJumpStep(item.id)}
              aria-current={isCurrent ? 'step' : undefined}
              className={`group cursor-pointer border-b-2 pb-3 text-left transition-colors ${
                isCurrent
                  ? 'border-[#e8be5a]'
                  : isCompleted
                    ? 'border-[#e8be5a]/45 hover:border-[#e8be5a]'
                    : 'border-[rgba(245,240,230,0.12)] hover:border-[rgba(245,240,230,0.28)]'
              }`}
            >
              <div className="flex items-center gap-2">
                <span
                  className={`font-mono text-xs font-semibold tabular-nums ${
                    isCurrent || isCompleted ? 'text-[#e8be5a]' : 'text-[#7c7366]'
                  }`}
                >
                  {isCompleted ? '✓' : item.code}
                </span>
                <span
                  className={`truncate text-xs font-semibold sm:text-sm ${
                    isCurrent
                      ? 'text-[#f5f0e6]'
                      : isCompleted
                        ? 'text-[#f5f0e6]/80'
                        : 'text-[#a89f92]'
                  }`}
                >
                  {item.label}
                </span>
              </div>
            </button>
          );
        })}
      </nav>

      {/* Open Unboxed Guided Form Body */}
      <form noValidate onSubmit={handleSubmit} className="mt-10">
        {step === 1 && (
          <section aria-label="Step 1: Player Profile" className="space-y-7">
            <div>
              <h3
                className="text-xl font-bold text-[#f5f0e6]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                01. Player Profile
              </h3>
              <p className="mt-1 text-sm text-[#a89f92]">
                Enter the exact name and ID shown on your in-game profile.
              </p>
            </div>

            <div className="grid gap-6 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="inGameName" className="block text-sm font-medium text-[#f5f0e6]">
                  In-game name
                </label>
                <input
                  id="inGameName"
                  type="text"
                  maxLength={BLUEPRINT_LIMITS.inGameNameMax}
                  placeholder="Exact character name"
                  value={form.inGameName}
                  onChange={(e) => updateField('inGameName', e.target.value)}
                  className={inputClass(Boolean(errors.inGameName))}
                />
                {errors.inGameName && (
                  <p className="mt-1.5 text-xs text-[#f29b8e]">{errors.inGameName}</p>
                )}
              </div>

              <div>
                <label htmlFor="playerId" className="block text-sm font-medium text-[#f5f0e6]">
                  Player ID
                </label>
                <input
                  id="playerId"
                  type="text"
                  inputMode="numeric"
                  maxLength={BLUEPRINT_LIMITS.playerIdMax}
                  placeholder="Digits only"
                  value={form.playerId}
                  onChange={(e) => updateField('playerId', e.target.value)}
                  className={`${inputClass(Boolean(errors.playerId))} font-mono tabular-nums`}
                />
                {errors.playerId && (
                  <p className="mt-1.5 text-xs text-[#f29b8e]">{errors.playerId}</p>
                )}
              </div>

              <div>
                <label htmlFor="country" className="block text-sm font-medium text-[#f5f0e6]">
                  Country or region
                </label>
                <input
                  id="country"
                  type="text"
                  maxLength={BLUEPRINT_LIMITS.countryMax}
                  placeholder="e.g. Indonesia"
                  value={form.country}
                  onChange={(e) => updateField('country', e.target.value)}
                  className={inputClass(Boolean(errors.country))}
                />
                {errors.country && (
                  <p className="mt-1.5 text-xs text-[#f29b8e]">{errors.country}</p>
                )}
              </div>
            </div>
          </section>
        )}

        {step === 2 && (
          <section aria-label="Step 2: Server and Contact" className="space-y-7">
            <div>
              <h3
                className="text-xl font-bold text-[#f5f0e6]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                02. Server &amp; Private Contact
              </h3>
              <p className="mt-1 text-sm text-[#a89f92]">
                Select your current SS3 server and how officers should reach you privately.
              </p>
            </div>

            {/* Segmented Server Selector Buttons */}
            <div>
              <span className="block text-sm font-medium text-[#f5f0e6]">SS3 server</span>
              <div className="mt-2.5 grid grid-cols-2 gap-2.5 sm:grid-cols-5">
                {SERVER_OPTIONS.map((srv) => {
                  const selected = form.server === srv;
                  return (
                    <button
                      key={srv}
                      type="button"
                      onClick={() => updateField('server', srv as ServerCode)}
                      className={`cursor-pointer rounded-md border px-3 py-3 font-mono text-sm font-semibold transition-colors ${
                        selected
                          ? 'border-[#e8be5a] bg-[#e8be5a] text-[#0a0908]'
                          : 'border-[rgba(245,240,230,0.16)] bg-[#13110e] text-[#f5f0e6] hover:border-[#e8be5a]/70'
                      }`}
                    >
                      {srv}
                    </button>
                  );
                })}
              </div>
              {errors.server && <p className="mt-1.5 text-xs text-[#f29b8e]">{errors.server}</p>}
            </div>

            {/* Tactile Contact Method Cards */}
            <div>
              <span className="block text-sm font-medium text-[#f5f0e6]">Contact method</span>
              <div className="mt-2.5 grid gap-3 sm:grid-cols-2">
                {(['WhatsApp', 'Discord'] as ContactMethod[]).map((method) => {
                  const selected = form.contactMethod === method;
                  return (
                    <button
                      key={method}
                      type="button"
                      onClick={() => updateField('contactMethod', method)}
                      className={`flex cursor-pointer items-center justify-between rounded-md border px-4 py-3.5 text-left transition-colors ${
                        selected
                          ? 'border-[#e8be5a] bg-[rgba(232,190,90,0.12)] text-[#f5f0e6]'
                          : 'border-[rgba(245,240,230,0.16)] bg-[#13110e] text-[#a89f92] hover:border-[#e8be5a]/50 hover:text-[#f5f0e6]'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2.5 text-sm font-semibold">
                        {method === 'WhatsApp' && (
                          <MessageCircle aria-hidden="true" className="h-4 w-4 text-[#e8be5a]" />
                        )}
                        {method}
                      </span>
                      {selected && <Check aria-hidden="true" className="h-4 w-4 text-[#e8be5a]" />}
                    </button>
                  );
                })}
              </div>
              {errors.contactMethod && (
                <p className="mt-1.5 text-xs text-[#f29b8e]">{errors.contactMethod}</p>
              )}
            </div>

            <div>
              <label htmlFor="contact" className="block text-sm font-medium text-[#f5f0e6]">
                {form.contactMethod ? `${form.contactMethod} handle / number` : 'Contact handle'}
              </label>
              <input
                id="contact"
                type="text"
                maxLength={BLUEPRINT_LIMITS.contactMax}
                placeholder={contactPlaceholder}
                value={form.contact}
                onChange={(e) => updateField('contact', e.target.value)}
                className={inputClass(Boolean(errors.contact))}
              />
              {errors.contact && <p className="mt-1.5 text-xs text-[#f29b8e]">{errors.contact}</p>}
            </div>
          </section>
        )}

        {step === 3 && (
          <section aria-label="Step 3: Merit S3 and Review" className="space-y-7">
            <div>
              <h3
                className="text-xl font-bold text-[#f5f0e6]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                03. Season 3 Merit &amp; Review
              </h3>
              <p className="mt-1 text-sm text-[#a89f92]">
                We only collect your Season 3 Merit for Season 4 placement.
              </p>
            </div>

            {/* Dedicated Merit S3 Input */}
            <div>
              <div className="flex items-baseline justify-between gap-4">
                <label htmlFor="meritSS3" className="block text-sm font-medium text-[#f5f0e6]">
                  Merit S3
                </label>
                {parsedS3 !== null && (
                  <span className="font-mono text-xs font-semibold tabular-nums text-[#e8be5a]">
                    {formatNumber(parsedS3)} pts
                  </span>
                )}
              </div>
              <input
                id="meritSS3"
                type="text"
                inputMode="numeric"
                placeholder="e.g. 2500000"
                value={form.meritSS3}
                onChange={(e) => updateField('meritSS3', e.target.value)}
                className={`${inputClass(Boolean(errors.meritSS3))} py-4 font-mono text-xl font-bold tabular-nums text-[#e8be5a]`}
              />
              {errors.meritSS3 ? (
                <p className="mt-1.5 text-xs text-[#f29b8e]">{errors.meritSS3}</p>
              ) : (
                <p className="mt-1.5 text-xs text-[#a89f92]">
                  Whole numbers only (0 to 1,000,000,000).
                </p>
              )}
            </div>

            <div>
              <label htmlFor="notes" className="block text-sm font-medium text-[#f5f0e6]">
                Notes for officers (optional)
              </label>
              <textarea
                id="notes"
                rows={3}
                maxLength={BLUEPRINT_LIMITS.notesMax}
                value={form.notes}
                onChange={(e) => updateField('notes', e.target.value)}
                placeholder="Preferred warband time zone, troop focus, or experience"
                className={inputClass(Boolean(errors.notes))}
              />
              {errors.notes && <p className="mt-1.5 text-xs text-[#f29b8e]">{errors.notes}</p>}
            </div>

            {/* Compact Hairline Review Summary */}
            <div className="border-t border-[rgba(232,190,90,0.22)] pt-6">
              <p className="text-xs font-semibold tracking-[0.12em] text-[#e8be5a] uppercase">
                Application Summary
              </p>
              <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-4 text-sm sm:grid-cols-3">
                <div>
                  <dt className="text-xs text-[#a89f92]">Player</dt>
                  <dd className="mt-0.5 truncate font-semibold text-[#f5f0e6]">
                    {form.inGameName || '—'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#a89f92]">Player ID</dt>
                  <dd className="mt-0.5 font-mono tabular-nums text-[#f5f0e6]">
                    {form.playerId || '—'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#a89f92]">Server</dt>
                  <dd className="mt-0.5 font-mono text-[#f5f0e6]">{form.server || '—'}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[#a89f92]">Country</dt>
                  <dd className="mt-0.5 truncate text-[#f5f0e6]">{form.country || '—'}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[#a89f92]">
                    {form.contactMethod || 'Private Contact'}
                  </dt>
                  <dd className="mt-0.5 truncate text-[#f5f0e6]">{form.contact || '—'}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[#a89f92]">Merit S3</dt>
                  <dd className="mt-0.5 font-mono font-bold tabular-nums text-[#e8be5a]">
                    {parsedS3 !== null ? formatNumber(parsedS3) : '—'}
                  </dd>
                </div>
              </dl>
            </div>
          </section>
        )}

        {/* Navigation Actions Bar */}
        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-[rgba(245,240,230,0.1)] pt-6">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => setStep((step - 1) as FormStep)}
              className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-[rgba(245,240,230,0.18)] px-5 py-2.5 text-sm font-medium text-[#f5f0e6] transition-colors hover:border-[#e8be5a] hover:text-[#e8be5a]"
            >
              <ArrowLeft aria-hidden="true" className="h-4 w-4" />
              Back
            </button>
          ) : (
            <span className="font-mono text-xs text-[#a89f92]">{ALLIANCE_CONFIG.adminContactNote}</span>
          )}

          {step < 3 ? (
            <button
              key="btn-next"
              type="button"
              onClick={(e) => {
                e.preventDefault();
                handleNext();
              }}
              className="gold-cta-button inline-flex cursor-pointer items-center gap-2 rounded-md px-7 py-2.5 text-sm font-bold"
            >
              <span>Continue</span>
              <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </button>
          ) : (
            <button
              key="btn-submit"
              type="submit"
              disabled={submitting || !authReady}
              className="gold-cta-button inline-flex cursor-pointer items-center gap-2 rounded-md px-7 py-3 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting && <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />}
              Submit Registration
            </button>
          )}
        </div>
      </form>
    </main>
  );
}
