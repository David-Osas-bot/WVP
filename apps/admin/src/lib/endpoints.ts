// Matches apps/api/src/routes/admin.ts and orgs.ts. Every list response is { items: [...] }.
export const E = {
  me: '/api/me', // { user, isAdmin, role, org }
  orgs: (status: 'pending' | 'approved' | 'suspended') => `/api/admin/organizations?status=${status}`,
  orgStatus: (id: string) => `/api/admin/organizations/${id}/status`, // POST { status }
  verifications: '/api/admin/verifications',
  check: (id: string) => `/api/admin/checks/${id}`, // PATCH { status, summary?, source? }
  disputes: (status?: string) => `/api/admin/disputes${status ? `?status=${status}` : ''}`,
  dispute: (id: string) => `/api/admin/disputes/${id}`, // PATCH { status, resolution_note? }
};
