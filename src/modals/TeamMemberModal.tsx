import { FormEvent, useEffect, useMemo, useState } from 'react';
import { platformApi } from '../api/platform';
import { FormRow2 } from '../components/patterns/FormGrid';
import { Button } from '../components/ui/Button';
import { FormGroup } from '../components/ui/FormGroup';
import { Modal, ModalFooter } from '../components/ui/Modal';
import {
  crmRolesForTier,
  defaultProductAccess,
  productAccessOptionsForTier,
  resolveCrmSeatRoleId,
  resolveScSeatRoleId,
  scRolesForAccess,
  type ProductAccessId,
} from '../constants/crmRoles';
import { useApp } from '../context/AppContext';
import { useModal } from '../context/ModalContext';
import { useToast } from '../context/ToastContext';
import { normalizeCrmTier } from '../utils/clientTier';

function splitName(full: string) {
  const parts = full.trim().split(/\s+/);
  if (parts.length <= 1) return { first: parts[0] || '', last: '' };
  return { first: parts[0], last: parts.slice(1).join(' ') };
}

export function TeamMemberModal() {
  const { isOpen, closeModal } = useModal();
  const { showToast } = useToast();
  const {
    teamMemberClientId,
    teamMemberEdit,
    notifyTeamReload,
    selectedClient,
  } = useApp();

  const tier = selectedClient ? normalizeCrmTier(selectedClient) : null;
  const accessOptions = useMemo(() => productAccessOptionsForTier(tier), [tier]);
  const accessLocked = tier !== '360';
  const crmRoleOptions = useMemo(() => crmRolesForTier(tier), [tier]);
  const scRoleOptions = useMemo(() => scRolesForAccess(), []);
  const hasPackage = !!(selectedClient?.crmEnabled || selectedClient?.crm || tier);

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [productAccess, setProductAccess] = useState<ProductAccessId>('crm');
  const [crmRole, setCrmRole] = useState('');
  const [scRole, setScRole] = useState('');
  const [saving, setSaving] = useState(false);

  const open = isOpen('teammember');
  const isEdit = Boolean(teamMemberEdit?.id);
  const close = () => closeModal('teammember');

  const needsCrm = productAccess === 'crm' || productAccess === 'both';
  const needsSc = productAccess === 'sc' || productAccess === 'both';

  useEffect(() => {
    if (!open) {
      setFirstName('');
      setLastName('');
      setEmail('');
      setProductAccess(defaultProductAccess(tier));
      setCrmRole('');
      setScRole('');
      return;
    }

    const accessDefault =
      (teamMemberEdit?.productAccess as ProductAccessId | undefined) ||
      defaultProductAccess(tier);
    const access =
      accessOptions.some((o) => o.id === accessDefault) ? accessDefault : accessOptions[0]?.id || 'crm';

    setProductAccess(access);

    if (teamMemberEdit) {
      const { first, last } = splitName(teamMemberEdit.name);
      setFirstName(first);
      setLastName(last);
      setEmail(teamMemberEdit.email);
      const resolvedCrm =
        resolveCrmSeatRoleId(teamMemberEdit.roleId || teamMemberEdit.role) ||
        crmRoleOptions[0]?.id ||
        '';
      const resolvedSc =
        resolveScSeatRoleId(teamMemberEdit.consoleRole || '') ||
        scRoleOptions[0]?.id ||
        '';
      setCrmRole(resolvedCrm);
      setScRole(resolvedSc);
    } else {
      setCrmRole(crmRoleOptions[0]?.id || '');
      setScRole(scRoleOptions[0]?.id || '');
    }
  }, [open, teamMemberEdit, tier, accessOptions, crmRoleOptions, scRoleOptions]);

  useEffect(() => {
    if (!needsCrm) setCrmRole('');
    else if (!crmRole && crmRoleOptions[0]) setCrmRole(crmRoleOptions[0].id);
  }, [needsCrm, crmRole, crmRoleOptions]);

  useEffect(() => {
    if (!needsSc) setScRole('');
    else if (!scRole && scRoleOptions[0]) setScRole(scRoleOptions[0].id);
  }, [needsSc, scRole, scRoleOptions]);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!teamMemberClientId) {
      showToast('Client context missing.', 'error');
      return;
    }
    if (!hasPackage) {
      showToast('Assign a CRM package before inviting seats.', 'error');
      return;
    }
    const fullName = `${firstName.trim()} ${lastName.trim()}`.trim();
    if (!fullName || !email.trim()) {
      showToast('Name and email are required.', 'error');
      return;
    }
    if (needsCrm && !crmRole) {
      showToast('Select a CRM role.', 'error');
      return;
    }
    if (needsSc && !scRole) {
      showToast('Select an SC DORA role.', 'error');
      return;
    }

    const body: Record<string, unknown> = {
      fullName,
      productAccess,
      userRole: needsCrm ? crmRole : undefined,
      consoleRole: needsSc ? scRole : undefined,
    };

    setSaving(true);
    try {
      if (isEdit && teamMemberEdit) {
        await platformApi.patchClientUser(teamMemberClientId, teamMemberEdit.id, body);
        showToast('Team member updated.', 'success');
      } else {
        await platformApi.createClientUser(teamMemberClientId, {
          ...body,
          email: email.trim(),
        });
        showToast('Team member added. Welcome email sent.', 'success');
      }
      notifyTeamReload();
      close();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not save team member.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const title = teamMemberEdit
    ? isEdit
      ? `Edit Member — ${teamMemberEdit.name}`
      : `Team Member — ${teamMemberEdit.name}`
    : 'Add Team Member';

  const tierHint =
    tier === '360'
      ? 'CRM 360 — unlimited seats · assign CRM and/or SC DORA access'
      : tier === 'depot'
        ? 'CRM Depot — CRM Only · min 5 seats · operational roles allowed'
        : tier === 'field'
          ? 'CRM Field — CRM Only · min 3 revenue seats · no operational roles'
          : 'No CRM package on this client';

  const canSubmit =
    hasPackage &&
    !saving &&
    (!needsCrm || !!crmRole) &&
    (!needsSc || !!scRole);

  return (
    <Modal open={open} onClose={close} title={title}>
      <form onSubmit={onSubmit}>
        <FormRow2>
          <FormGroup label="First Name *">
            <input
              className="inp"
              placeholder="First name"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              disabled={saving}
              required
            />
          </FormGroup>
          <FormGroup label="Last Name *">
            <input
              className="inp"
              placeholder="Last name"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              disabled={saving}
            />
          </FormGroup>
        </FormRow2>
        <FormGroup label="Email (login) *">
          <input
            className="inp"
            type="email"
            placeholder="name@clientdomain.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={saving || isEdit}
            required
          />
          <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 6 }}>
            One email can access CRM only, SC DORA only, or both (CRM 360).
          </div>
        </FormGroup>

        <FormGroup label="Product Access *">
          <select
            className="inp"
            value={productAccess}
            onChange={(e) => setProductAccess(e.target.value as ProductAccessId)}
            disabled={saving || accessLocked || !hasPackage}
            required
          >
            {accessOptions.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>
          <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 6 }}>
            {accessLocked
              ? 'Field / Depot seats are CRM Only.'
              : 'CRM 360 — choose one app or both.'}
          </div>
        </FormGroup>

        <FormRow2>
          {needsCrm ? (
            <FormGroup label="CRM Role *">
              <select
                className="inp"
                value={crmRole}
                onChange={(e) => setCrmRole(e.target.value)}
                disabled={saving || crmRoleOptions.length === 0}
                required
              >
                {crmRoleOptions.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                    {opt.seat === 'operational' ? ' (Operational)' : ' (Revenue)'}
                  </option>
                ))}
              </select>
            </FormGroup>
          ) : (
            <FormGroup label="CRM Role">
              <select className="inp" value="" disabled>
                <option value="">Not applicable (SC DORA only)</option>
              </select>
            </FormGroup>
          )}

          {needsSc ? (
            <FormGroup label="SC DORA Role *">
              <select
                className="inp"
                value={scRole}
                onChange={(e) => setScRole(e.target.value)}
                disabled={saving || scRoleOptions.length === 0}
                required
              >
                {scRoleOptions.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </FormGroup>
          ) : (
            <FormGroup label="SC DORA Role">
              <select className="inp" value="" disabled>
                <option value="">Not applicable (CRM only)</option>
              </select>
            </FormGroup>
          )}
        </FormRow2>

        <div style={{ fontSize: 11, color: 'var(--text3)', marginBottom: 14 }}>{tierHint}</div>

        <ModalFooter>
          <Button type="button" variant="secondary" onClick={close} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" className="bacc" disabled={!canSubmit}>
            {saving ? 'Saving…' : isEdit ? 'Save Changes' : 'Add Member'}
          </Button>
        </ModalFooter>
      </form>
    </Modal>
  );
}
