import { useMemo, useState } from 'react';
import {
  Check,
  Download,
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
import { PublicRosterEntry, RegistrationEntry, ServerCode } from '../types';
import {
  buildPublicRosterCsv,
  filterAndSortPublicRoster,
  filterAndSortRegistrations,
  formatNumber,
} from '../utils/allianceLogic';

interface RosterViewProps {
  roster: PublicRosterEntry[];
  registrations: RegistrationEntry[];
  loading: boolean;
  loadError: string | null;
  onApproveEntry: (entry: RegistrationEntry) => Promise<void>;
  onRejectEntry: (id: string) => Promise<void>;
  onDeleteRegistration: (id: string) => Promise<void>;
  onDeleteRosterEntry: (id: string) => Promise<void>;
  onGoToRegister: () => void;
}

type RosterTab = 'approved' | 'pending' | 'mine';

export function RosterView({
  roster,
  registrations,
  loading,
  loadError,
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
    () =>
      [...filterAndSortRegistrations(pendingEntries, { query, server: serverFilter })].sort(
        (a, b) => b.meritSS3 - a.meritSS3 || a.inGameName.localeCompare(b.inGameName),
      ),
    [pendingEntries, query, serverFilter],
  );

  const visibleMine = useMemo(
    () =>
      [...filterAndSortRegistrations(myEntries, { query, server: serverFilter })].sort(
        (a, b) => b.meritSS3 - a.meritSS3 || a.inGameName.localeCompare(b.inGameName),
      ),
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
                : `${roster.length} approved Pejuang`}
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
          className="mt-6 rounded-md border border-[#d4513f]/60 bg-[rgba(70,22,18,0.45)] p-4 text-sm text-[#f7c5be]"
        >
          {loadError}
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
                placeholder="Search name, ID, or country..."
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

        {/* Server Filter Controls */}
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
                ? `No members have been approved for ${ALLIANCE_CONFIG.name} (${ALLIANCE_CONFIG.serverDisplay}) yet. Submit the registration form to join Season 4.`
                : 'Try clearing your search keyword or selecting another SS3 server.'}
            </p>
            {roster.length === 0 && (
              <button
                type="button"
                onClick={onGoToRegister}
                className="gold-cta-button mt-6 cursor-pointer whitespace-nowrap rounded-md px-6 py-2.5 text-sm font-bold"
              >
                Register for {ALLIANCE_CONFIG.seasonTitle}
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
        /* Private Pending (Officer) or My Submissions (Member) Table */
        (() => {
          const rows = activeTab === 'pending' ? visiblePending : visibleMine;
          if (rows.length === 0) {
            return (
              <div className="mt-10 flex flex-col items-center justify-center rounded-lg border border-[rgba(232,190,90,0.2)] bg-[#13110e] px-6 py-20 text-center">
                <Users aria-hidden="true" className="h-9 w-9 text-[#e8be5a]/60" />
                <h3 className="mt-4 text-lg font-bold text-[#f5f0e6]">
                  {activeTab === 'pending' ? 'No pending registrations' : 'No submissions yet'}
                </h3>
                <p className="mt-2 max-w-md text-sm text-[#a89f92]">
                  {activeTab === 'pending'
                    ? 'All submitted registrations have been reviewed.'
                    : 'Submit the Season 4 registration form to track your review status here.'}
                </p>
              </div>
            );
          }

          return (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[780px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[rgba(232,190,90,0.28)] text-xs font-semibold tracking-wider text-[#e8be5a] uppercase">
                    <th scope="col" className="py-4 pr-4">
                      In-game Name
                    </th>
                    <th scope="col" className="px-4 py-4">
                      Server / ID
                    </th>
                    <th scope="col" className="px-4 py-4">
                      Contact (Private)
                    </th>
                    <th scope="col" className="px-4 py-4 text-right">
                      Merit S3
                    </th>
                    <th scope="col" className="px-4 py-4">
                      Status
                    </th>
                    <th scope="col" className="py-4 pl-4 text-right">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((entry) => (
                    <tr
                      key={entry.id}
                      className="border-b border-[rgba(245,240,230,0.08)] transition-colors hover:bg-[rgba(232,190,90,0.04)]"
                    >
                      <td className="py-4 pr-4">
                        <div className="font-semibold text-[#f5f0e6]">{entry.inGameName}</div>
                        <div className="text-xs text-[#a89f92]">{entry.country}</div>
                        {entry.notes && (
                          <div className="mt-0.5 max-w-[220px] truncate text-xs text-[#a89f92]/80">
                            {entry.notes}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-4 font-mono text-xs tabular-nums">
                        <div className="text-[#f5f0e6]">{entry.server}</div>
                        <div className="text-[#a89f92]">{entry.playerId}</div>
                      </td>
                      <td className="px-4 py-4 text-xs">
                        <span className="text-[#a89f92]">{entry.contactMethod}:</span>{' '}
                        <span className="text-[#f5f0e6]">{entry.contact}</span>
                      </td>
                      <td className="px-4 py-4 text-right font-mono text-sm font-semibold tabular-nums text-[#e8be5a]">
                        {formatNumber(entry.meritSS3)}
                      </td>
                      <td className="px-4 py-4 text-xs font-semibold capitalize">
                        <span
                          className={
                            entry.status === 'approved'
                              ? 'text-[#86efac]'
                              : entry.status === 'rejected'
                                ? 'text-[#f29b8e]'
                                : 'text-[#e8be5a]'
                          }
                        >
                          {entry.status}
                        </span>
                      </td>
                      <td className="py-4 pl-4 text-right">
                        <div className="inline-flex items-center justify-end gap-2">
                          {isAdmin && entry.status === 'pending' && (
                            <>
                              <button
                                type="button"
                                disabled={busyId === entry.id}
                                onClick={() => runAction(entry.id, () => onApproveEntry(entry))}
                                aria-label={`Approve ${entry.inGameName}`}
                                className="inline-flex cursor-pointer items-center gap-1 rounded border border-[rgba(134,239,172,0.5)] bg-[rgba(16,185,129,0.14)] px-2.5 py-1.5 text-xs font-semibold text-[#86efac] transition-colors hover:bg-[rgba(16,185,129,0.25)] disabled:opacity-50"
                              >
                                <Check aria-hidden="true" className="h-3.5 w-3.5" />
                                Approve
                              </button>
                              <button
                                type="button"
                                disabled={busyId === entry.id}
                                onClick={() => runAction(entry.id, () => onRejectEntry(entry.id))}
                                aria-label={`Reject ${entry.inGameName}`}
                                className="inline-flex cursor-pointer items-center justify-center rounded border border-[#d4513f]/45 bg-[rgba(212,81,63,0.1)] p-1.5 text-[#f29b8e] transition-colors hover:bg-[rgba(212,81,63,0.22)] disabled:opacity-50"
                              >
                                <X aria-hidden="true" className="h-3.5 w-3.5" />
                              </button>
                            </>
                          )}
                          {(isAdmin || entry.status === 'pending') && (
                            <button
                              type="button"
                              disabled={busyId === entry.id}
                              onClick={() =>
                                runAction(entry.id, () => onDeleteRegistration(entry.id))
                              }
                              aria-label={`Delete registration for ${entry.inGameName}`}
                              className="inline-flex cursor-pointer items-center justify-center rounded border border-[#d4513f]/45 bg-[rgba(212,81,63,0.1)] p-1.5 text-[#f29b8e] transition-colors hover:bg-[rgba(212,81,63,0.22)] disabled:opacity-50"
                            >
                              <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        })()
      )}
    </main>
  );
}
