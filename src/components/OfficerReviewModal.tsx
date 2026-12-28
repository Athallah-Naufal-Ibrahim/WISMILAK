import { FormEvent, useEffect, useState } from 'react';
import { Check, ImageOff, Loader2, X, ZoomIn, ZoomOut } from 'lucide-react';
import { ALLIANCE_CONFIG, SERVER_OPTIONS } from '../data/alliance';
import {
  ApprovalValidationErrors,
  RegistrationEntry,
  RosterApprovalInput,
  ServerCode,
} from '../types';
import {
  BLUEPRINT_LIMITS,
  formatNumber,
  parseMeritInput,
  validateRosterApproval,
} from '../utils/allianceLogic';

interface OfficerReviewModalProps {
  entry: RegistrationEntry;
  busy: boolean;
  onClose: () => void;
  onApprove: (entry: RegistrationEntry, verified: RosterApprovalInput) => Promise<void>;
  onReject: (id: string) => Promise<void>;
}

export function OfficerReviewModal({
  entry,
  busy,
  onClose,
  onApprove,
  onReject,
}: OfficerReviewModalProps) {
  const [form, setForm] = useState<RosterApprovalInput>({
    inGameName: entry.inGameName ?? '',
    playerId: entry.playerId ?? '',
    server: entry.server ?? ALLIANCE_CONFIG.homeServerCode,
    country: entry.country ?? '',
    meritSS3: entry.meritSS3 !== undefined ? String(entry.meritSS3) : '',
  });
  const [errors, setErrors] = useState<ApprovalValidationErrors>({});
  const [actionError, setActionError] = useState<string | null>(null);
  const [zoomed, setZoomed] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [busy, onClose]);

  const updateField = <K extends keyof RosterApprovalInput>(
    field: K,
    value: RosterApprovalInput[K],
  ) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
    if (actionError) setActionError(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validation = validateRosterApproval(form);
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }

    setActionError(null);
    try {
      await onApprove(entry, form);
      onClose();
    } catch {
      setActionError('Could not approve this submission right now. Please try again.');
    }
  };

  const handleReject = async () => {
    setActionError(null);
    try {
      await onReject(entry.id);
      onClose();
    } catch {
      setActionError('Could not reject this submission right now. Please try again.');
    }
  };

  const parsedS3 = parseMeritInput(form.meritSS3);

  const inputClass = (hasError: boolean) =>
    `mt-1.5 w-full rounded-md border bg-[#0f0d0b] px-3.5 py-2.5 text-sm text-[#f5f0e6] placeholder:text-[#7c7366] focus:outline-none transition-colors ${
      hasError
        ? 'border-[#d4513f] focus:border-[#d4513f]'
        : 'border-[rgba(245,240,230,0.16)] focus:border-[#e8be5a]'
    }`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Verify account screenshot and approve Pejuang"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0a0908]/88 p-3 backdrop-blur-sm sm:p-6"
      onClick={() => !busy && onClose()}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92vh] w-full max-w-[1160px] flex-col overflow-hidden rounded-lg border border-[rgba(232,190,90,0.35)] bg-[#13110e] shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[rgba(245,240,230,0.12)] px-5 py-4">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.12em] text-[#e8be5a] uppercase">
              Officer Verification
            </p>
            <h3 className="mt-0.5 text-lg font-bold text-[#f5f0e6]">
              Review Account Screenshot
            </h3>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            aria-label="Close review modal"
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-md border border-[rgba(245,240,230,0.18)] text-[#a89f92] transition-colors hover:border-[#e8be5a] hover:text-[#e8be5a] disabled:opacity-50"
          >
            <X aria-hidden="true" className="h-4 w-4" />
          </button>
        </div>

        {/* Body: Screenshot Left, Verified Form Right */}
        <div className="grid flex-1 overflow-y-auto lg:grid-cols-[1.25fr_1fr]">
          {/* Screenshot Viewer */}
          <div className="flex flex-col border-b border-[rgba(245,240,230,0.1)] bg-[#0a0908] lg:border-b-0 lg:border-r">
            {entry.screenshotDataUrl ? (
              <>
                <div className="flex items-center justify-between border-b border-[rgba(245,240,230,0.08)] px-4 py-2 text-xs text-[#a89f92]">
                  <span className="font-mono tabular-nums">
                    {entry.screenshotWidth ?? '—'}×{entry.screenshotHeight ?? '—'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setZoomed((z) => !z)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded border border-[rgba(245,240,230,0.18)] px-2.5 py-1 text-xs font-medium text-[#f5f0e6] hover:border-[#e8be5a] hover:text-[#e8be5a]"
                  >
                    {zoomed ? (
                      <>
                        <ZoomOut aria-hidden="true" className="h-3.5 w-3.5" />
                        Fit screen
                      </>
                    ) : (
                      <>
                        <ZoomIn aria-hidden="true" className="h-3.5 w-3.5" />
                        Zoom in
                      </>
                    )}
                  </button>
                </div>
                <div className="max-h-[420px] flex-1 overflow-auto p-3 lg:max-h-[68vh]">
                  <img
                    src={entry.screenshotDataUrl}
                    alt="Applicant submitted game account screenshot"
                    onClick={() => setZoomed((z) => !z)}
                    className={`cursor-zoom-in rounded border border-[rgba(245,240,230,0.1)] ${
                      zoomed
                        ? 'max-w-none cursor-zoom-out'
                        : 'mx-auto max-h-[62vh] w-full object-contain'
                    }`}
                  />
                </div>
              </>
            ) : (
              <div className="flex flex-1 flex-col items-center justify-center px-6 py-16 text-center">
                <ImageOff aria-hidden="true" className="h-8 w-8 text-[#a89f92]/60" />
                <p className="mt-3 text-sm font-semibold text-[#f5f0e6]">
                  No screenshot attached
                </p>
                <p className="mt-1 max-w-xs text-xs text-[#a89f92]">
                  This is a legacy text submission. Confirm details before approving.
                </p>
                {(entry.contactMethod || entry.contact) && (
                  <p className="mt-3 font-mono text-xs text-[#e8be5a]">
                    {entry.contactMethod}: {entry.contact}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Officer Input Form */}
          <form noValidate onSubmit={handleSubmit} className="flex flex-col justify-between p-5 sm:p-6">
            <div className="space-y-4">
              <p className="text-xs leading-relaxed text-[#a89f92]">
                Read the applicant&apos;s screenshot and enter the verified details to publish onto
                the public <span className="font-semibold text-[#f5f0e6]">Pejuang</span> list.
              </p>

              {actionError && (
                <div
                  role="alert"
                  className="rounded-md border border-[#d4513f]/60 bg-[rgba(70,22,18,0.45)] p-3 text-xs text-[#f7c5be]"
                >
                  {actionError}
                </div>
              )}

              <div>
                <label htmlFor="verifyName" className="block text-xs font-medium text-[#f5f0e6]">
                  In-game name
                </label>
                <input
                  id="verifyName"
                  type="text"
                  maxLength={BLUEPRINT_LIMITS.inGameNameMax}
                  placeholder="Exact name shown in screenshot"
                  value={form.inGameName}
                  onChange={(e) => updateField('inGameName', e.target.value)}
                  className={inputClass(Boolean(errors.inGameName))}
                />
                {errors.inGameName && (
                  <p className="mt-1 text-xs text-[#f29b8e]">{errors.inGameName}</p>
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="verifyId" className="block text-xs font-medium text-[#f5f0e6]">
                    Player ID
                  </label>
                  <input
                    id="verifyId"
                    type="text"
                    inputMode="numeric"
                    maxLength={BLUEPRINT_LIMITS.playerIdMax}
                    placeholder="Digits only"
                    value={form.playerId}
                    onChange={(e) => updateField('playerId', e.target.value)}
                    className={`${inputClass(Boolean(errors.playerId))} font-mono tabular-nums`}
                  />
                  {errors.playerId && (
                    <p className="mt-1 text-xs text-[#f29b8e]">{errors.playerId}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="verifyCountry" className="block text-xs font-medium text-[#f5f0e6]">
                    Country / Region
                  </label>
                  <input
                    id="verifyCountry"
                    type="text"
                    maxLength={BLUEPRINT_LIMITS.countryMax}
                    placeholder="e.g. Indonesia"
                    value={form.country}
                    onChange={(e) => updateField('country', e.target.value)}
                    className={inputClass(Boolean(errors.country))}
                  />
                  {errors.country && (
                    <p className="mt-1 text-xs text-[#f29b8e]">{errors.country}</p>
                  )}
                </div>
              </div>

              <div>
                <span className="block text-xs font-medium text-[#f5f0e6]">SS3 Server</span>
                <div className="mt-1.5 grid grid-cols-3 gap-2 sm:grid-cols-5">
                  {SERVER_OPTIONS.map((srv) => {
                    const selected = form.server === srv;
                    return (
                      <button
                        key={srv}
                        type="button"
                        onClick={() => updateField('server', srv as ServerCode)}
                        className={`cursor-pointer rounded border px-2 py-2 font-mono text-xs font-semibold transition-colors ${
                          selected
                            ? 'border-[#e8be5a] bg-[#e8be5a] text-[#0a0908]'
                            : 'border-[rgba(245,240,230,0.16)] bg-[#0f0d0b] text-[#f5f0e6] hover:border-[#e8be5a]/60'
                        }`}
                      >
                        {srv.replace('SS3-', '')}
                      </button>
                    );
                  })}
                </div>
                {errors.server && <p className="mt-1 text-xs text-[#f29b8e]">{errors.server}</p>}
              </div>

              <div>
                <div className="flex items-baseline justify-between gap-2">
                  <label htmlFor="verifyMerit" className="block text-xs font-medium text-[#f5f0e6]">
                    Merit S3
                  </label>
                  {parsedS3 !== null && (
                    <span className="font-mono text-xs font-semibold tabular-nums text-[#e8be5a]">
                      {formatNumber(parsedS3)}
                    </span>
                  )}
                </div>
                <input
                  id="verifyMerit"
                  type="text"
                  inputMode="numeric"
                  placeholder="e.g. 2500000"
                  value={form.meritSS3}
                  onChange={(e) => updateField('meritSS3', e.target.value)}
                  className={`${inputClass(Boolean(errors.meritSS3))} font-mono font-bold tabular-nums text-[#e8be5a]`}
                />
                {errors.meritSS3 && (
                  <p className="mt-1 text-xs text-[#f29b8e]">{errors.meritSS3}</p>
                )}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[rgba(245,240,230,0.1)] pt-5">
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleReject()}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#d4513f]/50 bg-[rgba(212,81,63,0.1)] px-3.5 py-2 text-xs font-semibold text-[#f29b8e] transition-colors hover:bg-[rgba(212,81,63,0.22)] disabled:opacity-50"
              >
                <X aria-hidden="true" className="h-3.5 w-3.5" />
                Reject
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={onClose}
                  className="cursor-pointer rounded-md border border-[rgba(245,240,230,0.18)] px-3.5 py-2 text-xs font-medium text-[#f5f0e6] transition-colors hover:border-[#e8be5a] disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="gold-cta-button inline-flex cursor-pointer items-center gap-1.5 rounded-md px-4 py-2 text-xs font-bold disabled:opacity-60"
                >
                  {busy ? (
                    <Loader2 aria-hidden="true" className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Check aria-hidden="true" className="h-3.5 w-3.5" />
                  )}
                  Approve &amp; Publish
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
