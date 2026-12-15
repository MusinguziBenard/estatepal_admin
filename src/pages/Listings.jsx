import { useEffect, useState, useCallback, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Home,
  Check,
  X,
  Eye,
  RefreshCw,
  MapPin,
  Maximize2,
  Trash2,
  Pencil,
  ImagePlus,
  Upload,
  Bell,
  RotateCcw,
  CalendarPlus,
  EyeOff,
  Unlock,
  Megaphone,
} from 'lucide-react';
import {
  getListings,
  approveListing,
  rejectListing,
  deleteListing,
  updateListing,
  remindListing,
  reopenListing,
  renewListing,
  unpublishListing,
  unlockOwnerEdit,
  remindAllListings,
} from '../api/admin';
import {
  Card,
  Button,
  Badge,
  Modal,
  Spinner,
  EmptyState,
  SearchInput,
  Select,
  Textarea,
  Input,
  Alert,
  Table,
} from '../components/ui';
import {
  formatUGX,
  formatRelative,
  statusColor,
  formatStatus,
} from '../utils/format';
import { displayableImages, PLACEHOLDER_IMG } from '../utils/images';
import { useConfirm } from '../context/ConfirmContext';

const STATUSES = [
  '',
  'DRAFT',
  'AWAITING_PAYMENT',
  'PROOF_SUBMITTED',
  'UNDER_REVIEW',
  'PUBLISHED',
  'IN_DEAL',
  'PENDING_REAPPROVAL',
  'UNAVAILABLE',
  'EXPIRED',
  'SOLD',
  'LEASED',
  'REJECTED',
];

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export default function Listings() {
  const { confirm, notice } = useConfirm();

  const [searchParams, setSearchParams] = useSearchParams();
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [q, setQ] = useState(searchParams.get('q') || '');
  const [status, setStatus] = useState(searchParams.get('status') || '');
  const [selected, setSelected] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [showReject, setShowReject] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [showDelete, setShowDelete] = useState(false);
  const [showRenew, setShowRenew] = useState(false);
  const [renewDays, setRenewDays] = useState('30');
  const [showUnpublish, setShowUnpublish] = useState(false);
  const [unpublishReason, setUnpublishReason] = useState('');
  const [toast, setToast] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [editImages, setEditImages] = useState([]); // https + data: urls
  const fileRef = useRef(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (status) params.status = status;
      if (q.trim()) params.q = q.trim();
      const data = await getListings(params);
      setListings(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [status, q]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const params = {};
    if (status) params.status = status;
    if (q) params.q = q;
    setSearchParams(params, { replace: true });
  }, [status, q]); // eslint-disable-line

  const openEdit = (listing) => {
    setSelected(listing);
    setEditForm({
      title: listing.title || '',
      description: listing.description || '',
      category: listing.category || 'LAND',
      transactionType: listing.transactionType || 'SALE',
      acreage: listing.acreage ?? '',
      unitPrice: listing.unitPrice ?? '',
      advertisedValueUGX: listing.advertisedValueUGX ?? '',
      leaseYears: listing.leaseYears ?? '',
      caneAgeMonths: listing.caneAgeMonths ?? '',
      harvests: listing.harvests ?? '',
      district: listing.district || '',
      subcounty: listing.subcounty || '',
      customLocation: listing.customLocation || '',
      ownership: listing.ownership || 'OWNER',
      package: listing.package || 'STANDARD',
      status: listing.status || 'DRAFT',
      contactPhone: listing.contact?.phone || listing.sellerPhone || '',
      contactWhatsapp: listing.contact?.whatsapp || '',
      contactName: listing.contact?.name || '',
    });
    // Keep only displayable (https) images; local file:// are dropped so admin can replace them
    setEditImages(displayableImages(listing.images));
    setShowEdit(true);
  };

  const handleApprove = async (listing) => {
    const ok = await confirm({
      title: 'Approve listing?',
      message: `Publish "${listing.title}" to the public feed?`,
      confirmLabel: 'Approve',
    });
    if (!ok) return;
    setActionLoading(true);
    try {
      await approveListing(listing.id);
      setToast({ type: 'success', msg: 'Listing approved & published' });
      setSelected(null);
      load();
    } catch (err) {
      setToast({ type: 'error', msg: err.message });
    } finally {
      setActionLoading(false);
    }
  };


  const handleRemind = async (listing) => {
    const ok = await confirm({
      title: 'Send still-available push?',
      message: `Notify the owner of "${listing.title}" to confirm the listing is still available?`,
      confirmLabel: 'Send push',
    });
    if (!ok) return;
    setActionLoading(true);
    try {
      await remindListing(listing.id);
      setToast({ type: 'success', msg: 'Reminder push sent to users' });
    } catch (err) {
      setToast({ type: 'error', msg: err.message });
    } finally {
      setActionLoading(false);
    }
  };

  const handleReopen = async (listing) => {
    const ok = await confirm({
      title: 'Reopen listing?',
      message: `Put "${listing.title}" back on the public feed?`,
      confirmLabel: 'Reopen',
    });
    if (!ok) return;
    setActionLoading(true);
    try {
      await reopenListing(listing.id);
      setToast({ type: 'success', msg: 'Listing reopened' });
      setSelected(null);
      load();
    } catch (err) {
      setToast({ type: 'error', msg: err.message });
    } finally {
      setActionLoading(false);
    }
  };

  const handleRemindAll = async () => {
    const ok = await confirm({
      title: 'Bulk still-available push?',
      message: 'Send a still-available push for the latest published listings?',
      confirmLabel: 'Send pushes',
    });
    if (!ok) return;
    setActionLoading(true);
    try {
      const r = await remindAllListings();
      setToast({ type: 'success', msg: `Reminder sent for ${r?.sent ?? 0} listing(s)` });
    } catch (err) {
      setToast({ type: 'error', msg: err.message });
    } finally {
      setActionLoading(false);
    }
  };

  const handleRenew = async () => {
    if (!selected) return;
    setActionLoading(true);
    try {
      const days = Number(renewDays);
      await renewListing(selected.id, days > 0 ? { days } : {});
      setToast({ type: 'success', msg: 'Listing renewed & published' });
      setShowRenew(false);
      setSelected(null);
      load();
    } catch (err) {
      setToast({ type: 'error', msg: err.message });
    } finally {
      setActionLoading(false);
    }
  };

  const handleUnpublish = async () => {
    if (!selected) return;
    setActionLoading(true);
    try {
      await unpublishListing(selected.id, { reason: unpublishReason || undefined });
      setToast({ type: 'success', msg: 'Listing unpublished (moved to Under Review)' });
      setShowUnpublish(false);
      setUnpublishReason('');
      setSelected(null);
      load();
    } catch (err) {
      setToast({ type: 'error', msg: err.message });
    } finally {
      setActionLoading(false);
    }
  };

  const handleUnlockEdit = async (listing) => {
    const ok = await confirm({
      title: 'Allow owner edit?',
      message: `Let the owner edit "${listing.title}"?`,
      confirmLabel: 'Allow edit',
    });
    if (!ok) return;
    setActionLoading(true);
    try {
      await unlockOwnerEdit(listing.id);
      setToast({ type: 'success', msg: 'Owner editing unlocked' });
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
      await rejectListing(selected.id, { reason: rejectReason || undefined });
      setToast({ type: 'success', msg: 'Listing rejected' });
      setShowReject(false);
      setSelected(null);
      setRejectReason('');
      load();
    } catch (err) {
      setToast({ type: 'error', msg: err.message });
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!selected) return;
    setActionLoading(true);
    try {
      await deleteListing(selected.id);
      setToast({ type: 'success', msg: 'Listing deleted permanently' });
      setShowDelete(false);
      setSelected(null);
      setShowEdit(false);
      load();
    } catch (err) {
      setToast({ type: 'error', msg: err.message });
    } finally {
      setActionLoading(false);
    }
  };

  const handleSaveEdit = async () => {
    if (!selected) return;
    if (editImages.length === 0) {
      setToast({ type: 'error', msg: 'At least one image is required' });
      return;
    }
    setActionLoading(true);
    try {
      const body = {
        title: editForm.title,
        description: editForm.description || null,
        category: editForm.category,
        transactionType: editForm.transactionType,
        acreage: editForm.category === 'OTHER' ? 1 : Number(editForm.acreage),
        unitPrice: Number(editForm.unitPrice),
        advertisedValueUGX: editForm.category === 'OTHER'
          ? Number(editForm.advertisedValueUGX || editForm.unitPrice)
          : (editForm.advertisedValueUGX ? Number(editForm.advertisedValueUGX) : undefined),
        leaseYears: editForm.leaseYears !== '' ? Number(editForm.leaseYears) : null,
        caneAgeMonths: editForm.caneAgeMonths !== '' ? Number(editForm.caneAgeMonths) : null,
        harvests: editForm.harvests !== '' ? Number(editForm.harvests) : null,
        district: editForm.district,
        subcounty: editForm.subcounty,
        customLocation: editForm.customLocation || null,
        ownership: editForm.ownership,
        package: editForm.package,
        status: editForm.status,
        contactPhone: editForm.contactPhone || undefined,
        contactWhatsapp: editForm.contactWhatsapp || null,
        contactName: editForm.contactName || null,
        images: editImages,
      };
      await updateListing(selected.id, body);
      setToast({ type: 'success', msg: 'Listing updated' });
      setShowEdit(false);
      setSelected(null);
      load();
    } catch (err) {
      setToast({ type: 'error', msg: err.message });
    } finally {
      setActionLoading(false);
    }
  };

  const onPickFiles = async (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (!files.length) return;
    const remaining = 8 - editImages.length;
    if (remaining <= 0) {
      setToast({ type: 'error', msg: 'Maximum 8 images' });
      return;
    }
    try {
      const dataUrls = await Promise.all(
        files.slice(0, remaining).map((f) => fileToDataUrl(f))
      );
      setEditImages((prev) => [...prev, ...dataUrls]);
    } catch {
      setToast({ type: 'error', msg: 'Failed to read image file' });
    }
  };

  const removeEditImage = (index) => {
    setEditImages((prev) => prev.filter((_, i) => i !== index));
  };

  const canReview = (s) =>
    ['PROOF_SUBMITTED', 'UNDER_REVIEW', 'AWAITING_PAYMENT', 'PENDING_REAPPROVAL'].includes(s);

  const columns = [
    {
      key: 'title',
      label: 'Listing',
      render: (row) => {
        const thumb = displayableImages(row.images)[0];
        return (
          <div className="flex items-center gap-3 min-w-0 max-w-[280px]">
            <div className="w-12 h-12 rounded-lg bg-slate-100 overflow-hidden shrink-0">
              {thumb ? (
                <img
                  src={thumb}
                  alt=""
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    e.currentTarget.src = PLACEHOLDER_IMG;
                  }}
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-slate-300 text-[10px]">
                  no img
                </div>
              )}
            </div>
            <div className="min-w-0">
              <p className="font-medium text-slate-800 truncate">{row.title}</p>
              <p className="text-xs text-slate-400 truncate">
                {row.district} · {row.category?.replace(/_/g, ' ')}
              </p>
            </div>
          </div>
        );
      },
    },
    {
      key: 'status',
      label: 'Status',
      render: (row) => (
        <Badge className={statusColor(row.status)}>{formatStatus(row.status)}</Badge>
      ),
    },
    {
      key: 'price',
      label: 'Value',
      render: (row) => (
        <span className="whitespace-nowrap font-medium text-slate-700">
          {formatUGX(row.advertisedValueUGX)}
        </span>
      ),
    },
    {
      key: 'seller',
      label: 'Seller',
      render: (row) => (
        <div className="text-xs">
          <p className="text-slate-700">{row.sellerName || '—'}</p>
          <p className="text-slate-400">{row.sellerPhone || ''}</p>
        </div>
      ),
    },
    {
      key: 'package',
      label: 'Pkg',
      render: (row) => (
        <span className="text-xs text-slate-500">{row.package || 'STANDARD'}</span>
      ),
    },
    {
      key: 'stats',
      label: 'Stats',
      render: (row) => (
        <span className="text-xs text-slate-400 whitespace-nowrap">
          👁 {row.views ?? 0} · ♥ {row.likes ?? 0}
        </span>
      ),
    },
    {
      key: 'actions',
      label: '',
      render: (row) => (
        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
          <button
            onClick={() => setSelected(row)}
            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
            title="View"
          >
            <Eye className="w-4 h-4" />
          </button>
          <button
            onClick={() => openEdit(row)}
            className="p-1.5 rounded-lg hover:bg-blue-50 text-blue-600"
            title="Edit"
          >
            <Pencil className="w-4 h-4" />
          </button>
          {canReview(row.status) && (
            <>
              <button
                onClick={() => handleApprove(row)}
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
            </>
          )}
          <button
            onClick={() => {
              setSelected(row);
              setShowDelete(true);
            }}
            className="p-1.5 rounded-lg hover:bg-red-50 text-red-600"
            title="Delete"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ),
    },
  ];

  const setField = (key, value) => setEditForm((f) => ({ ...f, [key]: value }));

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Listings</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Manage, edit, approve, reject & delete property listings
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" size="sm" loading={actionLoading} onClick={handleRemindAll}>
            <Megaphone className="w-4 h-4" />
            Remind all
          </Button>
          <Button variant="secondary" size="sm" onClick={load}>
            <RefreshCw className="w-4 h-4" />
            Refresh
          </Button>
        </div>
      </div>

      {toast && (
        <Alert type={toast.type} onClose={() => setToast(null)}>
          {toast.msg}
        </Alert>
      )}
      {error && <Alert type="error">{error}</Alert>}

      <div className="flex flex-col sm:flex-row gap-3">
        <SearchInput
          value={q}
          onChange={setQ}
          placeholder="Search by title…"
          className="sm:w-64"
        />
        <Select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="sm:w-48"
        >
          <option value="">All statuses</option>
          {STATUSES.filter(Boolean).map((s) => (
            <option key={s} value={s}>
              {formatStatus(s)}
            </option>
          ))}
        </Select>
      </div>

      <Card className="overflow-hidden">
        {loading ? (
          <div className="flex justify-center py-20">
            <Spinner />
          </div>
        ) : (
          <Table
            columns={columns}
            rows={listings}
            onRowClick={setSelected}
            empty={
              <EmptyState
                icon={Home}
                title="No listings found"
                description="Try changing filters or search terms."
              />
            }
          />
        )}
      </Card>

      {/* Detail modal */}
      <Modal
        open={!!selected && !showReject && !showEdit && !showDelete}
        onClose={() => setSelected(null)}
        title="Listing Details"
        size="lg"
      >
        {selected && (
          <div className="space-y-5">
            {(() => {
              const imgs = displayableImages(selected.images);
              const rawCount = Array.isArray(selected.images) ? selected.images.length : 0;
              if (imgs.length === 0 && rawCount === 0) return null;
              if (imgs.length === 0) {
                return (
                  <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                    {rawCount} image(s) were saved as device-local paths and cannot be shown.
                    Use <strong>Edit</strong> to upload proper images.
                  </div>
                );
              }
              return (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {imgs.map((img, i) => (
                    <img
                      key={i}
                      src={img}
                      alt=""
                      onError={(e) => {
                        e.currentTarget.src = PLACEHOLDER_IMG;
                      }}
                      className="rounded-lg object-cover w-full h-28 sm:h-32 bg-slate-100"
                    />
                  ))}
                </div>
              );
            })()}

            <div>
              <h3 className="text-lg font-semibold text-slate-900">{selected.title}</h3>
              <div className="flex flex-wrap gap-2 mt-2">
                <Badge className={statusColor(selected.status)}>
                  {formatStatus(selected.status)}
                </Badge>
                <Badge className="bg-slate-100 text-slate-600">
                  {selected.category?.replace(/_/g, ' ')}
                </Badge>
                <Badge className="bg-slate-100 text-slate-600">
                  {selected.transactionType}
                </Badge>
                <Badge className="bg-slate-100 text-slate-600">
                  {selected.package || 'STANDARD'}
                </Badge>
              </div>
            </div>

            {selected.description && (
              <p className="text-sm text-slate-600 leading-relaxed">{selected.description}</p>
            )}

            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="bg-slate-50 rounded-lg p-3">
                <p className="text-xs text-slate-400">Value</p>
                <p className="font-semibold text-slate-800">
                  {formatUGX(selected.advertisedValueUGX)}
                </p>
              </div>
              <div className="bg-slate-50 rounded-lg p-3">
                <p className="text-xs text-slate-400">Unit price</p>
                <p className="font-semibold text-slate-800">
                  {formatUGX(selected.unitPrice)}
                </p>
              </div>
              <div className="bg-slate-50 rounded-lg p-3">
                <p className="text-xs text-slate-400 flex items-center gap-1">
                  <Maximize2 className="w-3 h-3" /> Acreage
                </p>
                <p className="font-semibold text-slate-800">{selected.acreage} acres</p>
              </div>
              <div className="bg-slate-50 rounded-lg p-3">
                <p className="text-xs text-slate-400">Fee</p>
                <p className="font-semibold text-slate-800">{formatUGX(selected.feeUGX)}</p>
              </div>
              <div className="bg-slate-50 rounded-lg p-3 col-span-2">
                <p className="text-xs text-slate-400 flex items-center gap-1">
                  <MapPin className="w-3 h-3" /> Location
                </p>
                <p className="font-semibold text-slate-800">
                  {[selected.subcounty, selected.district, selected.customLocation]
                    .filter(Boolean)
                    .join(', ')}
                </p>
              </div>
            </div>

            <div className="border-t border-slate-100 pt-4 grid grid-cols-2 gap-3 text-sm">
              <div>
                <p className="text-xs text-slate-400">Seller</p>
                <p className="font-medium text-slate-800">{selected.sellerName || '—'}</p>
                <p className="text-slate-500">{selected.sellerPhone}</p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Reference</p>
                <p className="font-mono text-sm text-slate-700">{selected.reference || '—'}</p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Ownership</p>
                <p className="text-slate-700">{selected.ownership || '—'}</p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Views / Likes / Requests</p>
                <p className="text-slate-700">
                  {selected.views ?? 0} / {selected.likes ?? 0} / {selected.requestsCount ?? 0}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 pt-2">
              <Button variant="secondary" onClick={() => openEdit(selected)}>
                <Pencil className="w-4 h-4" /> Edit
              </Button>
              {canReview(selected.status) && (
                <>
                  <Button
                    variant="success"
                    loading={actionLoading}
                    onClick={() => handleApprove(selected)}
                  >
                    <Check className="w-4 h-4" /> Approve
                  </Button>
                  <Button variant="danger" onClick={() => setShowReject(true)}>
                    <X className="w-4 h-4" /> Reject
                  </Button>
                </>
              )}
              {selected.status === 'PUBLISHED' && !selected.unavailableAt && (
                <Button
                  variant="secondary"
                  loading={actionLoading}
                  onClick={() => handleRemind(selected)}
                >
                  <Bell className="w-4 h-4" /> Remind users
                </Button>
              )}
              {(selected.unavailableAt || selected.status === 'UNAVAILABLE' || selected.status === 'SOLD' || selected.status === 'LEASED') && (
                <Button
                  variant="success"
                  loading={actionLoading}
                  onClick={() => handleReopen(selected)}
                >
                  <RotateCcw className="w-4 h-4" /> Reopen
                </Button>
              )}
              <Button variant="secondary" onClick={() => { setRenewDays('30'); setShowRenew(true); }}>
                <CalendarPlus className="w-4 h-4" /> Renew
              </Button>
              {['PUBLISHED', 'IN_DEAL', 'PENDING_REAPPROVAL'].includes(selected.status) && (
                <Button variant="secondary" onClick={() => setShowUnpublish(true)}>
                  <EyeOff className="w-4 h-4" /> Unpublish
                </Button>
              )}
              <Button
                variant="secondary"
                loading={actionLoading}
                onClick={() => handleUnlockEdit(selected)}
              >
                <Unlock className="w-4 h-4" /> Unlock owner edit
              </Button>
              <Button
                variant="danger"
                onClick={() => setShowDelete(true)}
              >
                <Trash2 className="w-4 h-4" /> Delete
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Edit modal */}
      <Modal
        open={showEdit}
        onClose={() => {
          setShowEdit(false);
        }}
        title="Edit Listing"
        size="xl"
      >
        <div className="space-y-5">
          {/* Images */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm font-medium text-slate-700 flex items-center gap-2">
                <ImagePlus className="w-4 h-4" /> Images ({editImages.length}/8)
              </p>
              <Button
                variant="secondary"
                size="sm"
                type="button"
                onClick={() => fileRef.current?.click()}
              >
                <Upload className="w-4 h-4" /> Upload
              </Button>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={onPickFiles}
              />
            </div>
            {editImages.length === 0 ? (
              <div className="border-2 border-dashed border-slate-200 rounded-xl p-8 text-center text-sm text-slate-400">
                No images yet. Upload at least one photo.
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {editImages.map((img, i) => (
                  <div key={i} className="relative group rounded-lg overflow-hidden bg-slate-100 aspect-[4/3]">
                    <img src={img} alt="" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => removeEditImage(i)}
                      className="absolute top-1.5 right-1.5 p-1 rounded-full bg-black/60 text-white opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
            <p className="mt-1.5 text-xs text-slate-400">
              Remove broken/local images and upload new ones. Existing Cloudinary URLs are kept unless removed.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <Input
                label="Title"
                value={editForm.title}
                onChange={(e) => setField('title', e.target.value)}
              />
            </div>
            <div className="sm:col-span-2">
              <Textarea
                label="Description"
                value={editForm.description}
                onChange={(e) => setField('description', e.target.value)}
              />
            </div>
            <Select
              label="Category"
              value={editForm.category}
              onChange={(e) => setField('category', e.target.value)}
            >
              <option value="LAND">Land</option>
              <option value="SUGARCANE_PLANTATION">Sugarcane plantation</option>
              <option value="OTHER">Other</option>
            </Select>
            <Select
              label="Transaction"
              value={editForm.transactionType}
              onChange={(e) => setField('transactionType', e.target.value)}
            >
              <option value="SALE">Sale</option>
              <option value="LEASE">Lease</option>
            </Select>
            {editForm.category !== 'OTHER' && (
            <Input
              label="Acreage"
              type="number"
              value={editForm.acreage}
              onChange={(e) => setField('acreage', e.target.value)}
            />
            )}
            <Input
              label="Unit price (UGX)"
              type="number"
              value={editForm.unitPrice}
              onChange={(e) => setField('unitPrice', e.target.value)}
            />
            <Input
              label="Advertised value (UGX)"
              type="number"
              value={editForm.advertisedValueUGX}
              onChange={(e) => setField('advertisedValueUGX', e.target.value)}
            />
            <Select
              label="Status"
              value={editForm.status}
              onChange={(e) => setField('status', e.target.value)}
            >
              {STATUSES.filter(Boolean).map((s) => (
                <option key={s} value={s}>
                  {formatStatus(s)}
                </option>
              ))}
            </Select>
            <Input
              label="District"
              value={editForm.district}
              onChange={(e) => setField('district', e.target.value)}
            />
            <Input
              label="Subcounty"
              value={editForm.subcounty}
              onChange={(e) => setField('subcounty', e.target.value)}
            />
            <Input
              label="Custom location"
              value={editForm.customLocation}
              onChange={(e) => setField('customLocation', e.target.value)}
            />
            <Select
              label="Ownership"
              value={editForm.ownership}
              onChange={(e) => setField('ownership', e.target.value)}
            >
              <option value="OWNER">Owner</option>
              <option value="BROKER">Broker</option>
            </Select>
            <Select
              label="Package"
              value={editForm.package}
              onChange={(e) => setField('package', e.target.value)}
            >
              <option value="STANDARD">Standard</option>
              <option value="PREMIUM">Premium</option>
            </Select>
            <Input
              label="Lease years"
              type="number"
              value={editForm.leaseYears}
              onChange={(e) => setField('leaseYears', e.target.value)}
            />
            <Input
              label="Cane age (months)"
              type="number"
              value={editForm.caneAgeMonths}
              onChange={(e) => setField('caneAgeMonths', e.target.value)}
            />
            <Input
              label="Harvests"
              type="number"
              value={editForm.harvests}
              onChange={(e) => setField('harvests', e.target.value)}
            />
            <Input
              label="Contact name"
              value={editForm.contactName}
              onChange={(e) => setField('contactName', e.target.value)}
            />
            <Input
              label="Contact phone"
              value={editForm.contactPhone}
              onChange={(e) => setField('contactPhone', e.target.value)}
            />
            <Input
              label="WhatsApp"
              value={editForm.contactWhatsapp}
              onChange={(e) => setField('contactWhatsapp', e.target.value)}
            />
          </div>

          <div className="flex gap-3 pt-2">
            <Button
              variant="secondary"
              className="flex-1"
              onClick={() => setShowEdit(false)}
            >
              Cancel
            </Button>
            <Button
              className="flex-1"
              loading={actionLoading}
              onClick={handleSaveEdit}
            >
              Save changes
            </Button>
          </div>
        </div>
      </Modal>

      {/* Renew modal */}
      <Modal open={showRenew} onClose={() => setShowRenew(false)} title="Renew Listing" size="sm">
        <div className="space-y-4">
          <p className="text-sm text-slate-600">
            Renew and republish <strong>{selected?.title}</strong>.
          </p>
          <Input
            label="Days to extend"
            type="number"
            min="1"
            value={renewDays}
            onChange={(e) => setRenewDays(e.target.value)}
          />
          <div className="flex gap-2 justify-end">
            <Button variant="secondary" onClick={() => setShowRenew(false)}>Cancel</Button>
            <Button variant="success" loading={actionLoading} onClick={handleRenew}>Renew</Button>
          </div>
        </div>
      </Modal>

      {/* Unpublish modal */}
      <Modal
        open={showUnpublish}
        onClose={() => { setShowUnpublish(false); setUnpublishReason(''); }}
        title="Unpublish Listing"
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-600">
            Remove <strong>{selected?.title}</strong> from the public feed and move it back to review.
          </p>
          <Textarea
            placeholder="Optional reason"
            value={unpublishReason}
            onChange={(e) => setUnpublishReason(e.target.value)}
            rows={3}
          />
          <div className="flex gap-2 justify-end">
            <Button variant="secondary" onClick={() => { setShowUnpublish(false); setUnpublishReason(''); }}>Cancel</Button>
            <Button variant="danger" loading={actionLoading} onClick={handleUnpublish}>Unpublish</Button>
          </div>
        </div>
      </Modal>

      {/* Reject modal */}
      <Modal
        open={showReject}
        onClose={() => {
          setShowReject(false);
          setRejectReason('');
        }}
        title="Reject Listing"
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-600">
            Rejecting <strong>{selected?.title}</strong>. Optionally provide a reason for the
            seller.
          </p>
          <Textarea
            label="Reason (optional)"
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder="e.g. Incomplete documents, unclear ownership…"
          />
          <div className="flex gap-3">
            <Button
              variant="secondary"
              className="flex-1"
              onClick={() => setShowReject(false)}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              className="flex-1"
              loading={actionLoading}
              onClick={handleReject}
            >
              Confirm Reject
            </Button>
          </div>
        </div>
      </Modal>

      {/* Delete confirm */}
      <Modal
        open={showDelete}
        onClose={() => setShowDelete(false)}
        title="Delete Listing"
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-600">
            Permanently delete <strong>{selected?.title}</strong>
            {selected?.status === 'PUBLISHED' && (
              <span className="text-red-600"> (currently published)</span>
            )}
            ? This cannot be undone. Related likes and connection requests will also be removed.
          </p>
          <div className="flex gap-3">
            <Button
              variant="secondary"
              className="flex-1"
              onClick={() => setShowDelete(false)}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              className="flex-1"
              loading={actionLoading}
              onClick={handleDelete}
            >
              <Trash2 className="w-4 h-4" /> Delete forever
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
