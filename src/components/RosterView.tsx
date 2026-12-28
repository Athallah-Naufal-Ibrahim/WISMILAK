import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Download,
  Eye,
  ImageOff,
  Loader2,
  LogIn,
  LogOut,
  Search,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { ALLIANCE_CONFIG, SERVER_OPTIONS } from '../data/alliance';
import { useAuth } from '../context/AuthContext';
import {
  PublicRosterEntry,
  RegistrationEntry,
  RosterApprovalInput,
  ServerCode,
} from '../types';
import {
  buildPublicRosterCsv,
  filterAndSortPublicRoster,
  filterAndSortRegistrations,
  formatNumber,
} from '../utils/allianceLogic';
import { OfficerReviewModal } from './OfficerReviewModal';

interface RosterViewProps {
  roster: PublicRosterEntry[];
  registrations: RegistrationEntry[];
  loading: boolean;
  loadError: string | null;
  onRetry?: () => void;
  onApproveEntry: (entry: RegistrationEntry, verified: RosterApprovalInput) => Promise<void>;
  onRejectEntry: (id: string) => Promise<void>;
  onDeleteRegistration: (id: string) => Promise<void>;
  onDeleteRosterEntry: (id: string) => Promise<void>;
  onGoToRegister: () => void;
}

type RosterTab = 'approved' | 'pending' | 'mine';

function formatSubmittedDate(iso?: string): string {
  if (!iso) return 'Just now';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Recent';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(d);
}

