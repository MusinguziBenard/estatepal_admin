import { useEffect, useState } from 'react';
import { ShieldCheck, Check, X, RefreshCw } from 'lucide-react';
import { getVerifications, setIdentityStatus } from '../api/admin';
import {
  Card,
  Button,
  Badge,
  Modal,
  Spinner,
  EmptyState,
  Alert,
  Table,
  Textarea,
} from '../components/ui';
import { formatRelative, statusColor, formatStatus, formatDate } from '../utils/format';
import { useConfirm } from '../context/ConfirmContext';

export default function Verifications() {
  const { confirm, notice } = useConfirm();

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [toast, setToast] = useState(null);
  const [showReject, setShowReject] = useState(false);
  const [reason, setReason] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getVerifications();
      setItems(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleAction = async (status) => {
    if (!selected) return;
    setActionLoading(true);
    try {
      await setIdentityStatus(
        selected.id,
        status,
        status === 'REJECTED' ? reason : undefined
      );
      setToast({
        type: 'success',
        msg: status === 'VERIFIED' ? 'Identity verified' : 'Identity rejected',
      });
      setSelected(null);
      setShowReject(false);
      setReason('');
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
              className="w-9 h-9 rounded-full object-cover"
            />
          ) : (
            <div className="w-9 h-9 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center text-sm font-semibold">
              {(row.name || row.phone || '?')[0].toUpperCase()}
            </div>
          )}
          <div>
            <p className="font-medium text-slate-800">{row.name || '—'}</p>
            <p className="text-xs text-slate-400">{row.phone}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'idName',
      label: 'Name on ID',
      render: (row) => (
        <span className="text-sm text-slate-700">{row.idFullName || '—'}</span>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (row) => (
        <Badge className={statusColor(row.identityVerificationStatus)}>
          {formatStatus(row.identityVerificationStatus)}
        </Badge>
      ),
    },
    {
      key: 'submitted',
      label: 'Submitted',
      render: (row) => (
        <span className="text-xs text-slate-500">
          {formatRelative(row.idSubmittedAt)}
        </span>
      ),
    },
    {
      key: 'actions',
      label: '',
      render: (row) => (
        <div className="flex gap-1" onClick={(e) => e.stopPropagation()}>
          <button
            onClick={() => {
              setSelected(row);
              handleApproveDirect(row);
            }}
            className="p-1.5 rounded-lg hover:bg-emerald-50 text-emerald-600"
            title="Verify"
          >
            <Check className="w-4 h-4" />
          </button>
          <button
            onClick={() => {
              setSelected(row);
              setShowReject(true);
            }}
            className="p-1.5 rounded-lg hover:bg-red-50 text-red-600"
            title="Reject"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ),
    },
  ];

  const handleApproveDirect = async (user) => {
    const ok = await confirm({
      title: 'Verify identity?',
      message: `Mark ${user.name || user.phone} as identity verified?`,
      confirmLabel: 'Verify',
    });
    if (!ok) return;
    setActionLoading(true);
    try {
      await setIdentityStatus(user.id, 'VERIFIED');
      setToast({ type: 'success', msg: 'Identity verified' });
      load();
    } catch (err) {
      setToast({ type: 'error', msg: err.message });
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">ID Verifications</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Review national ID photo submissions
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

      <Card className="overflow-hidden">
        {loading ? (
          <div className="flex justify-center py-20">
            <Spinner />
          </div>
        ) : (
          <Table
            columns={columns}
            rows={items}
            onRowClick={setSelected}
            empty={
              <EmptyState
                icon={ShieldCheck}
                title="No pending verifications"
                description="All identity submissions have been reviewed."
              />
            }
          />
        )}
      </Card>

      <Modal
        open={!!selected && !showReject}
        onClose={() => setSelected(null)}
        title="Identity Review"
        size="md"
      >
        {selected && (
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              {selected.avatarUrl ? (
                <img
                  src={selected.avatarUrl}
                  alt=""
                  className="w-12 h-12 rounded-full object-cover"
                />
              ) : (
                <div className="w-12 h-12 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center font-semibold">
                  {(selected.name || '?')[0].toUpperCase()}
                </div>
              )}
              <div>
                <p className="font-semibold text-slate-900">
                  {selected.name || 'Unnamed'}
                </p>
                <p className="text-sm text-slate-500">{selected.phone}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="bg-slate-50 rounded-lg p-3">
                <p className="text-xs text-slate-400">Name on ID</p>
                <p className="font-medium">{selected.idFullName || '—'}</p>
              </div>
              <div className="bg-slate-50 rounded-lg p-3">
                <p className="text-xs text-slate-400">Submitted</p>
                <p>{formatDate(selected.idSubmittedAt)}</p>
              </div>
            </div>

            {selected.idPhotoUrl ? (
              <div>
                <p className="text-xs text-slate-400 mb-2">National ID Photo</p>
                <img
                  src={selected.idPhotoUrl}
                  alt="National ID"
                  className="w-full rounded-lg border border-slate-200 object-contain max-h-80 bg-slate-50"
                />
              </div>
            ) : (
              <p className="text-sm text-slate-400 text-center py-6">
                No ID photo available
              </p>
            )}

            <div className="flex gap-3 pt-2">
              <Button
                variant="success"
                className="flex-1"
                loading={actionLoading}
                onClick={() => handleAction('VERIFIED')}
              >
                <Check className="w-4 h-4" /> Verify
              </Button>
              <Button
                variant="danger"
                className="flex-1"
                onClick={() => setShowReject(true)}
              >
                <X className="w-4 h-4" /> Reject
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={showReject}
        onClose={() => {
          setShowReject(false);
          setReason('');
        }}
        title="Reject Identity"
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-600">
            Reject identity for <strong>{selected?.name || selected?.phone}</strong>?
          </p>
          <Textarea
            label="Reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g. Photo unclear, name mismatch…"
          />
          <div className="flex gap-3">
            <Button variant="secondary" className="flex-1" onClick={() => setShowReject(false)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              className="flex-1"
              loading={actionLoading}
              onClick={() => handleAction('REJECTED')}
            >
              Confirm Reject
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
