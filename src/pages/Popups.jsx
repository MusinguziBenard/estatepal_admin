import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  MessageSquare,
  Plus,
  Pencil,
  Trash2,
  Power,
  PowerOff,
  RefreshCw,
  Smartphone,
  Navigation,
  FileText,
  Megaphone,
  Settings2,
  ExternalLink,
  ShieldAlert,
} from 'lucide-react';
import {
  listPopups,
  getPopupPreset,
  createPopup,
  updatePopup,
  activatePopup,
  deactivatePopup,
  deletePopup,
} from '../api/admin';
import {
  Card,
  Button,
  Input,
  Textarea,
  Select,
  Modal,
  Alert,
  Badge,
  Spinner,
  EmptyState,
  Table,
} from '../components/ui';
import { useConfirm } from '../context/ConfirmContext';

const PRESETS = [
  {
    type: 'app_update',
    label: 'App Update',
    description: 'Force or optional Play Store update with version gates',
    icon: Smartphone,
    color: 'bg-blue-50 text-blue-700 border-blue-200',
  },
  {
    type: 'in_app_navigation',
    label: 'In-App Navigation',
    description: 'Prompt users to open a key screen (profile, listings, sell…)',
    icon: Navigation,
    color: 'bg-violet-50 text-violet-700 border-violet-200',
  },
  {
    type: 'terms_policy',
    label: 'Terms / Policy',
    description: 'Terms or privacy update with optional Learn more link',
    icon: FileText,
    color: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  {
    type: 'promo_campaign',
    label: 'Promo / Campaign',
    description: 'Promotional CTA with primary + Maybe Later buttons',
    icon: Megaphone,
    color: 'bg-rose-50 text-rose-700 border-rose-200',
  },
  {
    type: 'custom',
    label: 'Custom',
    description: 'Full blank builder — any title, actions, and buttons',
    icon: Settings2,
    color: 'bg-slate-50 text-slate-700 border-slate-200',
  },
];

const PRIMARY_ACTIONS = [
  { value: 'dismiss_only', label: 'Dismiss only' },
  { value: 'in_app_route', label: 'In-app route' },
  { value: 'external_url', label: 'External URL / WhatsApp / tel' },
  { value: 'play_store_update', label: 'Open Play Store update' },
];

const SECONDARY_ACTIONS = [
  { value: 'dismiss_only', label: 'Dismiss only' },
  { value: 'in_app_route', label: 'In-app route' },
  { value: 'external_url', label: 'External URL' },
];

const AUDIENCES = [
  { value: 'all', label: 'Everyone' },
  { value: 'owners', label: 'Owners (has listings)' },
  { value: 'buyers', label: 'Buyers (has connections)' },
];

const FREQUENCIES = [
  { value: 'once_per_user', label: 'Once per user' },
  { value: 'once_per_version', label: 'Once per app version' },
  { value: 'every_open_until_dismissed', label: 'Every open until dismissed' },
];

const IN_APP_ROUTES = [
  { value: '/me', label: 'Profile / Me' },
  { value: '/sell', label: 'Post a Property / Sell' },
  { value: '/listings', label: 'My Listings' },
  { value: '/connections', label: 'Connections' },
  { value: '/home', label: 'Home feed' },
];

const emptyForm = () => ({
  presetType: 'custom',
  title: '',
  body: '',
  imageUrl: '',
  learnMoreText: '',
  learnMoreUrl: '',
  primaryButtonText: 'OK',
  primaryActionType: 'dismiss_only',
  primaryActionTarget: '',
  secondaryButtonText: '',
  secondaryActionType: '',
  secondaryActionTarget: '',
  targetAudience: 'all',
  minRequiredVersion: '',
  latestVersion: '',
  isBlocking: false,
  frequency: 'once_per_user',
  isActive: true,
  expiresAt: '',
  priority: 0,
});

function presetLabel(type) {
  return PRESETS.find((p) => p.type === type)?.label || type || 'Custom';
}

function formatDate(iso) {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleString();
  } catch {
    return iso;
  }
}

function toLocalDatetimeValue(iso) {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  } catch {
    return '';
  }
}

