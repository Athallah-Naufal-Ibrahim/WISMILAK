import { ChangeEvent, DragEvent, FormEvent, useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  ImagePlus,
  Loader2,
  LogIn,
  Maximize2,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { ALLIANCE_CONFIG } from '../data/alliance';
import { useAuth } from '../context/AuthContext';
import { ScreenshotSubmissionInput } from '../types';
import { formatFileSize, validateScreenshotSubmission } from '../utils/allianceLogic';
import { CompressedScreenshot, compressAccountScreenshot } from '../utils/imageCompression';

interface RegistrationViewProps {
  onSubmitRegistration: (input: ScreenshotSubmissionInput) => Promise<void>;
  onGoToRoster: () => void;
}

const SCREENSHOT_CHECKLIST = [
  { label: 'Name & ID', detail: 'Exact in-game name and numeric Player ID clearly legible.' },
  { label: 'Server', detail: 'Your current SS3 server code visible (e.g. SS3-005).' },
  { label: 'Merit S3', detail: 'Season 3 Merit total shown uncropped and unedited.' },
];

export function RegistrationView({
  onSubmitRegistration,
  onGoToRoster,
}: RegistrationViewProps) {
  const { user, authReady, authError, signIn } = useAuth();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [preview, setPreview] = useState<CompressedScreenshot | null>(null);
  const [processing, setProcessing] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submittedOk, setSubmittedOk] = useState(false);
  const [zoomOpen, setZoomOpen] = useState(false);

  useEffect(() => {
    if (!zoomOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setZoomOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [zoomOpen]);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setProcessing(true);
    setFileError(null);
    setSubmitError(null);
    setSubmittedOk(false);
    try {
      const compressed = await compressAccountScreenshot(file);
      const check = validateScreenshotSubmission(compressed);
      if (!check.valid) {
        setFileError(check.error ?? 'Invalid screenshot.');
        setPreview(null);
        return;
      }
      setPreview(compressed);
    } catch (error) {
      setFileError(
        error instanceof Error
          ? error.message
          : 'Could not process this screenshot. Please try another file.',
      );
      setPreview(null);
    } finally {
      setProcessing(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    void handleFile(event.target.files?.[0]);
  };

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    void handleFile(event.dataTransfer.files?.[0]);
  };

  const clearPreview = () => {
    setPreview(null);
    setFileError(null);
    setSubmitError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!user) {
      setSubmitError('Please sign in with Google before submitting your screenshot.');
      return;
    }

    const check = validateScreenshotSubmission(preview);
    if (!check.valid || !preview) {
      setFileError(check.error ?? 'Please upload a screenshot of your game account.');
      return;
    }

    setSubmitting(true);
    setSubmitError(null);
    try {
      await onSubmitRegistration({
        screenshotDataUrl: preview.screenshotDataUrl,
        screenshotWidth: preview.screenshotWidth,
        screenshotHeight: preview.screenshotHeight,
      });
      setPreview(null);
      setFileError(null);
      setSubmittedOk(true);
    } catch (error) {
      setSubmitError(
        error instanceof Error
          ? 'Could not upload your screenshot right now. Please try again.'
          : 'Submission failed.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="mx-auto max-w-[920px] px-5 py-9 sm:px-8 sm:py-11 lg:px-10">
      {/* Page Title */}
      <div className="border-b border-[rgba(232,190,90,0.2)] pb-5">
        <p className="text-xs font-semibold tracking-[0.14em] text-[#e8be5a] uppercase">
          {ALLIANCE_CONFIG.serverDisplay} · Season 4 Intake
        </p>
        <h2 className="section-heading-gold mt-1.5 text-[clamp(1.85rem,3vw,2.45rem)] font-bold leading-[1.12] tracking-tight">
          Apply to {ALLIANCE_CONFIG.name}
        </h2>
        <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-[#a89f92]">
          Upload one clear screenshot of your in-game account profile. Officers verify your name,
          ID, server, and Season 3 Merit directly from the image to prevent fake entries.
        </p>
      </div>

      {/* Google Sign-In Notice */}
      {authReady && !user && (
        <div className="mt-5 flex flex-col gap-3 border-b border-[rgba(245,240,230,0.1)] pb-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-[#e8be5a]">Sign in with Google to submit</p>
            <p className="mt-1 text-xs text-[#a89f92]">
              Prevents duplicate spam and keeps your uploaded screenshot private to officers only.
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

      {(authError || submitError || fileError) && (
        <div
          role="alert"
          className="mt-6 rounded-md border border-[#d4513f]/60 bg-[rgba(70,22,18,0.45)] p-4 text-sm text-[#f7c5be]"
        >
          {fileError || submitError || authError}
        </div>
      )}

      {submittedOk && (
        <div
          role="status"
          className="mt-6 flex flex-col gap-3 rounded-lg border border-[rgba(134,239,172,0.45)] bg-[rgba(16,38,28,0.5)] p-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-3">
            <CheckCircle2 aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-[#86efac]" />
            <div>
              <p className="text-sm font-semibold text-[#f5f0e6]">
                Screenshot submitted for verification
              </p>
              <p className="mt-0.5 text-xs text-[#a89f92]">
                Saved privately. Once an officer checks your profile, you will appear on Pejuang.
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

      {/* Screenshot Upload Form */}
      <form noValidate onSubmit={handleSubmit} className="mt-6">
        <div className="flex items-baseline justify-between gap-4">
          <label
            htmlFor="accountScreenshot"
            className="text-sm font-semibold tracking-[0.06em] text-[#f5f0e6] uppercase"
          >
            Account Screenshot
          </label>
          <span className="font-mono text-xs text-[#a89f92]">JPG · PNG · WebP</span>
        </div>

        {processing ? (
          <div className="mt-2.5 flex min-h-[210px] flex-col items-center justify-center rounded-lg border border-dashed border-[#e8be5a]/60 bg-[#13110e] px-6 py-10 text-center">
            <Loader2 aria-hidden="true" className="h-7 w-7 animate-spin text-[#e8be5a]" />
            <p className="mt-4 text-sm font-semibold text-[#f5f0e6]">Optimizing screenshot...</p>
            <p className="mt-1 text-xs text-[#a89f92]">
              Keeping text crisp while preparing it for secure upload.
            </p>
          </div>
        ) : preview ? (
          <div className="mt-3 overflow-hidden rounded-lg border border-[rgba(232,190,90,0.4)] bg-[#13110e]">
            <div className="relative bg-[#0a0908]">
              <img
                src={preview.screenshotDataUrl}
                alt="Uploaded game account screenshot preview"
                className="mx-auto max-h-[460px] w-full object-contain"
              />
              <button
                type="button"
                onClick={() => setZoomOpen(true)}
                aria-label="Inspect uploaded screenshot full screen"
                className="absolute right-3 top-3 inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[rgba(245,240,230,0.22)] bg-[#0a0908]/85 px-3 py-1.5 text-xs font-semibold text-[#f5f0e6] backdrop-blur-sm transition-colors hover:border-[#e8be5a] hover:text-[#e8be5a]"
              >
                <Maximize2 aria-hidden="true" className="h-3.5 w-3.5" />
                Enlarge
              </button>
            </div>

            <div className="flex flex-col gap-3 border-t border-[rgba(245,240,230,0.1)] px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2.5 text-xs text-[#a89f92]">
                <CheckCircle2 aria-hidden="true" className="h-4 w-4 shrink-0 text-[#86efac]" />
                <span className="font-semibold text-[#f5f0e6]">Ready to submit</span>
                <span className="font-mono tabular-nums">
                  {preview.screenshotWidth}×{preview.screenshotHeight} ·{' '}
                  {formatFileSize(preview.approxBytes)}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <label className="relative inline-flex cursor-pointer items-center gap-1.5 overflow-hidden rounded-md border border-[rgba(245,240,230,0.2)] px-3 py-1.5 text-xs font-semibold text-[#f5f0e6] transition-colors hover:border-[#e8be5a] hover:text-[#e8be5a]">
                  <RefreshCw aria-hidden="true" className="h-3.5 w-3.5" />
                  <span>Replace</span>
                  <input
                    ref={fileInputRef}
                    id="accountScreenshot"
                    type="file"
                    accept="image/*"
                    onChange={handleFileChange}
                    aria-label="Replace account screenshot"
                    className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                  />
                </label>
                <button
                  type="button"
                  onClick={clearPreview}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#d4513f]/45 bg-[rgba(212,81,63,0.08)] px-3 py-1.5 text-xs font-semibold text-[#f29b8e] transition-colors hover:bg-[rgba(212,81,63,0.2)]"
                >
                  <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                  Remove
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={`relative mt-2.5 flex min-h-[210px] cursor-pointer flex-col items-center justify-center overflow-hidden rounded-lg border border-dashed px-6 py-9 text-center transition-colors ${
              isDragging
                ? 'border-[#e8be5a] bg-[rgba(232,190,90,0.08)]'
                : 'border-[rgba(232,190,90,0.34)] bg-[#13110e] hover:border-[#e8be5a]/70'
            }`}
          >
            {/* Native transparent file input overlay so Android browsers & WebViews always handle the tap directly */}
            <input
              ref={fileInputRef}
              id="accountScreenshot"
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              aria-label="Choose account screenshot"
              className="absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0"
            />
            <div className="pointer-events-none flex h-11 w-11 items-center justify-center rounded-full border border-[rgba(232,190,90,0.4)] bg-[rgba(232,190,90,0.08)] text-[#e8be5a]">
              <ImagePlus aria-hidden="true" className="h-5 w-5" />
            </div>
            <p className="pointer-events-none mt-3 text-base font-bold text-[#f5f0e6]">
              Tap or drop your account screenshot here
            </p>
            <p className="pointer-events-none mt-1 max-w-md text-sm text-[#a89f92]">
              No forms to fill out. Just pick a screenshot showing your profile details and Season 3
              Merit.
            </p>
            <span
              aria-hidden="true"
              className="pointer-events-none mt-5 inline-flex items-center gap-2 rounded-md border border-[rgba(232,190,90,0.65)] bg-[rgba(232,190,90,0.12)] px-5 py-2.5 text-sm font-semibold text-[#e8be5a]"
            >
              <Upload className="h-4 w-4" />
              Choose Screenshot
            </span>
          </div>
        )}

        {/* Quiet Hairline Verification Guide */}
        <div className="mt-9 grid gap-5 border-t border-[rgba(245,240,230,0.1)] pt-7 sm:grid-cols-3">
          {SCREENSHOT_CHECKLIST.map((item, idx) => (
            <div key={item.label}>
              <p className="font-mono text-xs font-semibold tabular-nums text-[#e8be5a]">
                0{idx + 1} · {item.label}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#a89f92]">{item.detail}</p>
            </div>
          ))}
        </div>

        {/* Privacy Note + Submit Bar */}
        <div className="mt-9 flex flex-col gap-4 border-t border-[rgba(245,240,230,0.1)] pt-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5 text-xs text-[#a89f92]">
            <ShieldCheck aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-[#e8be5a]" />
            <span>
              Screenshots stay private for officers only — never published on Pejuang.
              <span className="mt-0.5 block font-mono text-[11px] text-[#7c7366]">
                {ALLIANCE_CONFIG.adminContactNote}
              </span>
            </span>
          </div>

          <button
            type="submit"
            disabled={submitting || processing || !authReady}
            className="gold-cta-button inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-md px-7 py-3 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting && <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />}
            Submit Screenshot
          </button>
        </div>
      </form>

      {/* Fullscreen Zoom Preview Modal */}
      {zoomOpen && preview && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Full-size screenshot preview"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0a0908]/92 p-4 backdrop-blur-sm"
          onClick={() => setZoomOpen(false)}
        >
          <button
            type="button"
            onClick={() => setZoomOpen(false)}
            aria-label="Close preview"
            className="absolute right-4 top-4 inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-md border border-[rgba(245,240,230,0.25)] bg-[#13110e] text-[#f5f0e6] hover:border-[#e8be5a] hover:text-[#e8be5a]"
          >
            <X aria-hidden="true" className="h-5 w-5" />
          </button>
          <img
            src={preview.screenshotDataUrl}
            alt="Full-size uploaded game account screenshot"
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] max-w-[94vw] rounded-md border border-[rgba(232,190,90,0.3)] object-contain"
          />
        </div>
      )}
    </main>
  );
}
