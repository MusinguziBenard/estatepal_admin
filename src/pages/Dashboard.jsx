import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Home,
  CreditCard,
  Link2,
  CheckCircle2,
  RefreshCw,
  ArrowRight,
} from 'lucide-react';
import { getDashboard, getProofs, getListings, getVerifications } from '../api/admin';
import { Card, StatCard, Spinner, Badge, Button } from '../components/ui';
import { formatRelative, statusColor, formatStatus, formatUGX } from '../utils/format';

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [pendingProofs, setPendingProofs] = useState([]);
  const [pendingListings, setPendingListings] = useState([]);
  const [pendingIds, setPendingIds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const [dash, proofs, listings, verifs] = await Promise.all([
        getDashboard(),
        getProofs().catch(() => []),
        getListings({ status: 'PROOF_SUBMITTED' }).catch(() => []),
        getVerifications().catch(() => []),
      ]);
      setStats(dash);
      setPendingProofs(Array.isArray(proofs) ? proofs.slice(0, 5) : []);
      setPendingListings(Array.isArray(listings) ? listings.slice(0, 5) : []);
      setPendingIds(Array.isArray(verifs) ? verifs.slice(0, 5) : []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-32">
        <Spinner className="w-10 h-10" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
          <p className="text-sm text-slate-500 mt-0.5">Overview of EstatePal marketplace</p>
        </div>
        <Button variant="secondary" size="sm" onClick={load}>
          <RefreshCw className="w-4 h-4" />
          Refresh
        </Button>
      </div>

      {error && (
        <div className="bg-red-50 text-red-700 px-4 py-3 rounded-lg text-sm">{error}</div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
        <StatCard label="Users" value={stats?.users ?? 0} icon={Users} color="blue" />
        <StatCard label="Listings" value={stats?.listings ?? 0} icon={Home} color="brand" />
        <StatCard label="Published" value={stats?.published ?? 0} icon={CheckCircle2} color="brand" />
        <StatCard
          label="Pending Proofs"
          value={stats?.pendingProofs ?? 0}
          icon={CreditCard}
          color="amber"
        />
        <StatCard
          label="Connections"
          value={stats?.connections ?? 0}
          icon={Link2}
          color="purple"
          className="col-span-2 lg:col-span-1"
        />
      </div>

      <div className="grid lg:grid-cols-3 gap-4 sm:gap-6">
        {/* Pending proofs */}
        <Card className="overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <h2 className="font-semibold text-slate-800">Pending Proofs</h2>
            <Link to="/proofs" className="text-xs text-brand-600 font-medium flex items-center gap-1">
              View all <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
          {pendingProofs.length === 0 ? (
            <p className="px-5 py-8 text-sm text-slate-400 text-center">No pending proofs</p>
          ) : (
            <ul className="divide-y divide-slate-50">
              {pendingProofs.map((p) => (
                <li key={p.id} className="px-5 py-3 hover:bg-slate-50">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-800 truncate">
                        {p.listings?.title || p.reference_code}
                      </p>
                      <p className="text-xs text-slate-400 mt-0.5">
                        {p.users?.name || p.users?.phone || 'User'} · {formatRelative(p.created_at)}
                      </p>
                    </div>
                    <Badge className={statusColor(p.kind)}>{p.kind}</Badge>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        {/* Listings awaiting review */}
        <Card className="overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <h2 className="font-semibold text-slate-800">Listings to Review</h2>
            <Link to="/listings?status=PROOF_SUBMITTED" className="text-xs text-brand-600 font-medium flex items-center gap-1">
              View all <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
          {pendingListings.length === 0 ? (
            <p className="px-5 py-8 text-sm text-slate-400 text-center">No listings pending</p>
          ) : (
            <ul className="divide-y divide-slate-50">
              {pendingListings.map((l) => (
                <li key={l.id} className="px-5 py-3 hover:bg-slate-50">
                  <p className="text-sm font-medium text-slate-800 truncate">{l.title}</p>
                  <div className="flex items-center gap-2 mt-0.5">
                    <Badge className={statusColor(l.status)}>{formatStatus(l.status)}</Badge>
                    <span className="text-xs text-slate-400">{formatUGX(l.advertisedValueUGX)}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        {/* ID verifications */}
        <Card className="overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <h2 className="font-semibold text-slate-800">ID Verifications</h2>
            <Link to="/verifications" className="text-xs text-brand-600 font-medium flex items-center gap-1">
              View all <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
          {pendingIds.length === 0 ? (
            <p className="px-5 py-8 text-sm text-slate-400 text-center">No pending IDs</p>
          ) : (
            <ul className="divide-y divide-slate-50">
              {pendingIds.map((u) => (
                <li key={u.id} className="px-5 py-3 hover:bg-slate-50">
                  <p className="text-sm font-medium text-slate-800 truncate">
                    {u.name || u.phone}
                  </p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {u.idFullName || '—'} · {formatRelative(u.idSubmittedAt)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
