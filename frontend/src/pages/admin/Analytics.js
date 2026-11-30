import React, { useEffect, useState } from 'react';
import { adminStatsAPI } from '../../services/api';
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  BarChart, Bar, PieChart, Pie, Cell, Legend
} from 'recharts';
import { Activity, DollarSign, ShoppingBag, Users, RefreshCw, TrendingUp } from 'lucide-react';

const COLORS = ['#00FF66', '#38BDF8', '#A78BFA', '#F59E0B', '#F472B6', '#FB7185', '#2DD4BF', '#94A3B8'];
const PERIODS = [{ value: '7d', label: '7 jours' }, { value: '30d', label: '30 jours' }, { value: '90d', label: '90 jours' }, { value: '365d', label: '12 mois' }];
const money = (value) => '$' + Number(value || 0).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const Metric = ({ title, value, icon: Icon, hint }) => (
  <div className="min-w-0 rounded-xl border border-dark-lighter bg-dark-light p-4 sm:p-5">
    <div className="flex items-center justify-between gap-3">
      <p className="text-sm text-gray-400">{title}</p>
      <Icon className="h-5 w-5 shrink-0 text-primary" />
    </div>
    <p className="mt-3 break-words text-2xl font-bold text-white sm:text-3xl">{value}</p>
    <p className="mt-1 text-xs text-gray-500">{hint}</p>
  </div>
);

