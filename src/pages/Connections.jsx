import { useEffect, useState, useCallback } from 'react';
import { Link2, Check, X, RefreshCw, AlertTriangle, Trash2 } from 'lucide-react';
import { getConnections, unlockConnection, rejectConnection, markConnectionFailed, deleteConnection } from '../api/admin';
import {
  Card,
  Button,
  Badge,
  Modal,
  Spinner,
  EmptyState,
  Select,
  Alert,
  Table,
  Textarea,
} from '../components/ui';
import { formatRelative, statusColor, formatStatus, formatUGX } from '../utils/format';
import { useConfirm } from '../context/ConfirmContext';

const STATUSES = [
  { value: '', label: 'All statuses' },
  { value: 'AWAITING_PAYMENT', label: 'Awaiting payment' },
  { value: 'PROOF_SUBMITTED', label: 'Proof submitted' },
  { value: 'UNLOCKED', label: 'Unlocked' },
  { value: 'REJECTED', label: 'Rejected' },
  { value: 'FAILED', label: 'Failed' },
];

export default function Connections() {
  const { confirm, notice } = useConfirm();

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const [showFail, setShowFail] = useState(false);
  const [selected, setSelected] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [toast, setToast] = useState(null);
  const [showReject, setShowReject] = useState(false);
  const [reason, setReason] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (status) params.status = status;
      const data = await getConnections(params);
      setRows(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [status]);

  useEffect(() => {
    load();
  }, [load]);

  const handleUnlock = async (row) => {
    const ok = await confirm({
      title: 'Unlock contact?',
      message: `Listing: ${row.listingTitle}\nBuyer: ${row.requester?.name || row.requester?.phone || '—'}\n\nBuyer and seller will be able to chat.`,
      confirmLabel: 'Unlock',
    });
    if (!ok) return;
    setActionLoading(true);
    try {
      await unlockConnection(row.id, { note: 'Approved by admin' });
      setToast({ type: 'success', msg: 'Connection unlocked — buyer & seller can chat' });
      setSelected(null);
      load();
    } catch (err) {
      setToast({ type: 'error', msg: err.message });
    } finally {
      setActionLoading(false);
    }
  };

  const handleMarkFailed = async () => {
    if (!selected) return;
    setActionLoading(true);
    try {
      await markConnectionFailed(selected.id, { reason: reason || undefined });
      setToast({ type: 'success', msg: 'Connection marked failed — listing stays on the feed for new buyers' });
      setShowFail(false);
      setSelected(null);
      setReason('');
      load();
    } catch (err) {
      setToast({ type: 'error', msg: err.message });
    } finally {
      setActionLoading(false);
    }
  };


  const handleDeleteConnection = async (row) => {
    const ok = await confirm({
      title: 'Delete connection?',
      message: `Permanently remove this connection record for "${row.listingTitle}"? This cannot be undone.`,
      confirmLabel: 'Delete',
      destructive: true,
    });
    if (!ok) return;
    setActionLoading(true);
    try {
      await deleteConnection(row.id);
      setToast({ type: 'success', msg: 'Connection deleted' });
      setSelected(null);
      load();
    } catch (err) {
      setToast({ type: 'error', msg: err.message });
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async () => {
    if (!selected) return;
    setActionLoading(true);
    try {
      await rejectConnection(selected.id, { reason: reason || undefined });
      setToast({ type: 'success', msg: 'Connection rejected' });
      setShowReject(false);
      setSelected(null);
      setReason('');
      load();
    } catch (err) {
      setToast({ type: 'error', msg: err.message });
    } finally {
      setActionLoading(false);
    }
  };

  const canAct = (s) => s === 'AWAITING_PAYMENT' || s === 'PROOF_SUBMITTED';

  const columns = [
    {
      key: 'listing',
      label: 'Listing',
      render: (row) => (
        <div>
          <p className="font-medium text-slate-800 line-clamp-1">{row.listingTitle || '—'}</p>
          <p className="text-xs text-slate-400">{row.listingDistrict || row.listingReference}</p>
        </div>
      ),
    },
    {
      key: 'buyer',
      label: 'Buyer',
      render: (row) => (
        <div>
          <p className="text-sm text-slate-800">{row.requester?.name || '—'}</p>
          <p className="text-xs text-slate-400">{row.requester?.phone}</p>
        </div>
      ),
    },
    {
      key: 'seller',
      label: 'Seller',
      render: (row) => (
        <div>
          <p className="text-sm text-slate-800">{row.seller?.name || '—'}</p>
          <p className="text-xs text-slate-400">{row.seller?.phone}</p>
        </div>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (row) => (
        <div className="space-y-1">
          <Badge className={statusColor(row.status)}>{formatStatus(row.status)}</Badge>
          {row.pendingProof && (
            <p className="text-[11px] text-amber-600">Proof pending</p>
          )}
        </div>
      ),
    },
    {
      key: 'fee',
      label: 'Fee',
      render: (row) => (
        <span className="text-sm text-slate-700">
          {row.feeUGX != null ? formatUGX(row.feeUGX) : '—'}
        </span>
      ),
    },
    {
      key: 'when',
      label: 'Requested',
      render: (row) => (
        <span className="text-xs text-slate-500">{formatRelative(row.createdAt)}</span>
      ),
    },
    {
      key: 'actions',
      label: '',
      render: (row) =>
        canAct(row.status) ? (
          <div className="flex gap-1" onClick={(e) => e.stopPropagation()}>
            <button
              onClick={() => handleUnlock(row)}
              className="p-1.5 rounded-lg hover:bg-emerald-50 text-emerald-600"
              title="Unlock / approve"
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
        ) : ['FAILED', 'REJECTED', 'EXPIRED'].includes(row.status) ? (
          <div className="flex gap-1" onClick={(e) => e.stopPropagation()}>
            <button
              onClick={() => handleDeleteConnection(row)}
              className="p-1.5 rounded-lg hover:bg-red-50 text-red-600"
              title="Delete"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ) : null,
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Connections</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Contact requests from buyers — unlock to open chat, or wait for payment proof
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

      <div className="flex flex-wrap gap-3 items-center">
        <Select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="min-w-[180px]"
        >
          {STATUSES.map((s) => (
            <option key={s.value || 'all'} value={s.value}>
              {s.label}
            </option>
          ))}
        </Select>
        <p className="text-xs text-slate-400">{rows.length} request{rows.length === 1 ? '' : 's'}</p>
      </div>

      <Card className="overflow-hidden">
        {loading ? (
          <div className="flex justify-center py-16">
            <Spinner className="w-8 h-8" />
          </div>
        ) : (
          <Table
            columns={columns}
            rows={rows}
            onRowClick={(row) => setSelected(row)}
            empty={
              <EmptyState
                icon={Link2}
                title="No connection requests"
                description="When buyers request contact on a listing, they show up here."
              />
            }
          />
        )}
      </Card>

      <Modal
        open={!!selected && !showReject}
        onClose={() => setSelected(null)}
        title="Connection request"
      >
        {selected && (
          <div className="space-y-4">
            <div>
              <p className="text-xs text-slate-400">Listing</p>
              <p className="font-semibold text-slate-900">{selected.listingTitle}</p>
              <p className="text-sm text-slate-500">{selected.listingDistrict}</p>
            </div>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <p className="text-xs text-slate-400">Buyer</p>
                <p className="font-medium">{selected.requester?.name || '—'}</p>
                <p className="text-slate-500">{selected.requester?.phone}</p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Seller</p>
                <p className="font-medium">{selected.seller?.name || '—'}</p>
                <p className="text-slate-500">{selected.seller?.phone}</p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Status</p>
                <Badge className={statusColor(selected.status)}>
                  {formatStatus(selected.status)}
                </Badge>
              </div>
              <div>
                <p className="text-xs text-slate-400">Fee</p>
                <p className="font-medium">
                  {selected.feeUGX != null ? formatUGX(selected.feeUGX) : '—'}
                </p>
              </div>
            </div>
            {selected.pendingProof && (
              <div className="rounded-xl bg-amber-50 border border-amber-100 px-3 py-2 text-sm text-amber-800">
                Payment proof on file · {selected.pendingProof.reference_code || 'pending'} ·{' '}
                {formatRelative(selected.pendingProof.created_at)}
                <p className="text-xs mt-1 text-amber-700">
                  You can unlock here, or approve the proof under Payment Proofs.
                </p>
              </div>
            )}
            {selected.status === 'UNLOCKED' && (
              <div className="flex flex-wrap gap-2 pt-2">
                <Button variant="danger" onClick={() => setShowFail(true)}>
                  <AlertTriangle className="w-4 h-4" /> Mark failed
                </Button>
              </div>
            )}
            {canAct(selected.status) && (
              <div className="flex flex-wrap gap-2 pt-2">
                <Button
                  variant="success"
                  loading={actionLoading}
                  onClick={() => handleUnlock(selected)}
                >
                  <Check className="w-4 h-4" /> Unlock contact
                </Button>
                <Button variant="danger" onClick={() => setShowReject(true)}>
                  <X className="w-4 h-4" /> Reject
                </Button>
              </div>
            )}
            {['FAILED', 'REJECTED', 'EXPIRED'].includes(selected.status) && (
              <div className="flex flex-wrap gap-2 pt-2">
                <Button
                  variant="danger"
                  loading={actionLoading}
                  onClick={() => handleDeleteConnection(selected)}
                >
                  <Trash2 className="w-4 h-4" /> Delete connection
                </Button>
              </div>
            )}
          </div>
        )}
      </Modal>

      <Modal
        open={showFail}
        onClose={() => { setShowFail(false); setReason(''); }}
        title="Mark connection failed"
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-600">
            Mark the connection for <strong>{selected?.listingTitle}</strong> as failed? This ends
            only this buyer connection. The listing stays (or returns) on the public feed so other
            buyers can request contact.
          </p>
          <Textarea
            placeholder="Optional reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={3}
          />
          <div className="flex gap-2 justify-end">
            <Button variant="secondary" onClick={() => { setShowFail(false); setReason(''); }}>Cancel</Button>
            <Button variant="danger" loading={actionLoading} onClick={handleMarkFailed}>Mark failed</Button>
          </div>
        </div>
      </Modal>

      <Modal
        open={showReject}
        onClose={() => {
          setShowReject(false);
          setReason('');
        }}
        title="Reject connection"
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-600">
            Reject request for <strong>{selected?.listingTitle}</strong>?
          </p>
          <Textarea
            placeholder="Optional reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={3}
          />
          <div className="flex gap-2 justify-end">
            <Button
              variant="secondary"
              onClick={() => {
                setShowReject(false);
                setReason('');
              }}
            >
              Cancel
            </Button>
            <Button variant="danger" loading={actionLoading} onClick={handleReject}>
              Reject
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