export function RosterView({
  roster,
  registrations,
  loading,
  loadError,
  onRetry,
  onApproveEntry,
  onRejectEntry,
  onDeleteRegistration,
  onDeleteRosterEntry,
  onGoToRegister,
}: RosterViewProps) {
  const { user, isAdmin, signIn, logOut } = useAuth();
  const [query, setQuery] = useState('');
  const [serverFilter, setServerFilter] = useState<ServerCode | 'ALL'>('ALL');
  const [tab, setTab] = useState<RosterTab>('approved');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [reviewEntry, setReviewEntry] = useState<RegistrationEntry | null>(null);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!lightboxUrl) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxUrl(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxUrl]);

  const pendingEntries = useMemo(
    () => registrations.filter((r) => r.status === 'pending'),
    [registrations],
  );
  const myEntries = useMemo(
    () => (user ? registrations.filter((r) => r.ownerId === user.uid) : []),
    [registrations, user],
  );

  const visibleApproved = useMemo(
    () =>
      [...filterAndSortPublicRoster(roster, { query, server: serverFilter })].sort(
        (a, b) => b.meritSS3 - a.meritSS3 || a.inGameName.localeCompare(b.inGameName),
      ),
    [roster, query, serverFilter],
  );

  const visiblePending = useMemo(
    () => filterAndSortRegistrations(pendingEntries, { query, server: serverFilter }),
    [pendingEntries, query, serverFilter],
  );

  const visibleMine = useMemo(
    () => filterAndSortRegistrations(myEntries, { query, server: serverFilter }),
    [myEntries, query, serverFilter],
  );

  const activeTab: RosterTab =
    tab === 'pending' && !isAdmin ? 'approved' : tab === 'mine' && !user ? 'approved' : tab;

  const handleExportCsv = () => {
    const csv = buildPublicRosterCsv(visibleApproved);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'wismilak-s3005-pejuang-season4.csv';
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const runAction = async (id: string, action: () => Promise<void>) => {
    setBusyId(id);
    try {
      await action();
    } finally {
      setBusyId(null);
    }
  };

  return (
    <main className="mx-auto max-w-[1280px] px-5 py-12 sm:px-8 sm:py-16 lg:px-10">
      {/* Editorial Header Row */}
      <div className="flex flex-col gap-6 border-b border-[rgba(232,190,90,0.2)] pb-8 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold tracking-[0.14em] text-[#e8be5a] uppercase">
            {ALLIANCE_CONFIG.serverDisplay} · Alliance Squad
          </p>
          <h2 className="section-heading-gold mt-2 text-[clamp(2rem,3.4vw,2.6rem)] font-bold tracking-tight">
            Pejuang {ALLIANCE_CONFIG.seasonTitle}
          </h2>
          <p className="mt-1.5 text-sm text-[#a89f92]">
            {loading
              ? 'Loading Pejuang list...'
              : roster.length === 0
                ? 'No approved Pejuang yet'
                : `${roster.length} verified Pejuang`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <div className="flex shrink-0 items-baseline gap-2.5 border-r border-[rgba(245,240,230,0.14)] pr-5">
            <span
              data-testid="approved-count"
              className="font-mono text-3xl font-bold tabular-nums text-[#e8be5a]"
            >
              {loading ? '—' : roster.length}
            </span>
            <span className="text-xs font-medium text-[#a89f92]">approved</span>
          </div>

          {user ? (
            <button
              type="button"
              onClick={logOut}
              className="inline-flex shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap rounded-md border border-[rgba(245,240,230,0.18)] bg-[#13110e] px-3.5 py-2 text-xs font-semibold text-[#f5f0e6] transition-colors hover:border-[#e8be5a] hover:text-[#e8be5a]"
            >
              {isAdmin && <ShieldCheck aria-hidden="true" className="h-3.5 w-3.5 text-[#e8be5a]" />}
              <span className="max-w-[160px] truncate">{user.displayName || user.email}</span>
              <LogOut aria-hidden="true" className="h-3.5 w-3.5 text-[#a89f92]" />
            </button>
          ) : (
            <button
              type="button"
              onClick={signIn}
              className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md border border-[rgba(232,190,90,0.5)] bg-[rgba(232,190,90,0.08)] px-3.5 py-2 text-xs font-semibold text-[#e8be5a] transition-colors hover:bg-[rgba(232,190,90,0.16)]"
            >
              <LogIn aria-hidden="true" className="h-3.5 w-3.5" />
              Officer / Member Sign In
            </button>
          )}
        </div>
      </div>

      {loadError && (
        <div
          role="alert"
          className="mt-6 flex flex-col gap-3 rounded-md border border-[#d4513f]/60 bg-[rgba(70,22,18,0.45)] p-4 text-sm text-[#f7c5be] sm:flex-row sm:items-center sm:justify-between"
        >
          <span>{loadError}</span>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="shrink-0 cursor-pointer whitespace-nowrap rounded-md border border-[#f29b8e]/60 px-3.5 py-1.5 text-xs font-semibold text-[#f7c5be] transition-colors hover:bg-[rgba(212,81,63,0.2)]"
            >
              Retry
            </button>
          )}
        </div>
      )}

      {/* Flat Hairline Filter & Tab Bar */}
      <div className="mt-8 flex flex-col gap-5 border-b border-[rgba(245,240,230,0.1)] pb-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="inline-flex w-fit flex-wrap gap-1 rounded-md border border-[rgba(245,240,230,0.12)] bg-[#13110e] p-1">
            <button
              type="button"
              onClick={() => setTab('approved')}
              className={`cursor-pointer whitespace-nowrap rounded px-4 py-1.5 text-sm font-medium transition-colors ${
                activeTab === 'approved'
                  ? 'bg-[#e8be5a] font-semibold text-[#0a0908]'
                  : 'text-[#a89f92] hover:text-[#f5f0e6]'
              }`}
            >
              Approved ({roster.length})
            </button>

            {isAdmin && (
              <button
                type="button"
                onClick={() => setTab('pending')}
                className={`cursor-pointer whitespace-nowrap rounded px-4 py-1.5 text-sm font-medium transition-colors ${
                  activeTab === 'pending'
                    ? 'bg-[#e8be5a] font-semibold text-[#0a0908]'
                    : 'text-[#a89f92] hover:text-[#f5f0e6]'
                }`}
              >
                Pending ({pendingEntries.length})
              </button>
            )}

            {user && !isAdmin && (
              <button
                type="button"
                onClick={() => setTab('mine')}
                className={`cursor-pointer whitespace-nowrap rounded px-4 py-1.5 text-sm font-medium transition-colors ${
                  activeTab === 'mine'
                    ? 'bg-[#e8be5a] font-semibold text-[#0a0908]'
                    : 'text-[#a89f92] hover:text-[#f5f0e6]'
                }`}
              >
                My Submissions ({myEntries.length})
              </button>
            )}
          </div>

          <div className="flex flex-1 flex-col gap-3 sm:max-w-[420px] sm:flex-row sm:items-center sm:justify-end">
            <div className="relative flex-1">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#a89f92]"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                aria-label="Search Pejuang by name, ID, or country"
                placeholder={
                  activeTab === 'approved'
                    ? 'Search name, ID, or country...'
                    : 'Search submission ID or name...'
                }
                className="w-full rounded-md border border-[rgba(245,240,230,0.16)] bg-[#13110e] py-2 pl-9 pr-3 text-sm text-[#f5f0e6] placeholder:text-[#7c7366] focus:border-[#e8be5a] focus:outline-none"
              />
            </div>

            {activeTab === 'approved' && visibleApproved.length > 0 && (
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-md border border-[rgba(232,190,90,0.45)] bg-[rgba(232,190,90,0.08)] px-3.5 py-2 text-xs font-semibold text-[#e8be5a] transition-colors hover:bg-[rgba(232,190,90,0.16)]"
              >
                <Download aria-hidden="true" className="h-3.5 w-3.5" />
                Export CSV
              </button>
            )}
          </div>
        </div>

        {/* Server Filter Controls (Public Approved List) */}
        {activeTab === 'approved' && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 text-xs font-medium text-[#a89f92]">Server:</span>
            <button
              type="button"
              onClick={() => setServerFilter('ALL')}
              className={`cursor-pointer whitespace-nowrap rounded px-3 py-1 text-xs font-medium transition-colors ${
                serverFilter === 'ALL'
                  ? 'bg-[rgba(232,190,90,0.18)] text-[#e8be5a]'
                  : 'text-[#a89f92] hover:bg-[rgba(245,240,230,0.06)] hover:text-[#f5f0e6]'
              }`}
            >
              All
            </button>
            {SERVER_OPTIONS.map((srv) => (
              <button
                key={srv}
                type="button"
                onClick={() => setServerFilter(srv)}
                className={`cursor-pointer whitespace-nowrap rounded px-3 py-1 font-mono text-xs font-medium transition-colors ${
                  serverFilter === srv
                    ? 'bg-[rgba(232,190,90,0.18)] text-[#e8be5a]'
                    : 'text-[#a89f92] hover:bg-[rgba(245,240,230,0.06)] hover:text-[#f5f0e6]'
                }`}
              >
                {srv}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Loading State */}
      {loading ? (
        <div className="mt-10 flex flex-col items-center justify-center rounded-lg border border-[rgba(245,240,230,0.1)] bg-[#13110e] px-6 py-20 text-center">
          <Loader2 aria-hidden="true" className="h-6 w-6 animate-spin text-[#e8be5a]" />
          <p className="mt-3 text-sm text-[#a89f92]">Syncing Pejuang from database...</p>
        </div>
      ) : activeTab === 'approved' ? (
        visibleApproved.length === 0 ? (
          <div className="mt-10 flex flex-col items-center justify-center rounded-lg border border-[rgba(232,190,90,0.2)] bg-[#13110e] px-6 py-20 text-center">
            <Users aria-hidden="true" className="h-9 w-9 text-[#e8be5a]/60" />
            <h3 className="mt-4 text-lg font-bold text-[#f5f0e6]">
              {roster.length === 0 ? 'No approved Pejuang yet' : 'No matching Pejuang found'}
            </h3>
            <p className="mt-2 max-w-md text-sm text-[#a89f92]">
              {roster.length === 0
                ? `No members have been verified for ${ALLIANCE_CONFIG.name} (${ALLIANCE_CONFIG.serverDisplay}) yet. Upload your account screenshot to apply for Season 4.`
                : 'Try clearing your search keyword or selecting another SS3 server.'}
            </p>
            {roster.length === 0 && (
              <button
                type="button"
                onClick={onGoToRegister}
                className="gold-cta-button mt-6 cursor-pointer whitespace-nowrap rounded-md px-6 py-2.5 text-sm font-bold"
              >
                Upload Screenshot to Join
              </button>
            )}
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[680px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[rgba(232,190,90,0.28)] text-xs font-semibold tracking-wider text-[#e8be5a] uppercase">
                  <th scope="col" className="py-4 pr-4">
                    #
                  </th>
                  <th scope="col" className="px-4 py-4">
                    In-game Name
                  </th>
                  <th scope="col" className="px-4 py-4">
                    Player ID
                  </th>
                  <th scope="col" className="px-4 py-4">
                    Server
                  </th>
                  <th scope="col" className="px-4 py-4">
                    Country
                  </th>
                  <th scope="col" className="py-4 pl-4 text-right">
                    Merit S3
                  </th>
                  {isAdmin && (
                    <th scope="col" className="py-4 pl-4 text-right">
                      Actions
                    </th>
                  )}
                </tr>
              </thead>
              <tbody>
                {visibleApproved.map((member, index) => (
                  <tr
                    key={member.id}
                    className="border-b border-[rgba(245,240,230,0.08)] transition-colors hover:bg-[rgba(232,190,90,0.04)]"
                  >
                    <td className="py-4 pr-4 font-mono text-xs tabular-nums text-[#a89f92]">
                      {index + 1}
                    </td>
                    <td className="px-4 py-4 font-semibold text-[#f5f0e6]">{member.inGameName}</td>
                    <td className="px-4 py-4 font-mono text-xs tabular-nums text-[#a89f92]">
                      {member.playerId}
                    </td>
                    <td className="px-4 py-4 font-mono text-xs text-[#f5f0e6]">{member.server}</td>
                    <td className="px-4 py-4 text-[#f5f0e6]/90">{member.country}</td>
                    <td className="py-4 pl-4 text-right">
                      <span className="font-mono text-sm font-semibold tabular-nums text-[#e8be5a]">
                        {formatNumber(member.meritSS3)}
                      </span>
                    </td>
                    {isAdmin && (
                      <td className="py-4 pl-4 text-right">
                        <button
                          type="button"
                          disabled={busyId === member.id}
                          onClick={() => runAction(member.id, () => onDeleteRosterEntry(member.id))}
                          aria-label={`Remove ${member.inGameName} from Pejuang list`}
                          className="inline-flex cursor-pointer items-center justify-center rounded border border-[#d4513f]/45 bg-[rgba(212,81,63,0.1)] p-1.5 text-[#f29b8e] transition-colors hover:bg-[rgba(212,81,63,0.22)] disabled:opacity-50"
                        >
                          <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : (
        /* Private Screenshot Submissions Grid (Officer Pending / Member Mine) */
        (() => {
          const rows = activeTab === 'pending' ? visiblePending : visibleMine;
          if (rows.length === 0) {
            return (
              <div className="mt-10 flex flex-col items-center justify-center rounded-lg border border-[rgba(232,190,90,0.2)] bg-[#13110e] px-6 py-20 text-center">
                <Users aria-hidden="true" className="h-9 w-9 text-[#e8be5a]/60" />
                <h3 className="mt-4 text-lg font-bold text-[#f5f0e6]">
                  {activeTab === 'pending' ? 'No pending screenshots' : 'No submissions yet'}
                </h3>
                <p className="mt-2 max-w-md text-sm text-[#a89f92]">
                  {activeTab === 'pending'
                    ? 'All uploaded account screenshots have been reviewed.'
                    : 'Upload your in-game account screenshot to apply for Season 4.'}
                </p>
                {activeTab === 'mine' && (
                  <button
                    type="button"
                    onClick={onGoToRegister}
                    className="gold-cta-button mt-6 cursor-pointer whitespace-nowrap rounded-md px-6 py-2.5 text-sm font-bold"
                  >
                    Upload Screenshot
                  </button>
                )}
              </div>
            );
          }

          return (
            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {rows.map((entry) => {
                const isLegacy = !entry.screenshotDataUrl;
                return (
                  <article
                    key={entry.id}
                    className="flex flex-col overflow-hidden rounded-lg border border-[rgba(245,240,230,0.12)] bg-[#13110e] transition-colors hover:border-[rgba(232,190,90,0.45)]"
                  >
                    {/* Screenshot Thumbnail */}
                    {entry.screenshotDataUrl ? (
                      <button
                        type="button"
                        onClick={() =>
                          isAdmin && entry.status === 'pending'
                            ? setReviewEntry(entry)
                            : setLightboxUrl(entry.screenshotDataUrl ?? null)
                        }
                        aria-label={`View screenshot submission ${entry.id}`}
                        className="group relative aspect-[16/10] w-full cursor-pointer overflow-hidden bg-[#0a0908]"
                      >
                        <img
                          src={entry.screenshotDataUrl}
                          alt={`Account screenshot ${entry.id}`}
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                        />
                        <div className="absolute inset-0 flex items-center justify-center bg-[#0a0908]/0 transition-colors group-hover:bg-[#0a0908]/45">
                          <span className="inline-flex items-center gap-1.5 rounded-md border border-[rgba(245,240,230,0.3)] bg-[#0a0908]/85 px-3 py-1.5 text-xs font-semibold text-[#f5f0e6] opacity-0 transition-opacity group-hover:opacity-100">
                            <Eye aria-hidden="true" className="h-3.5 w-3.5 text-[#e8be5a]" />
                            {isAdmin && entry.status === 'pending' ? 'Review' : 'Enlarge'}
                          </span>
                        </div>
                      </button>
                    ) : (
                      <div className="flex aspect-[16/10] w-full flex-col items-center justify-center bg-[#0a0908] px-4 text-center">
                        <ImageOff aria-hidden="true" className="h-6 w-6 text-[#a89f92]/60" />
                        <p className="mt-2 text-xs font-semibold text-[#f5f0e6]">
                          {entry.inGameName || 'Legacy submission'}
                        </p>
                        {entry.playerId && (
                          <p className="mt-0.5 font-mono text-[11px] text-[#a89f92]">
                            {entry.server} · {entry.playerId}
                          </p>
                        )}
                      </div>
                    )}

                    {/* Meta + Actions */}
                    <div className="flex flex-1 flex-col justify-between gap-4 p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate font-mono text-xs text-[#f5f0e6]">
                            {entry.inGameName || entry.id}
                          </p>
                          <p className="mt-0.5 text-[11px] text-[#a89f92]">
                            {formatSubmittedDate(entry.createdAt)}
                            {isLegacy && entry.meritSS3 !== undefined
                              ? ` · S3 ${formatNumber(entry.meritSS3)}`
                              : ''}
                          </p>
                        </div>
                        <span
                          className={`shrink-0 text-xs font-semibold capitalize ${
                            entry.status === 'approved'
                              ? 'text-[#86efac]'
                              : entry.status === 'rejected'
                                ? 'text-[#f29b8e]'
                                : 'text-[#e8be5a]'
                          }`}
                        >
                          {entry.status}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2 border-t border-[rgba(245,240,230,0.08)] pt-3">
                        {isAdmin && entry.status === 'pending' ? (
                          <button
                            type="button"
                            disabled={busyId === entry.id}
                            onClick={() => setReviewEntry(entry)}
                            className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-md border border-[rgba(232,190,90,0.6)] bg-[rgba(232,190,90,0.12)] px-3 py-1.5 text-xs font-semibold text-[#e8be5a] transition-colors hover:bg-[rgba(232,190,90,0.2)] disabled:opacity-50"
                          >
                            <Check aria-hidden="true" className="h-3.5 w-3.5" />
                            Review &amp; Approve
                          </button>
                        ) : (
                          <span className="text-[11px] text-[#a89f92]">
                            {entry.status === 'pending'
                              ? 'Waiting for officer check'
                              : entry.status === 'approved'
                                ? 'Verified on Pejuang'
                                : 'Submission rejected'}
                          </span>
                        )}

                        <div className="flex items-center gap-1.5">
                          {isAdmin && entry.status === 'pending' && (
                            <button
                              type="button"
                              disabled={busyId === entry.id}
                              onClick={() => runAction(entry.id, () => onRejectEntry(entry.id))}
                              aria-label={`Reject submission ${entry.id}`}
                              className="inline-flex cursor-pointer items-center justify-center rounded border border-[#d4513f]/45 bg-[rgba(212,81,63,0.1)] p-1.5 text-[#f29b8e] transition-colors hover:bg-[rgba(212,81,63,0.22)] disabled:opacity-50"
                            >
                              <X aria-hidden="true" className="h-3.5 w-3.5" />
                            </button>
                          )}
                          {(isAdmin || entry.status === 'pending') && (
                            <button
                              type="button"
                              disabled={busyId === entry.id}
                              onClick={() =>
                                runAction(entry.id, () => onDeleteRegistration(entry.id))
                              }
                              aria-label={`Delete submission ${entry.id}`}
                              className="inline-flex cursor-pointer items-center justify-center rounded border border-[#d4513f]/45 bg-[rgba(212,81,63,0.1)] p-1.5 text-[#f29b8e] transition-colors hover:bg-[rgba(212,81,63,0.22)] disabled:opacity-50"
                            >
                              <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          );
        })()
      )}

      {/* Officer Side-by-Side Verification Modal */}
      {reviewEntry && (
        <OfficerReviewModal
          entry={reviewEntry}
          busy={busyId === reviewEntry.id}
          onClose={() => setReviewEntry(null)}
          onApprove={(entry, verified) =>
            runAction(entry.id, () => onApproveEntry(entry, verified))
          }
          onReject={(id) => runAction(id, () => onRejectEntry(id))}
        />
      )}

      {/* Member / Officer Quick Fullscreen Lightbox */}
      {lightboxUrl && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Account screenshot fullscreen preview"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0a0908]/92 p-4 backdrop-blur-sm"
          onClick={() => setLightboxUrl(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxUrl(null)}
            aria-label="Close preview"
            className="absolute right-4 top-4 inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-md border border-[rgba(245,240,230,0.25)] bg-[#13110e] text-[#f5f0e6] hover:border-[#e8be5a] hover:text-[#e8be5a]"
          >
            <X aria-hidden="true" className="h-5 w-5" />
          </button>
          <img
            src={lightboxUrl}
            alt="Full-size submitted account screenshot"
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] max-w-[94vw] rounded-md border border-[rgba(232,190,90,0.3)] object-contain"
          />
        </div>
      )}
    </main>
  );
}