function fromLocalDatetimeValue(local) {
  if (!local || !String(local).trim()) return null;
  try {
    const d = new Date(local);
    if (Number.isNaN(d.getTime())) return null;
    return d.toISOString();
  } catch {
    return null;
  }
}

function rowToForm(row) {
  return {
    presetType: row.presetType || 'custom',
    title: row.title || '',
    body: row.body || '',
    imageUrl: row.imageUrl || '',
    learnMoreText: row.learnMoreText || '',
    learnMoreUrl: row.learnMoreUrl || '',
    primaryButtonText: row.primaryButtonText || 'OK',
    primaryActionType: row.primaryActionType || 'dismiss_only',
    primaryActionTarget: row.primaryActionTarget || '',
    secondaryButtonText: row.secondaryButtonText || '',
    secondaryActionType: row.secondaryActionType || '',
    secondaryActionTarget: row.secondaryActionTarget || '',
    targetAudience: row.targetAudience || 'all',
    minRequiredVersion: row.minRequiredVersion || '',
    latestVersion: row.latestVersion || '',
    isBlocking: !!row.isBlocking,
    frequency: row.frequency || 'once_per_user',
    isActive: row.isActive !== false,
    expiresAt: toLocalDatetimeValue(row.expiresAt),
    priority: row.priority ?? 0,
  };
}

function formToPayload(form) {
  const payload = {
    presetType: form.presetType || 'custom',
    title: form.title.trim(),
    body: form.body.trim(),
    imageUrl: form.imageUrl.trim() || null,
    learnMoreText: form.learnMoreText.trim() || null,
    learnMoreUrl: form.learnMoreUrl.trim() || null,
    primaryButtonText: form.primaryButtonText.trim() || 'OK',
    primaryActionType: form.primaryActionType || 'dismiss_only',
    primaryActionTarget: form.primaryActionTarget.trim() || null,
    secondaryButtonText: form.secondaryButtonText.trim() || null,
    secondaryActionType: form.secondaryActionType || null,
    secondaryActionTarget: form.secondaryActionTarget.trim() || null,
    targetAudience: form.targetAudience || 'all',
    minRequiredVersion: form.minRequiredVersion.trim() || null,
    latestVersion: form.latestVersion.trim() || null,
    isBlocking: !!form.isBlocking,
    frequency: form.frequency || 'once_per_user',
    isActive: form.isActive !== false,
    expiresAt: fromLocalDatetimeValue(form.expiresAt),
    priority: Number(form.priority) || 0,
  };

  // Clear targets when action type does not need them
  if (payload.primaryActionType === 'dismiss_only' || payload.primaryActionType === 'play_store_update') {
    payload.primaryActionTarget = null;
  }
  if (!payload.secondaryButtonText) {
    payload.secondaryActionType = null;
    payload.secondaryActionTarget = null;
  } else if (payload.secondaryActionType === 'dismiss_only' || !payload.secondaryActionType) {
    payload.secondaryActionType = payload.secondaryActionType || 'dismiss_only';
    payload.secondaryActionTarget = null;
  }

  return payload;
}

