export type CheckStatus = 'pending' | 'in_progress' | 'verified' | 'unable_to_verify' | 'disputed' | 'corrected';
export type OrgType = 'business' | 'household' | 'agency';

export interface Me {
  user: { id: string; email?: string };
  isAdmin: boolean;
  role: 'owner' | 'admin' | 'member' | null;
  org: { id: string; name: string; type: OrgType; status: 'pending' | 'approved' | 'suspended'; rc_number: string | null } | null;
}

export interface VerificationListItem {
  id: string;
  reference_code: string;
  candidate_full_name: string;
  role_title: string;
  purpose: string;
  status: string;
  created_at: string;
  verification_checks: { type: string; status: CheckStatus }[];
}

export interface Report {
  reference_code: string;
  generated_at: string;
  prepared_for: string | null;
  candidate: { full_name: string; other_names: string[]; role_applied_for: string };
  checks: { type: string; label: string; status: CheckStatus; source: string | null; summary: string | null; checked_at: string | null }[];
  sources_checked: { check: string; source: string | null; checked_at: string | null }[];
  employer_responses: {
    company: string;
    employment_confirmed: boolean | null;
    role: string | null;
    start: string | null;
    end: string | null;
    comment: string | null;
    comment_label: string;
    responded_at: string | null;
  }[];
  limitations: string[];
  candidate_rights: string;
}
