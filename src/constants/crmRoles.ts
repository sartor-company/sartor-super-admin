import type { CrmTierType } from '../data/clients';

export type ProductAccessId = 'crm' | 'sc' | 'both';

export type CrmSeatRoleId =
  | 'ceo'
  | 'admin'
  | 'rep'
  | 'finance'
  | 'merch'
  | 'inv'
  | 'wh'
  | 'driver';

export type ScSeatRoleId = 'owner' | 'batch' | 'brand' | 'inv';

export type SeatRole = {
  id: string;
  label: string;
  seat?: 'revenue' | 'operational';
};

export const PRODUCT_ACCESS_OPTIONS: { id: ProductAccessId; label: string }[] = [
  { id: 'both', label: 'Sartor-Chain + CRM' },
  { id: 'crm', label: 'CRM Only' },
  { id: 'sc', label: 'SC DORA Only' },
];

export const CRM_SEAT_ROLES: SeatRole[] = [
  { id: 'ceo', label: 'CEO', seat: 'revenue' },
  { id: 'admin', label: 'Admin', seat: 'revenue' },
  { id: 'rep', label: 'Sales Rep', seat: 'revenue' },
  { id: 'finance', label: 'Finance', seat: 'revenue' },
  { id: 'merch', label: 'Merchandiser', seat: 'revenue' },
  { id: 'inv', label: 'Inventory Officer', seat: 'operational' },
  { id: 'wh', label: 'Warehouse Manager', seat: 'operational' },
  { id: 'driver', label: 'Driver', seat: 'operational' },
];

export const SC_SEAT_ROLES: SeatRole[] = [
  { id: 'owner', label: 'Account Owner' },
  { id: 'batch', label: 'Batch Admin' },
  { id: 'brand', label: 'Brand Manager' },
  { id: 'inv', label: 'Investigation Officer' },
];

const FIELD_IDS: CrmSeatRoleId[] = ['ceo', 'admin', 'rep', 'finance', 'merch'];
const DEPOT_IDS: CrmSeatRoleId[] = [
  'ceo',
  'admin',
  'rep',
  'finance',
  'merch',
  'inv',
  'wh',
  'driver',
];
const CRM360_IDS: CrmSeatRoleId[] = [
  'ceo',
  'admin',
  'rep',
  'inv',
  'wh',
  'driver',
  'merch',
];

export function productAccessOptionsForTier(
  tier: CrmTierType | null | undefined,
): { id: ProductAccessId; label: string }[] {
  if (tier === '360') return PRODUCT_ACCESS_OPTIONS;
  return [{ id: 'crm', label: 'CRM Only' }];
}

export function defaultProductAccess(tier: CrmTierType | null | undefined): ProductAccessId {
  return tier === '360' ? 'both' : 'crm';
}

export function crmRolesForTier(tier: CrmTierType | null | undefined): SeatRole[] {
  const ids =
    tier === '360' ? CRM360_IDS : tier === 'depot' ? DEPOT_IDS : FIELD_IDS;
  return CRM_SEAT_ROLES.filter((r) => ids.includes(r.id as CrmSeatRoleId));
}

export function scRolesForAccess(): SeatRole[] {
  return SC_SEAT_ROLES;
}

export function resolveCrmSeatRoleId(raw?: string | null): string {
  if (!raw) return '';
  const key = raw.trim().toLowerCase();
  const aliases: Record<string, string> = {
    ceo: 'ceo',
    'managing director': 'ceo',
    'ceo / managing director': 'ceo',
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
  };
  return aliases[key] || '';
}

export function resolveScSeatRoleId(raw?: string | null): string {
  if (!raw) return '';
  const key = raw.trim().toLowerCase();
  const aliases: Record<string, string> = {
    owner: 'owner',
    'account owner': 'owner',
    batch: 'batch',
    'batch admin': 'batch',
    brand: 'brand',
    'brand manager': 'brand',
    inv: 'inv',
    'investigation officer': 'inv',
  };
  return aliases[key] || '';
}

export function productAccessLabel(access?: string | null): string {
  if (access === 'both') return 'Sartor-Chain + CRM';
  if (access === 'sc') return 'SC DORA Only';
  if (access === 'crm') return 'CRM Only';
  return access || '—';
}
