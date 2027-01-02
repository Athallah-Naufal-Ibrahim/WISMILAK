import { getAuthToken } from '../firebase';
import {
  PublicRosterEntry,
  RegistrationEntry,
  RosterApprovalInput,
  ScreenshotSubmissionInput,
} from '../types';

export class ApiError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

async function apiRequest<T>(
  url: string,
  options: RequestInit & { requireAuth?: boolean } = {},
): Promise<T> {
  const { requireAuth = false, headers = {}, ...rest } = options;
  const finalHeaders: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(headers as Record<string, string>),
  };

  if (requireAuth) {
    const token = await getAuthToken();
    if (!token) {
      throw new ApiError('Please sign in with Google first.', 401, 'AUTH_REQUIRED');
    }
    finalHeaders.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(url, {
    ...rest,
    headers: finalHeaders,
  });

  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const errObj = payload && typeof payload === 'object' ? (payload as { error?: string; code?: string }) : {};
    throw new ApiError(
      errObj.error || `Request failed (${response.status})`,
      response.status,
      errObj.code,
    );
  }

  return payload as T;
}

export async function fetchMe(): Promise<{ uid: string; email: string; isAdmin: boolean }> {
  return apiRequest('/api/auth/me', { method: 'GET', requireAuth: true });
}

export async function fetchPublicRoster(): Promise<PublicRosterEntry[]> {
  const data = await apiRequest<{ entries: PublicRosterEntry[] }>('/api/roster', { method: 'GET' });
  return Array.isArray(data.entries) ? data.entries : [];
}

export async function fetchRegistrations(): Promise<RegistrationEntry[]> {
  const data = await apiRequest<{ entries: RegistrationEntry[] }>('/api/registrations', {
    method: 'GET',
    requireAuth: true,
  });
  return Array.isArray(data.entries) ? data.entries : [];
}

export async function submitRegistrationToApi(input: ScreenshotSubmissionInput): Promise<string> {
  const data = await apiRequest<{ id: string }>('/api/registrations', {
    method: 'POST',
    requireAuth: true,
    body: JSON.stringify(input),
  });
  return data.id;
}

export async function approveRegistrationAtomically(
  entryId: string,
  verified: RosterApprovalInput,
): Promise<void> {
  await apiRequest(`/api/registrations/${encodeURIComponent(entryId)}/approve`, {
    method: 'POST',
    requireAuth: true,
    body: JSON.stringify(verified),
  });
}

export async function rejectRegistration(regId: string): Promise<void> {
  await apiRequest(`/api/registrations/${encodeURIComponent(regId)}/reject`, {
    method: 'PATCH',
    requireAuth: true,
  });
}

export async function deleteRegistration(regId: string): Promise<void> {
  await apiRequest(`/api/registrations/${encodeURIComponent(regId)}`, {
    method: 'DELETE',
    requireAuth: true,
  });
}

export async function deleteRosterEntry(memberId: string): Promise<void> {
  await apiRequest(`/api/roster/${encodeURIComponent(memberId)}`, {
    method: 'DELETE',
    requireAuth: true,
  });
}
