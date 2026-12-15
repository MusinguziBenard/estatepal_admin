import { useEffect, useState } from 'react';
import { CreditCard, Check, X, RefreshCw } from 'lucide-react';
import { getProofs, reviewProof } from '../api/admin';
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

export default function Proofs() {
  const { confirm, notice } = useConfirm();

  const [proofs, setProofs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);
  const [note, setNote] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [toast, setToast] = useState(null);
  const [showReject, setShowReject] = useState(false);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getProofs();
      setProofs(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleReview = async (approve) => {
    if (!selected) return;
    setActionLoading(true);
    try {
      await reviewProof(selected.id, { approve, note: note || undefined });
      setToast({
        type: 'success',
        msg: approve ? 'Proof verified successfully' : 'Proof rejected',
      });
      setSelected(null);
      setShowReject(false);
      setNote('');
      load();
    } catch (err) {
      setToast({ type: 'error', msg: err.message });
    } finally {
      setActionLoading(false);
    }
  };

  const columns = [
    {
      key: 'ref',
      label: 'Reference',
      render: (row) => (
        <div>
          <p className="font-mono text-sm text-slate-800">{row.reference_code}</p>
          <p className="text-xs text-slate-400">{row.listings?.title || '—'}</p>
        </div>
      ),
    },
    {
      key: 'kind',
      label: 'Type',
      render: (row) => <Badge className={statusColor(row.kind)}>{row.kind}</Badge>,
    },
    {
      key: 'user',
      label: 'Payer',
      render: (row) => (
        <div className="text-xs">
          <p className="text-slate-700">{row.users?.name || '—'}</p>
          <p className="text-slate-400">{row.users?.phone || row.payer_phone || ''}</p>
        </div>
      ),
    },
    {
      key: 'txn',
      label: 'Txn ID',
      render: (row) => (
        <span className="font-mono text-xs text-slate-600">{row.transaction_id}</span>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (row) => (
        <Badge className={statusColor(row.status)}>{formatStatus(row.status)}</Badge>
      ),
    },
    {
      key: 'time',
      label: 'Submitted',
      render: (row) => (
        <span className="text-xs text-slate-500 whitespace-nowrap">
          {formatRelative(row.created_at)}
        </span>
      ),
    },
    {
      key: 'actions',
      label: '',
      render: (row) =>
        row.status === 'PENDING' ? (
          <div className="flex gap-1" onClick={(e) => e.stopPropagation()}>
            <button
              onClick={() => {
                setSelected(row);
                handleReviewDirect(row, true);
              }}
              className="p-1.5 rounded-lg hover:bg-emerald-50 text-emerald-600"
              title="Approve"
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
        ) : null,
    },
  ];

  const handleReviewDirect = async (proof, approve) => {
    const ok = await confirm({
      title: approve ? 'Approve payment proof?' : 'Reject payment proof?',
      message: approve
        ? 'This will verify the proof and may unlock the related listing or connection.'
        : 'The submitter will be notified that this proof was not accepted.',
      confirmLabel: approve ? 'Approve' : 'Reject',
      destructive: !approve,
    });
    if (!ok) return;
    setActionLoading(true);
    try {
      await reviewProof(proof.id, { approve });
      setToast({
        type: 'success',
        msg: approve ? 'Proof verified' : 'Proof rejected',
      });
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
          <h1 className="text-2xl font-bold text-slate-900">Payment Proofs</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Review mobile-money payment proofs for listings & connections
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
            rows={proofs}
            onRowClick={setSelected}
            empty={
              <EmptyState
                icon={CreditCard}
                title="No pending proofs"
                description="All payment proofs have been reviewed."
              />
            }
          />
        )}
      </Card>

      {/* Detail */}
      <Modal
        open={!!selected && !showReject}
        onClose={() => setSelected(null)}
        title="Payment Proof"
        size="md"
      >
        {selected && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="bg-slate-50 rounded-lg p-3">
                <p className="text-xs text-slate-400">Reference</p>
                <p className="font-mono font-medium">{selected.reference_code}</p>
              </div>
              <div className="bg-slate-50 rounded-lg p-3">
                <p className="text-xs text-slate-400">Type</p>
                <Badge className={statusColor(selected.kind)}>{selected.kind}</Badge>
              </div>
              <div className="bg-slate-50 rounded-lg p-3">
                <p className="text-xs text-slate-400">Transaction ID</p>
                <p className="font-mono text-sm">{selected.transaction_id}</p>
              </div>
              <div className="bg-slate-50 rounded-lg p-3">
                <p className="text-xs text-slate-400">Status</p>
                <Badge className={statusColor(selected.status)}>
                  {formatStatus(selected.status)}
                </Badge>
              </div>
              <div className="bg-slate-50 rounded-lg p-3">
                <p className="text-xs text-slate-400">Payer</p>
                <p>{selected.users?.name || '—'}</p>
                <p className="text-slate-500 text-xs">
                  {selected.users?.phone || selected.payer_phone}
                </p>
              </div>
              <div className="bg-slate-50 rounded-lg p-3">
                <p className="text-xs text-slate-400">Listing</p>
                <p>{selected.listings?.title || '—'}</p>
                <p className="text-xs text-slate-400 font-mono">
                  {selected.listings?.reference}
                </p>
              </div>
              <div className="bg-slate-50 rounded-lg p-3 col-span-2">
                <p className="text-xs text-slate-400">Submitted</p>
                <p>{formatDate(selected.created_at)}</p>
              </div>
            </div>

            {selected.status === 'PENDING' && (
              <div className="flex gap-3 pt-2">
                <Button
                  variant="success"
                  className="flex-1"
                  loading={actionLoading}
                  onClick={() => handleReview(true)}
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
            )}
          </div>
        )}
      </Modal>

      <Modal
        open={showReject}
        onClose={() => {
          setShowReject(false);
          setNote('');
        }}
        title="Reject Proof"
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-600">
            Reject payment proof <strong>{selected?.reference_code}</strong>?
          </p>
          <Textarea
            label="Note (optional)"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Reason for rejection…"
          />
          <div className="flex gap-3">
            <Button variant="secondary" className="flex-1" onClick={() => setShowReject(false)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              className="flex-1"
              loading={actionLoading}
              onClick={() => handleReview(false)}
            >
              Confirm Reject
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