export default function Popups() {
  const { confirm, notice } = useConfirm();

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);
  const [filter, setFilter] = useState('all'); // all | active | inactive
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm());
  const [presetPicking, setPresetPicking] = useState(true);
  const [loadingPreset, setLoadingPreset] = useState(false);

  const showToast = (type, msg) => {
    setToast({ type, msg });
    window.setTimeout(() => setToast(null), 4500);
  };

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await listPopups();
      setRows(Array.isArray(data) ? data : []);
    } catch (err) {
      showToast('error', err.message || 'Failed to load pop-ups');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    if (filter === 'active') return rows.filter((r) => r.isActive);
    if (filter === 'inactive') return rows.filter((r) => !r.isActive);
    return rows;
  }, [rows, filter]);

  const stats = useMemo(() => {
    const active = rows.filter((r) => r.isActive).length;
    const blocking = rows.filter((r) => r.isActive && r.isBlocking).length;
    const expired = rows.filter((r) => r.expiresAt && new Date(r.expiresAt) < new Date()).length;
    return { total: rows.length, active, blocking, expired };
  }, [rows]);

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyForm());
    setPresetPicking(true);
    setModalOpen(true);
  };

  const openEdit = (row) => {
    setEditingId(row.id);
    setForm(rowToForm(row));
    setPresetPicking(false);
    setModalOpen(true);
  };

  const closeModal = () => {
    if (saving) return;
    setModalOpen(false);
    setEditingId(null);
    setPresetPicking(true);
    setForm(emptyForm());
  };

  const applyPreset = async (type) => {
    setLoadingPreset(true);
    try {
      const draft = await getPopupPreset(type);
      setForm({
        ...emptyForm(),
        ...rowToForm({
          ...draft,
          // ensure all keys exist even if preset omits nulls
          imageUrl: draft.imageUrl,
          learnMoreText: draft.learnMoreText,
          learnMoreUrl: draft.learnMoreUrl,
          secondaryButtonText: draft.secondaryButtonText,
          secondaryActionType: draft.secondaryActionType,
          secondaryActionTarget: draft.secondaryActionTarget,
          minRequiredVersion: draft.minRequiredVersion,
          latestVersion: draft.latestVersion,
          expiresAt: draft.expiresAt,
        }),
        presetType: type,
      });
      setPresetPicking(false);
    } catch (err) {
      // Fallback local drafts if backend preset endpoint fails
      const local = {
        app_update: {
          presetType: 'app_update',
          title: 'New Update Available',
          body: 'A new version of EstatePal is available with faster search and improvements. Please update to continue.',
          primaryButtonText: 'Update Now',
          primaryActionType: 'play_store_update',
          secondaryButtonText: 'Later',
          secondaryActionType: 'dismiss_only',
          frequency: 'once_per_version',
          priority: 100,
        },
        in_app_navigation: {
          presetType: 'in_app_navigation',
          title: 'Complete your profile',
          body: 'Finish identity verification to build trust with buyers and unlock more features.',
          primaryButtonText: 'Go to Profile',
          primaryActionType: 'in_app_route',
          primaryActionTarget: '/me',
          secondaryButtonText: 'Maybe Later',
          secondaryActionType: 'dismiss_only',
          frequency: 'once_per_user',
          priority: 40,
        },
        terms_policy: {
          presetType: 'terms_policy',
          title: 'Updates to our Terms of Service',
          body: 'We have updated our Terms of Service and Privacy Policy. Please review and accept to continue using EstatePal.',
          learnMoreText: 'Learn more',
          learnMoreUrl: 'https://estatepal.app/terms',
          primaryButtonText: 'OK / I Agree',
          primaryActionType: 'dismiss_only',
          isBlocking: true,
          frequency: 'once_per_user',
          priority: 90,
        },
        promo_campaign: {
          presetType: 'promo_campaign',
          title: 'List free this week!',
          body: 'List your land or sugarcane plantation free this week. Reach serious buyers across Uganda.',
          primaryButtonText: 'Post Now',
          primaryActionType: 'in_app_route',
          primaryActionTarget: '/sell',
          secondaryButtonText: 'Maybe Later',
          secondaryActionType: 'dismiss_only',
          frequency: 'once_per_user',
          priority: 30,
        },
        custom: emptyForm(),
      };
      setForm({ ...emptyForm(), ...(local[type] || emptyForm()), presetType: type });
      setPresetPicking(false);
      if (err?.message) {
        // soft notice only
        console.warn('Preset endpoint fallback:', err.message);
      }
    } finally {
      setLoadingPreset(false);
    }
  };

  const setField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const validateForm = () => {
    if (!form.title.trim()) return 'Title is required';
    if (!form.body.trim()) return 'Body is required';
    if (!form.primaryButtonText.trim()) return 'Primary button text is required';
    if (
      (form.primaryActionType === 'in_app_route' || form.primaryActionType === 'external_url') &&
      !form.primaryActionTarget.trim()
    ) {
      return 'Primary action target is required for this action type';
    }
    if (
      form.secondaryButtonText.trim() &&
      (form.secondaryActionType === 'in_app_route' || form.secondaryActionType === 'external_url') &&
      !form.secondaryActionTarget.trim()
    ) {
      return 'Secondary action target is required for this action type';
    }
    return null;
  };

  const save = async () => {
    const errMsg = validateForm();
    if (errMsg) {
      showToast('error', errMsg);
      return;
    }
    const payload = formToPayload(form);
    setSaving(true);
    try {
      if (editingId) {
        await updatePopup(editingId, payload);
        showToast('success', 'Pop-up updated');
      } else {
        await createPopup(payload);
        showToast('success', 'Pop-up created');
      }
      closeModal();
      await load();
    } catch (err) {
      showToast('error', err.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (row) => {
    try {
      if (row.isActive) {
        await deactivatePopup(row.id);
        showToast('success', 'Pop-up deactivated');
      } else {
        await activatePopup(row.id);
        showToast('success', 'Pop-up activated');
      }
      await load();
    } catch (err) {
      showToast('error', err.message || 'Failed to toggle status');
    }
  };

  const remove = async (row) => {
    const ok = await confirm({
      title: 'Delete this pop-up?',
      message: `"${row.title}" will be permanently removed. Users will no longer see it.`,
      confirmLabel: 'Delete',
      destructive: true,
    });
    if (!ok) return;
    try {
      await deletePopup(row.id);
      showToast('success', 'Pop-up deleted');
      await load();
    } catch (err) {
      showToast('error', err.message || 'Delete failed');
    }
  };

  const columns = [
    {
      key: 'title',
      label: 'Pop-up',
      render: (row) => (
        <div className="min-w-[200px] max-w-sm">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-medium text-slate-900">{row.title}</span>
            {row.isBlocking && (
              <Badge className="bg-red-50 text-red-700 border border-red-200">
                <ShieldAlert className="w-3 h-3 mr-0.5 inline" />
                Blocking
              </Badge>
            )}
          </div>
          <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">{row.body}</p>
        </div>
      ),
    },
    {
      key: 'presetType',
      label: 'Type',
      render: (row) => (
        <span className="text-xs font-medium text-slate-600 whitespace-nowrap">
          {presetLabel(row.presetType)}
        </span>
      ),
    },
    {
      key: 'audience',
      label: 'Audience',
      render: (row) => (
        <span className="text-xs text-slate-600 capitalize">{row.targetAudience || 'all'}</span>
      ),
    },
    {
      key: 'priority',
      label: 'Priority',
      render: (row) => <span className="tabular-nums text-slate-700">{row.priority ?? 0}</span>,
    },
    {
      key: 'status',
      label: 'Status',
      render: (row) => {
        const expired = row.expiresAt && new Date(row.expiresAt) < new Date();
        if (expired) {
          return <Badge className="bg-slate-100 text-slate-600 border border-slate-200">Expired</Badge>;
        }
        return row.isActive ? (
          <Badge className="bg-emerald-50 text-emerald-700 border border-emerald-200">Active</Badge>
        ) : (
          <Badge className="bg-slate-100 text-slate-500 border border-slate-200">Inactive</Badge>
        );
      },
    },
    {
      key: 'expiresAt',
      label: 'Expires',
      render: (row) => (
        <span className="text-xs text-slate-500 whitespace-nowrap">{formatDate(row.expiresAt)}</span>
      ),
    },
    {
      key: 'actions',
      label: '',
      className: 'text-right',
      render: (row) => (
        <div className="flex items-center justify-end gap-1" onClick={(e) => e.stopPropagation()}>
          <Button
            variant="ghost"
            size="sm"
            title={row.isActive ? 'Deactivate' : 'Activate'}
            onClick={() => toggleActive(row)}
          >
            {row.isActive ? <PowerOff className="w-4 h-4" /> : <Power className="w-4 h-4 text-emerald-600" />}
          </Button>
          <Button variant="ghost" size="sm" title="Edit" onClick={() => openEdit(row)}>
            <Pencil className="w-4 h-4" />
          </Button>
          <Button variant="ghost" size="sm" title="Delete" onClick={() => remove(row)}>
            <Trash2 className="w-4 h-4 text-red-500" />
          </Button>
        </div>
      ),
    },
  ];

  const needsPrimaryTarget =
    form.primaryActionType === 'in_app_route' || form.primaryActionType === 'external_url';
  const needsSecondaryTarget =
    !!form.secondaryButtonText.trim() &&
    (form.secondaryActionType === 'in_app_route' || form.secondaryActionType === 'external_url');

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <MessageSquare className="w-6 h-6 text-brand-600" />
            Pop-Ups &amp; Announcements
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Manage in-app modals without shipping a new mobile build. Changes apply to the next app open.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={load} disabled={loading}>
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button size="sm" onClick={openCreate}>
            <Plus className="w-4 h-4" />
            New pop-up
          </Button>
        </div>
      </div>

      {toast && (
        <Alert type={toast.type} onClose={() => setToast(null)}>
          {toast.msg}
        </Alert>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Card className="p-4">
          <p className="text-xs font-medium text-slate-500">Total</p>
          <p className="text-xl font-bold text-slate-900 mt-0.5">{stats.total}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-medium text-slate-500">Active</p>
          <p className="text-xl font-bold text-emerald-700 mt-0.5">{stats.active}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-medium text-slate-500">Blocking</p>
          <p className="text-xl font-bold text-red-600 mt-0.5">{stats.blocking}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-medium text-slate-500">Expired</p>
          <p className="text-xl font-bold text-slate-600 mt-0.5">{stats.expired}</p>
        </Card>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {[
          { id: 'all', label: 'All' },
          { id: 'active', label: 'Active' },
          { id: 'inactive', label: 'Inactive' },
        ].map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFilter(f.id)}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
              filter === f.id
                ? 'bg-brand-50 text-brand-700 border border-brand-200'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <Card className="p-0 overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Spinner className="w-8 h-8" />
          </div>
        ) : (
          <Table
            columns={columns}
            rows={filtered}
            keyField="id"
            onRowClick={openEdit}
            empty={
              <EmptyState
                icon={MessageSquare}
                title="No pop-ups yet"
                description="Create an App Update, promo, terms notice, or custom modal. It will show in the mobile app on the next launch."
                action={
                  <Button onClick={openCreate}>
                    <Plus className="w-4 h-4" /> Create first pop-up
                  </Button>
                }
              />
            }
          />
        )}
      </Card>

      <Modal
        open={modalOpen}
        onClose={closeModal}
        title={editingId ? 'Edit pop-up' : presetPicking ? 'Choose a template' : 'Create pop-up'}
        size={presetPicking && !editingId ? 'lg' : 'xl'}
      >
        {presetPicking && !editingId ? (
          <div className="space-y-4">
            <p className="text-sm text-slate-600">
              Start from a pre-configured preset (fully editable) or build a custom pop-up from scratch.
            </p>
            {loadingPreset ? (
              <div className="flex justify-center py-10">
                <Spinner />
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 gap-3">
                {PRESETS.map((p) => {
                  const Icon = p.icon;
                  return (
                    <button
                      key={p.type}
                      type="button"
                      onClick={() => applyPreset(p.type)}
                      className={`text-left p-4 rounded-xl border-2 hover:shadow-sm transition-all ${p.color}`}
                    >
                      <div className="flex items-start gap-3">
                        <div className="w-10 h-10 rounded-lg bg-white/80 flex items-center justify-center shrink-0">
                          <Icon className="w-5 h-5" />
                        </div>
                        <div>
                          <p className="font-semibold text-sm">{p.label}</p>
                          <p className="text-xs mt-0.5 opacity-80 leading-relaxed">{p.description}</p>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
            {editingId === null && (
              <div className="pt-1">
                <Button variant="ghost" size="sm" onClick={closeModal}>
                  Cancel
                </Button>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge className="bg-slate-100 text-slate-700 border border-slate-200">
                {presetLabel(form.presetType)}
              </Badge>
              {!editingId && (
                <button
                  type="button"
                  className="text-xs text-brand-700 hover:underline"
                  onClick={() => setPresetPicking(true)}
                >
                  Change template
                </button>
              )}
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <Input
                  label="Title"
                  value={form.title}
                  onChange={(e) => setField('title', e.target.value)}
                  maxLength={200}
                  placeholder="e.g. New Update Available"
                />
              </div>
              <div className="sm:col-span-2">
                <Textarea
                  label="Body message"
                  value={form.body}
                  onChange={(e) => setField('body', e.target.value)}
                  rows={4}
                  placeholder="Message shown in the modal"
                />
              </div>
              <Input
                label="Banner image URL (optional)"
                value={form.imageUrl}
                onChange={(e) => setField('imageUrl', e.target.value)}
                placeholder="https://…"
              />
              <Select
                label="Target audience"
                value={form.targetAudience}
                onChange={(e) => setField('targetAudience', e.target.value)}
              >
                {AUDIENCES.map((a) => (
                  <option key={a.value} value={a.value}>
                    {a.label}
                  </option>
                ))}
              </Select>
            </div>

            <div className="border-t border-slate-100 pt-4 space-y-3">
              <h3 className="text-sm font-semibold text-slate-800">Inline learn-more link (optional)</h3>
              <div className="grid sm:grid-cols-2 gap-4">
                <Input
                  label="Link label"
                  value={form.learnMoreText}
                  onChange={(e) => setField('learnMoreText', e.target.value)}
                  placeholder="Learn more"
                  maxLength={80}
                />
                <Input
                  label="Link URL"
                  value={form.learnMoreUrl}
                  onChange={(e) => setField('learnMoreUrl', e.target.value)}
                  placeholder="https://estatepal.app/terms"
                />
              </div>
            </div>

            <div className="border-t border-slate-100 pt-4 space-y-3">
              <h3 className="text-sm font-semibold text-slate-800">Primary button</h3>
              <div className="grid sm:grid-cols-2 gap-4">
                <Input
                  label="Button label"
                  value={form.primaryButtonText}
                  onChange={(e) => setField('primaryButtonText', e.target.value)}
                  maxLength={60}
                />
                <Select
                  label="Action type"
                  value={form.primaryActionType}
                  onChange={(e) => setField('primaryActionType', e.target.value)}
                >
                  {PRIMARY_ACTIONS.map((a) => (
                    <option key={a.value} value={a.value}>
                      {a.label}
                    </option>
                  ))}
                </Select>
                {needsPrimaryTarget && form.primaryActionType === 'in_app_route' && (
                  <div className="sm:col-span-2 space-y-2">
                    <Select
                      label="In-app screen"
                      value={
                        IN_APP_ROUTES.some((r) => r.value === form.primaryActionTarget)
                          ? form.primaryActionTarget
                          : '__custom__'
                      }
                      onChange={(e) => {
                        if (e.target.value === '__custom__') {
                          setField('primaryActionTarget', form.primaryActionTarget || '');
                        } else {
                          setField('primaryActionTarget', e.target.value);
                        }
                      }}
                    >
                      {IN_APP_ROUTES.map((r) => (
                        <option key={r.value} value={r.value}>
                          {r.label}
                        </option>
                      ))}
                      <option value="__custom__">Custom path…</option>
                    </Select>
                    {!IN_APP_ROUTES.some((r) => r.value === form.primaryActionTarget) && (
                      <Input
                        label="Custom route path"
                        value={form.primaryActionTarget}
                        onChange={(e) => setField('primaryActionTarget', e.target.value)}
                        placeholder="/me or /listings/abc"
                      />
                    )}
                  </div>
                )}
                {needsPrimaryTarget && form.primaryActionType === 'external_url' && (
                  <div className="sm:col-span-2">
                    <Input
                      label="External URL"
                      value={form.primaryActionTarget}
                      onChange={(e) => setField('primaryActionTarget', e.target.value)}
                      placeholder="https://… or https://wa.me/256… or tel:+256…"
                    />
                  </div>
                )}
                {form.primaryActionType === 'play_store_update' && (
                  <p className="sm:col-span-2 text-xs text-slate-500 flex items-start gap-1.5">
                    <ExternalLink className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                    The mobile app opens its own Play Store listing using the installed package id. No target URL needed.
                  </p>
                )}
              </div>
            </div>

            <div className="border-t border-slate-100 pt-4 space-y-3">
              <h3 className="text-sm font-semibold text-slate-800">Secondary button (optional)</h3>
              <div className="grid sm:grid-cols-2 gap-4">
                <Input
                  label="Button label"
                  value={form.secondaryButtonText}
                  onChange={(e) => setField('secondaryButtonText', e.target.value)}
                  placeholder="Maybe Later"
                  maxLength={60}
                />
                <Select
                  label="Action type"
                  value={form.secondaryActionType || 'dismiss_only'}
                  onChange={(e) => setField('secondaryActionType', e.target.value)}
                  disabled={!form.secondaryButtonText.trim()}
                >
                  {SECONDARY_ACTIONS.map((a) => (
                    <option key={a.value} value={a.value}>
                      {a.label}
                    </option>
                  ))}
                </Select>
                {needsSecondaryTarget && form.secondaryActionType === 'in_app_route' && (
                  <div className="sm:col-span-2">
                    <Input
                      label="In-app route path"
                      value={form.secondaryActionTarget}
                      onChange={(e) => setField('secondaryActionTarget', e.target.value)}
                      placeholder="/me"
                    />
                  </div>
                )}
                {needsSecondaryTarget && form.secondaryActionType === 'external_url' && (
                  <div className="sm:col-span-2">
                    <Input
                      label="External URL"
                      value={form.secondaryActionTarget}
                      onChange={(e) => setField('secondaryActionTarget', e.target.value)}
                      placeholder="https://…"
                    />
                  </div>
                )}
              </div>
            </div>

            {(form.presetType === 'app_update' ||
              form.minRequiredVersion ||
              form.latestVersion ||
              form.primaryActionType === 'play_store_update') && (
              <div className="border-t border-slate-100 pt-4 space-y-3">
                <h3 className="text-sm font-semibold text-slate-800">Version gates (App Update)</h3>
                <p className="text-xs text-slate-500">
                  Forced when installed &lt; min required. Optional prompt when min ≤ installed &lt; latest.
                </p>
                <div className="grid sm:grid-cols-2 gap-4">
                  <Input
                    label="Min required version"
                    value={form.minRequiredVersion}
                    onChange={(e) => setField('minRequiredVersion', e.target.value)}
                    placeholder="e.g. 1.4.0"
                  />
                  <Input
                    label="Latest version"
                    value={form.latestVersion}
                    onChange={(e) => setField('latestVersion', e.target.value)}
                    placeholder="e.g. 1.5.2"
                  />
                </div>
              </div>
            )}

            <div className="border-t border-slate-100 pt-4 space-y-3">
              <h3 className="text-sm font-semibold text-slate-800">Display rules</h3>
              <div className="grid sm:grid-cols-2 gap-4">
                <Select
                  label="Frequency"
                  value={form.frequency}
                  onChange={(e) => setField('frequency', e.target.value)}
                >
                  {FREQUENCIES.map((f) => (
                    <option key={f.value} value={f.value}>
                      {f.label}
                    </option>
                  ))}
                </Select>
                <Input
                  label="Priority (higher wins)"
                  type="number"
                  min={0}
                  max={1000}
                  value={form.priority}
                  onChange={(e) => setField('priority', e.target.value)}
                />
                <Input
                  label="Expires at (optional)"
                  type="datetime-local"
                  value={form.expiresAt}
                  onChange={(e) => setField('expiresAt', e.target.value)}
                />
                <div className="flex flex-col gap-3 justify-end pb-1">
                  <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      className="rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                      checked={!!form.isBlocking}
                      onChange={(e) => setField('isBlocking', e.target.checked)}
                    />
                    Blocking (hide dismiss / force action)
                  </label>
                  <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      className="rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                      checked={form.isActive !== false}
                      onChange={(e) => setField('isActive', e.target.checked)}
                    />
                    Active immediately
                  </label>
                </div>
              </div>
            </div>

            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2 border-t border-slate-100">
              <Button variant="secondary" onClick={closeModal} disabled={saving}>
                Cancel
              </Button>
              <Button loading={saving} onClick={save}>
                {editingId ? 'Save changes' : 'Create pop-up'}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