const AdminAnalytics = () => {
  const [period, setPeriod] = useState('30d');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatedAt, setUpdatedAt] = useState(null);

  const load = async (selectedPeriod = period) => {
    try {
      setError('');
      const response = await adminStatsAPI.getAnalytics(selectedPeriod);
      setData(response.data);
      setUpdatedAt(new Date());
    } catch (err) {
      setError(err.response?.data?.detail || 'Impossible de charger les statistiques.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setLoading(true);
    load(period);
    const timer = setInterval(() => load(period), 60000);
    return () => clearInterval(timer);
    // Reload when the selected period changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [period]);

  const summary = data?.summary || {};
  const daily = (data?.daily_sales || []).map((item) => ({
    ...item,
    label: new Date(item.date + 'T00:00:00').toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' })
  }));

  return (
    <div className="min-w-0 space-y-6 p-4 sm:p-6 lg:p-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-primary">Pilotage commercial</p>
          <h1 className="font-poppins text-2xl font-bold text-white sm:text-3xl lg:text-4xl">KOFFI ANALYTICS</h1>
          <p className="mt-2 text-sm text-gray-400">Analyse des ventes réellement payées et de l'activité de la boutique.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select value={period} onChange={(event) => setPeriod(event.target.value)} className="rounded-lg border border-dark-lighter bg-dark-light px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-primary" aria-label="Période des statistiques">
            {PERIODS.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
          </select>
          <button type="button" onClick={() => load()} className="inline-flex items-center gap-2 rounded-lg bg-primary px-3 py-2 text-sm font-semibold text-dark hover:opacity-90">
            <RefreshCw className="h-4 w-4" /> Actualiser
          </button>
        </div>
      </div>

      {error && <div role="alert" className="rounded-lg border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-300">{error}</div>}
      {loading && !data ? (
        <div className="flex min-h-56 items-center justify-center text-gray-400"><Activity className="mr-3 h-5 w-5 animate-pulse" /> Chargement des analyses…</div>
      ) : data && (
        <>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <Metric title="Chiffre d'affaires encaissé" value={money(summary.revenue)} icon={DollarSign} hint="Commandes avec paiement confirmé" />
            <Metric title="Commandes payées" value={summary.paid_orders || 0} icon={ShoppingBag} hint="Sur la période sélectionnée" />
            <Metric title="Panier moyen payé" value={money(summary.average_order_value)} icon={TrendingUp} hint="CA encaissé ÷ commandes payées" />
            <Metric title="Clients" value={summary.total_customers || 0} icon={Users} hint={`${summary.new_customers || 0} nouveaux sur la période`} />
          </div>

          <section className="rounded-xl border border-dark-lighter bg-dark-light p-4 sm:p-6">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
              <div><h2 className="text-lg font-bold text-white sm:text-xl">Évolution du chiffre d'affaires</h2><p className="text-xs text-gray-400">Sommes encaissées par date de commande</p></div>
              <span className="text-xs text-gray-500">Actualisé {updatedAt?.toLocaleTimeString('fr-FR') || '—'}</span>
            </div>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={daily} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <defs><linearGradient id="revenueFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#00FF66" stopOpacity={0.3} /><stop offset="100%" stopColor="#00FF66" stopOpacity={0.02} /></linearGradient></defs>
                  <CartesianGrid stroke="#26332B" strokeDasharray="3 3" />
                  <XAxis dataKey="label" tick={{ fill: '#9CA3AF', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: '#9CA3AF', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip formatter={(value) => money(value)} contentStyle={{ background: '#111A13', border: '1px solid #285238', borderRadius: 10, color: '#fff' }} />
                  <Area type="monotone" dataKey="revenue" name="CA encaissé" stroke="#00FF66" strokeWidth={3} fill="url(#revenueFill)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </section>

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            <section className="min-w-0 rounded-xl border border-dark-lighter bg-dark-light p-4 sm:p-6">
              <h2 className="mb-1 text-lg font-bold text-white">Catégories les plus vendues</h2>
              <p className="mb-4 text-xs text-gray-400">Unités présentes dans les commandes payées</p>
              {(data.top_categories || []).length ? <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.top_categories} layout="vertical" margin={{ left: 12, right: 16 }}>
                    <CartesianGrid stroke="#26332B" strokeDasharray="3 3" horizontal={false} />
                    <XAxis type="number" tick={{ fill: '#9CA3AF', fontSize: 11 }} />
                    <YAxis type="category" dataKey="name" width={100} tick={{ fill: '#D1D5DB', fontSize: 11 }} />
                    <Tooltip contentStyle={{ background: '#111A13', border: '1px solid #285238', borderRadius: 10 }} />
                    <Bar dataKey="units" name="Articles vendus" radius={[0, 6, 6, 0]}>{data.top_categories.map((entry, index) => <Cell key={entry.name} fill={COLORS[index % COLORS.length]} />)}</Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div> : <p className="py-12 text-center text-sm text-gray-500">Pas encore de vente payée sur cette période.</p>}
            </section>

            <section className="min-w-0 rounded-xl border border-dark-lighter bg-dark-light p-4 sm:p-6">
              <h2 className="mb-1 text-lg font-bold text-white">Répartition des commandes</h2>
              <p className="mb-4 text-xs text-gray-400">Statuts de toutes les commandes de la période</p>
              {(data.order_statuses || []).length ? <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={data.order_statuses} dataKey="count" nameKey="status" cx="50%" cy="45%" outerRadius={90} label={({ name, value }) => `${name}: ${value}`}>
                      {data.order_statuses.map((entry, index) => <Cell key={entry.status} fill={COLORS[index % COLORS.length]} />)}
                    </Pie>
                    <Tooltip contentStyle={{ background: '#111A13', border: '1px solid #285238', borderRadius: 10 }} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div> : <p className="py-12 text-center text-sm text-gray-500">Aucune commande sur cette période.</p>}
            </section>
          </div>

          <section className="rounded-xl border border-primary/30 bg-dark-light p-4 sm:p-6">
            <div className="flex items-start gap-3">
              <TrendingUp className="mt-1 h-5 w-5 shrink-0 text-primary" />
              <div><h2 className="font-bold text-white">Projection indicative sur 7 jours</h2>
                <p className="mt-1 text-2xl font-bold text-primary">{money(data.forecast?.next_7_days_revenue)}</p>
                <p className="mt-2 text-xs leading-relaxed text-gray-400">{data.forecast?.method} Cette projection n'est pas une garantie de ventes futures.</p>
              </div>
            </div>
          </section>

          <section className="rounded-xl border border-dark-lighter bg-dark-light p-4 sm:p-6">
            <h2 className="mb-4 text-lg font-bold text-white">Clients les plus actifs</h2>
            <p className="mb-4 text-xs text-gray-400">Classement selon les commandes payées et le montant dépensé.</p>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] text-left text-sm">
                <thead className="text-xs uppercase text-gray-500"><tr><th className="pb-3 pr-4">Client</th><th className="pb-3 pr-4">Commandes payées</th><th className="pb-3">Montant dépensé</th></tr></thead>
                <tbody>{(data.top_customers || []).map((customer, index) => <tr key={customer.email + index} className="border-t border-dark-lighter"><td className="py-3 pr-4"><p className="font-semibold text-white">{customer.name}</p><p className="text-xs text-gray-500">{customer.email}</p></td><td className="py-3 pr-4 text-gray-300">{customer.orders}</td><td className="py-3 font-semibold text-primary">{money(customer.spent)}</td></tr>)}</tbody>
              </table>
              {!data.top_customers?.length && <p className="py-8 text-center text-sm text-gray-500">Aucun client avec paiement confirmé sur cette période.</p>}
            </div>
          </section>
        </>
      )}
      <p className="text-xs text-gray-600">Les revenus et classements financiers reposent exclusivement sur les commandes dont le paiement est confirmé. Les réservations non payées ne sont pas comptabilisées comme chiffre d'affaires.</p>
    </div>
  );
};

export default AdminAnalytics;
