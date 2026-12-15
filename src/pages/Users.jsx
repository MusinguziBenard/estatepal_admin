import { useEffect, useState, useCallback } from 'react';
import { Users as UsersIcon, RefreshCw, Shield, User } from 'lucide-react';
import { getUsers, setUserRole, setIdentityStatus } from '../api/admin';
import {
  Card,
  Button,
  Badge,
  Modal,
  Spinner,
  EmptyState,
  SearchInput,
  Select,
  Alert,
  Table,
  Textarea,
} from '../components/ui';
import { formatRelative, statusColor, formatStatus, formatDate } from '../utils/format';
import { useConfirm } from '../context/ConfirmContext';

export default function UsersPage() {
  const { confirm, notice } = useConfirm();

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [q, setQ] = useState('');
  const [selected, setSelected] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [toast, setToast] = useState(null);
  const [idStatus, setIdStatus] = useState('VERIFIED');
  const [idReason, setIdReason] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (q.trim()) params.q = q.trim();
      const data = await getUsers(params);
      setUsers(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [q]);

  useEffect(() => {
    const t = setTimeout(load, 300);
    return () => clearTimeout(t);
  }, [load]);

  const handleRole = async (user, role) => {
    const ok = await confirm({
      title: 'Change user role?',
      message: `Set ${user.name || user.phone} to ${role}?`,
      confirmLabel: 'Change role',
      destructive: role === 'admin',
    });
    if (!ok) return;
    setActionLoading(true);
    try {
      await setUserRole(user.id, role);
      setToast({ type: 'success', msg: `Role updated to ${role}` });
      setSelected(null);
      load();
    } catch (err) {
      setToast({ type: 'error', msg: err.message });
    } finally {
      setActionLoading(false);
    }
  };

  const handleIdentity = async () => {
    if (!selected) return;
    setActionLoading(true);
    try {
      await setIdentityStatus(
        selected.id,
        idStatus,
        idStatus === 'REJECTED' ? idReason : undefined
      );
      setToast({ type: 'success', msg: `Identity set to ${idStatus}` });
      setSelected(null);
      load();
    } catch (err) {
      setToast({ type: 'error', msg: err.message });
    } finally {
      setActionLoading(false);
    }
  };

  const columns = [
    {
      key: 'user',
      label: 'User',
      render: (row) => (
        <div className="flex items-center gap-3">
          {row.avatarUrl ? (
            <img
              src={row.avatarUrl}
              alt=""
              className="w-9 h-9 rounded-full object-cover bg-slate-100"
            />
          ) : (
            <div className="w-9 h-9 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center text-sm font-semibold">
              {(row.name || row.phone || '?')[0].toUpperCase()}
            </div>
          )}
          <div className="min-w-0">
            <p className="font-medium text-slate-800 truncate">{row.name || '—'}</p>
            <p className="text-xs text-slate-400 truncate">{row.phone}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'email',
      label: 'Email',
      render: (row) => (
        <div className="text-xs">
          <p className="text-slate-700">{row.email || '—'}</p>
          {row.emailVerified && (
            <span className="text-emerald-600">Verified</span>
          )}
        </div>
      ),
    },
    {
      key: 'role',
      label: 'Role',
      render: (row) => (
        <Badge
          className={
            row.role === 'admin'
              ? 'bg-purple-100 text-purple-800'
              : 'bg-slate-100 text-slate-600'
          }
        >
          {row.role}
        </Badge>
      ),
    },
    {
      key: 'identity',
      label: 'Identity',
      render: (row) => (
        <Badge className={statusColor(row.identityVerificationStatus)}>
          {formatStatus(row.identityVerificationStatus)}
        </Badge>
      ),
    },
    {
      key: 'joined',
      label: 'Joined',
      render: (row) => (
        <span className="text-xs text-slate-500 whitespace-nowrap">
          {formatRelative(row.acceptedTermsAt || row.created_at)}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Users</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Manage roles and identity verification status
          </p>
        </div>
        <Button variant="secondary" size="sm" onClick={load}>
          <RefreshCw className="w-4 h-4" />
          Refresh
        </Button>
      </div>

      {toast && (
        <Alert type={toast.type} onClose={() => setToast(null)}>
          {toast.msg}
        </Alert>
      )}
      {error && <Alert type="error">{error}</Alert>}

      <SearchInput
        value={q}
        onChange={setQ}
        placeholder="Search by phone…"
        className="sm:w-72"
      />

      <Card className="overflow-hidden">
        {loading ? (
          <div className="flex justify-center py-20">
            <Spinner />
          </div>
        ) : (
          <Table
            columns={columns}
            rows={users}
            onRowClick={(u) => {
              setSelected(u);
              setIdStatus(u.identityVerificationStatus || 'VERIFIED');
              setIdReason('');
            }}
            empty={
              <EmptyState
                icon={UsersIcon}
                title="No users found"
                description="Try a different search."
              />
            }
          />
        )}
      </Card>

      <Modal
        open={!!selected}
        onClose={() => setSelected(null)}
        title="User Details"
        size="md"
      >
        {selected && (
          <div className="space-y-5">
            <div className="flex items-center gap-4">
              {selected.avatarUrl ? (
                <img
                  src={selected.avatarUrl}
                  alt=""
                  className="w-16 h-16 rounded-full object-cover"
                />
              ) : (
                <div className="w-16 h-16 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center text-xl font-bold">
                  {(selected.name || selected.phone || '?')[0].toUpperCase()}
                </div>
              )}
              <div>
                <h3 className="text-lg font-semibold text-slate-900">
                  {selected.name || 'Unnamed'}
                </h3>
                <p className="text-sm text-slate-500">{selected.phone}</p>
                {selected.email && (
                  <p className="text-sm text-slate-500">{selected.email}</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="bg-slate-50 rounded-lg p-3">
                <p className="text-xs text-slate-400">Role</p>
                <Badge
                  className={
                    selected.role === 'admin'
                      ? 'bg-purple-100 text-purple-800'
                      : 'bg-slate-100 text-slate-600'
                  }
                >
                  {selected.role}
                </Badge>
              </div>
              <div className="bg-slate-50 rounded-lg p-3">
                <p className="text-xs text-slate-400">Identity</p>
                <Badge className={statusColor(selected.identityVerificationStatus)}>
                  {formatStatus(selected.identityVerificationStatus)}
                </Badge>
              </div>
              <div className="bg-slate-50 rounded-lg p-3">
                <p className="text-xs text-slate-400">Email verified</p>
                <p>{selected.emailVerified ? 'Yes' : 'No'}</p>
              </div>
              <div className="bg-slate-50 rounded-lg p-3">
                <p className="text-xs text-slate-400">Phone verified</p>
                <p>{selected.phoneVerified ? 'Yes' : 'No'}</p>
              </div>
              <div className="bg-slate-50 rounded-lg p-3">
                <p className="text-xs text-slate-400">Push notifications</p>
                <p>{selected.pushEnabled !== false ? 'Enabled' : 'Disabled'}</p>
              </div>
              {selected.idFullName && (
                <div className="bg-slate-50 rounded-lg p-3">
                  <p className="text-xs text-slate-400">ID full name</p>
                  <p>{selected.idFullName}</p>
                </div>
              )}
            </div>

            {selected.idPhotoUrl && (
              <div>
                <p className="text-xs text-slate-400 mb-2">ID Photo</p>
                <img
                  src={selected.idPhotoUrl}
                  alt="ID"
                  className="rounded-lg max-h-48 object-contain border border-slate-200"
                />
              </div>
            )}

            {/* Role actions */}
            <div className="border-t border-slate-100 pt-4 space-y-3">
              <p className="text-sm font-medium text-slate-700 flex items-center gap-2">
                <Shield className="w-4 h-4" /> Change role
              </p>
              <div className="flex gap-2">
                <Button
                  variant={selected.role === 'user' ? 'primary' : 'secondary'}
                  size="sm"
                  loading={actionLoading}
                  onClick={() => handleRole(selected, 'user')}
                  disabled={selected.role === 'user'}
                >
                  <User className="w-4 h-4" /> User
                </Button>
                <Button
                  variant={selected.role === 'admin' ? 'primary' : 'secondary'}
                  size="sm"
                  loading={actionLoading}
                  onClick={() => handleRole(selected, 'admin')}
                  disabled={selected.role === 'admin'}
                >
                  <Shield className="w-4 h-4" /> Admin
                </Button>
              </div>
            </div>

            {/* Identity actions */}
            <div className="border-t border-slate-100 pt-4 space-y-3">
              <p className="text-sm font-medium text-slate-700">Identity status</p>
              <Select
                value={idStatus}
                onChange={(e) => setIdStatus(e.target.value)}
              >
                <option value="NONE">None</option>
                <option value="PENDING">Pending</option>
                <option value="VERIFIED">Verified</option>
                <option value="REJECTED">Rejected</option>
              </Select>
              {idStatus === 'REJECTED' && (
                <Textarea
                  label="Rejection reason"
                  value={idReason}
                  onChange={(e) => setIdReason(e.target.value)}
                  placeholder="Reason…"
                />
              )}
              <Button
                className="w-full"
                loading={actionLoading}
                onClick={handleIdentity}
              >
                Update Identity Status
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
