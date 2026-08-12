import { FormEvent, useEffect, useMemo, useState } from 'react';
import { platformApi } from '../api/platform';
import { FormRow2 } from '../components/patterns/FormGrid';
import { Button } from '../components/ui/Button';
import { FormGroup } from '../components/ui/FormGroup';
import { Modal, ModalFooter } from '../components/ui/Modal';
import {
  crmRolesForTier,
  productAccessLabel,
  resolveCrmSeatRoleId,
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
  const roleOptions = useMemo(() => crmRolesForTier(tier), [tier]);
  const accessLabel = productAccessLabel(selectedClient);
  const hasCrmPackage = !!(selectedClient?.crmEnabled || selectedClient?.crm || tier);

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<string>('');
  const [saving, setSaving] = useState(false);

  const open = isOpen('teammember');
  const isEdit = Boolean(teamMemberEdit?.id);
  const close = () => closeModal('teammember');

  useEffect(() => {
    if (!open) {
      setFirstName('');
      setLastName('');
      setEmail('');
      setRole('');
      return;
    }
    const defaultRole = roleOptions[0]?.id || '';
    if (teamMemberEdit) {
      const { first, last } = splitName(teamMemberEdit.name);
      setFirstName(first);
      setLastName(last);
      setEmail(teamMemberEdit.email);
      const resolved = resolveCrmSeatRoleId(teamMemberEdit.role);
      setRole(
        resolved && roleOptions.some((r) => r.id === resolved) ? resolved : defaultRole,
      );
    } else {
      setRole(defaultRole);
    }
  }, [open, teamMemberEdit, roleOptions]);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!teamMemberClientId) {
      showToast('Client context missing.', 'error');
      return;
    }
    if (!hasCrmPackage) {
      showToast('Assign a CRM package before inviting CRM team seats.', 'error');
      return;
    }
    const fullName = `${firstName.trim()} ${lastName.trim()}`.trim();
    if (!fullName || !email.trim()) {
      showToast('Name and email are required.', 'error');
      return;
    }
    if (!role) {
      showToast('Select a CRM role for this package.', 'error');
      return;
    }

    setSaving(true);
    try {
      if (isEdit && teamMemberEdit) {
        await platformApi.patchClientUser(teamMemberClientId, teamMemberEdit.id, {
          fullName,
          userRole: role,
        });
        showToast('Team member updated.', 'success');
      } else {
        await platformApi.createClientUser(teamMemberClientId, {
          fullName,
          email: email.trim(),
          userRole: role,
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
      ? 'CRM 360 — revenue + operational roles'
      : tier === 'depot'
        ? 'CRM Depot — revenue + operational roles'
        : tier === 'field'
          ? 'CRM Field — revenue roles only'
          : 'No CRM package on this client';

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
        </FormGroup>
        <FormRow2>
          <FormGroup label="CRM Role *">
            <select
              className="inp"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              disabled={saving || !hasCrmPackage || roleOptions.length === 0}
              required
            >
              {!hasCrmPackage || roleOptions.length === 0 ? (
                <option value="">No CRM roles available</option>
              ) : (
                roleOptions.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                    {opt.seat === 'operational' ? ' (operational)' : ''}
                  </option>
                ))
              )}
            </select>
            <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 6 }}>{tierHint}</div>
          </FormGroup>
          <FormGroup label="Product Access">
            <select className="inp" value={accessLabel} disabled>
              <option value={accessLabel}>{accessLabel}</option>
            </select>
            <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 6 }}>
              From client package — not editable here
            </div>
          </FormGroup>
        </FormRow2>
        <ModalFooter>
          <Button type="button" variant="secondary" onClick={close} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" className="bacc" disabled={saving || !hasCrmPackage || !role}>
            {saving ? 'Saving…' : isEdit ? 'Save Changes' : 'Add Member'}
          </Button>
        </ModalFooter>
      </form>
    </Modal>
  );
}
