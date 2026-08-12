import type { CrmTierType } from '../data/clients';

/** CRM seat roles from SC-DOC-CRM-PRD-004 ADD-002 §3 (CEO is account owner, not invited). */
export type CrmSeatRoleId =
  | 'admin'
  | 'rep'
  | 'finance'
  | 'merch'
  | 'inv'
  | 'wh'
  | 'driver';

export type CrmSeatRole = {
  id: CrmSeatRoleId;
  label: string;
  seat: 'revenue' | 'operational';
};

export const CRM_SEAT_ROLES: CrmSeatRole[] = [
  { id: 'admin', label: 'Admin', seat: 'revenue' },
  { id: 'rep', label: 'Sales Representative', seat: 'revenue' },
  { id: 'finance', label: 'Finance Manager', seat: 'revenue' },
  { id: 'merch', label: 'Merchandiser', seat: 'revenue' },
  { id: 'inv', label: 'Inventory Officer', seat: 'operational' },
  { id: 'wh', label: 'Warehouse Manager', seat: 'operational' },
  { id: 'driver', label: 'Driver', seat: 'operational' },
];

const FIELD_IDS: CrmSeatRoleId[] = ['admin', 'rep', 'finance', 'merch'];

export function crmRolesForTier(tier: CrmTierType | null | undefined): CrmSeatRole[] {
  if (tier === 'depot' || tier === '360') return CRM_SEAT_ROLES;
  return CRM_SEAT_ROLES.filter((r) => FIELD_IDS.includes(r.id));
}

export function resolveCrmSeatRoleId(raw?: string | null): CrmSeatRoleId | '' {
  if (!raw) return '';
  const key = raw.trim().toLowerCase();
  const aliases: Record<string, CrmSeatRoleId | ''> = {
    admin: 'admin',
    'crm admin': 'admin',
    rep: 'rep',
    'sales rep': 'rep',
    'sales representative': 'rep',
    finance: 'finance',
    'finance manager': 'finance',
    merch: 'merch',
    merchandiser: 'merch',
    inv: 'inv',
    'inventory officer': 'inv',
    'inventory manager': 'inv',
    wh: 'wh',
    'warehouse manager': 'wh',
    manager: 'wh',
    driver: 'driver',
    user: '',
    'batch admin': '',
    'brand manager': '',
  };
  if (Object.prototype.hasOwnProperty.call(aliases, key)) return aliases[key];
  const hit = CRM_SEAT_ROLES.find((r) => r.label.toLowerCase() === key);
  return hit?.id || '';
}

export function productAccessLabel(client: {
  crmEnabled?: boolean;
  scEnabled?: boolean;
  services?: { scdora?: boolean; crm?: boolean };
} | null): string {
  if (!client) return '—';
  const hasCrm = !!(client.crmEnabled || client.services?.crm);
  const hasSc =
    client.services?.scdora === false
      ? false
      : client.scEnabled !== false;
  if (hasCrm && hasSc) return 'Sartor-Chain + CRM';
  if (hasCrm) return 'CRM';
  if (hasSc) return 'Sartor-Chain';
  return '—';
}
