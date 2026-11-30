import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { adminStatsAPI } from '../../services/api';
import { Activity, AlertCircle, ArrowDownRight, ArrowUpRight, BarChart3, CalendarDays, CheckCircle2, Clock3, DollarSign, Package, RefreshCw, ShoppingBag, Users, Download } from 'lucide-react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, Bar, BarChart } from 'recharts';

const PERIODS = [{ label: '7 jours', value: 7 }, { label: '30 jours', value: 30 }, { label: '90 jours', value: 90 }];
const money = (value) => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(Number(value || 0));
const number = (value) => new Intl.NumberFormat('fr-FR').format(Number(value || 0));

const Metric = ({ title, value, note, icon: Icon, tone = 'green' }) => {
  const tones = { green: 'bg-primary/10 text-primary', blue: 'bg-blue-500/10 text-blue-400', orange: 'bg-orange-500/10 text-orange-400', purple: 'bg-purple-500/10 text-purple-400' };
  return <article className="min-w-0 rounded-2xl border border-white/5 bg-dark-light p-4 sm:p-5">
    <div className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="text-sm text-gray-400">{title}</p><p className="mt-2 break-words text-2xl font-bold text-white sm:text-3xl">{value}</p></div><span className={`rounded-xl p-3 ${tones[tone]}`}><Icon size={21}/></span></div>
    {note && <p className="mt-3 text-xs text-gray-500">{note}</p>}
  </article>;
};

const AdminStatistics = () => {
  const [days, setDays] = useState(30);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    setLoading(true); setError('');
    try { const response = await adminStatsAPI.getAnalytics(days); setData(response.data); }
    catch (err) { setError(err.response?.data?.detail || 'Impossible de charger les statistiques.'); }
    finally { setLoading(false); }
  }, [days]);
  useEffect(() => { load(); }, [load]);

  const chartData = useMemo(() => (data?.sales_over_time || []).map((item) => ({
    ...item,
    label: new Date(`${item.date}T12:00:00`).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' }),
  })), [data]);

  const statusItems = [
    ['En attente', data?.orders_by_status?.pending || 0, 'bg-amber-400'],
    ['Validées', data?.orders_by_status?.confirmed || 0, 'bg-sky-400'],
    ['En traitement', data?.orders_by_status?.processing || 0, 'bg-indigo-400'],
    ['Expédiées', data?.orders_by_status?.shipped || 0, 'bg-violet-400'],
    ['Livrées', data?.orders_by_status?.delivered || 0, 'bg-primary'],
    ['Refusées / annulées', data?.orders_by_status?.cancelled || 0, 'bg-red-400'],
  ];
  const statusTotal = statusItems.reduce((sum, item) => sum + item[1], 0);
  const periodRevenue = Number(data?.period_revenue || 0);
  const previousRevenue = Number(data?.previous_period_revenue || 0);
  const revenueChange = previousRevenue > 0 ? ((periodRevenue - previousRevenue) / previousRevenue) * 100 : null;

  const exportCSV = () => {
    if (!data) return;
    const rows = [
      ['KOFFI SHOP - Rapport statistique'],
      ['Période', `${days} derniers jours`],
      ['Chiffre encaissé période', periodRevenue],
      ['Chiffre encaissé période précédente', previousRevenue],
      ['Commandes payées période', data.period_orders || 0],
      [],
      ['Catégorie', 'Unités vendues', 'Chiffre encaissé'],
      ...(data.categories_performance || []).map((item) => [item.name, item.quantity, item.revenue]),
      [],
      ['Client', 'Commandes payées', 'Montant encaissé'],
      ...(data.top_customers || []).map((item) => [item.name || 'Client', item.orders, item.revenue]),
      [],
      ['Produit à surveiller', 'Stock restant', 'Unités vendues'],
      ...(data.slow_moving_products || []).map((item) => [item.name, item.stock, item.sold_count]),
    ];
    const csv = rows.map((row) => row.map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`).join('\\r\\n');')).join('\\n');
    const blob = new Blob(['\\ufeff', csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `koffi-shop-statistiques-${days}j.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return <><style>{`
    @media print {
      @page { size: A4 portrait; margin: 12mm; }
      body { background: #fff !important; color: #111 !important; }
      body * { visibility: hidden !important; }
      section[data-statistics-report], section[data-statistics-report] * { visibility: visible !important; }
      section[data-statistics-report] { position: absolute; inset: 0; width: 100%; padding: 0 !important; color: #111 !important; background: #fff !important; }
      section[data-statistics-report] article, section[data-statistics-report] div { break-inside: avoid; }
      section[data-statistics-report] article { border: 1px solid #ddd !important; background: #fff !important; color: #111 !important; box-shadow: none !important; }
      section[data-statistics-report] h1, section[data-statistics-report] h2, section[data-statistics-report] p, section[data-statistics-report] strong, section[data-statistics-report] span { color: #111 !important; }
      section[data-statistics-report] header button, section[data-statistics-report] header > div > div { display: none !important; }
      section[data-statistics-report] .recharts-responsive-container { max-width: 100% !important; }
    }
  `}</style><section data-statistics-report className="min-w-0 space-y-6 p-4 sm:p-6 lg:p-8">
    <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div><div className="mb-2 flex items-center gap-2 text-primary"><BarChart3 size={18}/><span className="text-xs font-semibold uppercase tracking-[0.2em]">Pilotage boutique</span></div><h1 className="text-2xl font-bold text-white sm:text-3xl">Statistiques</h1><p className="mt-1 text-sm text-gray-400">Les performances réelles de KOFFI SHOP, calculées depuis les commandes et les produits.</p></div>
      <div className="flex flex-wrap items-center gap-2"><div className="flex rounded-xl border border-white/10 bg-dark-light p-1">{PERIODS.map((period) => <button key={period.value} onClick={() => setDays(period.value)} className={`rounded-lg px-3 py-2 text-xs font-semibold transition sm:text-sm ${days === period.value ? 'bg-primary text-dark' : 'text-gray-400 hover:text-white'}`}>{period.label}</button>)}</div><button onClick={exportCSV} disabled={!data || loading} className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-dark-light px-3 py-2.5 text-xs font-semibold text-gray-300 transition hover:text-primary disabled:opacity-40"><Download size={16}/> Exporter CSV</button><button onClick={() => window.print()} disabled={!data || loading} className="rounded-xl border border-white/10 bg-dark-light px-3 py-2.5 text-xs font-semibold text-gray-300 transition hover:text-primary disabled:opacity-40">Imprimer / PDF</button><button onClick={load} disabled={loading} aria-label="Actualiser les statistiques" className="rounded-xl border border-white/10 bg-dark-light p-3 text-gray-300 transition hover:text-primary disabled:opacity-50"><RefreshCw size={17} className={loading ? 'animate-spin' : ''}/></button></div>
    </header>

    {error && <div role="alert" className="flex items-center gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300"><AlertCircle size={18}/>{error}<button onClick={load} className="ml-auto underline">Réessayer</button></div>}
    {loading && !data ? <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">{[1,2,3,4].map((n)=><div key={n} className="h-32 animate-pulse rounded-2xl bg-dark-light"/>)}</div> : data && <>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Metric title="Chiffre d'affaires encaissé" value={money(data.total_revenue)} note="Commandes dont le paiement est confirmé" icon={DollarSign}/>
        <Metric title="Commandes" value={number(data.total_orders)} note={`${number(data.paid_orders)} commandes payées`} icon={ShoppingBag} tone="blue"/>
        <Metric title="Clients inscrits" value={number(data.total_customers)} note="Comptes clients enregistrés" icon={Users} tone="purple"/>
        <Metric title="Produits en catalogue" value={number(data.total_products)} note={`${number(data.low_stock_products)} avec stock faible ou épuisé`} icon={Package} tone="orange"/>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <article className="rounded-2xl border border-white/5 bg-dark-light p-4 sm:p-5 xl:col-span-2">
          <div className="mb-4 flex items-start justify-between gap-3"><div><h2 className="font-semibold text-white">Performance commerciale</h2><p className="mt-1 text-xs text-gray-500">Comparaison des ventes encaissées sur deux périodes de même durée</p></div><Activity className="text-primary" size={19}/></div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-xl bg-dark p-4"><p className="text-xs text-gray-500">Période actuelle</p><p className="mt-2 text-xl font-bold text-white">{money(periodRevenue)}</p><p className="mt-1 text-xs text-gray-500">{number(data.period_orders)} commande(s) payée(s)</p></div>
            <div className="rounded-xl bg-dark p-4"><p className="text-xs text-gray-500">Période précédente</p><p className="mt-2 text-xl font-bold text-white">{money(previousRevenue)}</p><p className="mt-1 text-xs text-gray-500">{number(data.previous_period_orders)} commande(s) payée(s)</p></div>
            <div className="rounded-xl bg-dark p-4"><p className="text-xs text-gray-500">Évolution du chiffre encaissé</p><p className={`mt-2 text-xl font-bold ${revenueChange === null ? 'text-gray-300' : revenueChange >= 0 ? 'text-primary' : 'text-red-400'}`}>{revenueChange === null ? '—' : `${revenueChange >= 0 ? '+' : ''}${revenueChange.toFixed(1)}%`}</p><p className="mt-1 text-xs text-gray-500">Comparaison automatique</p></div>
          </div>
        </article>
        <article className="rounded-2xl border border-white/5 bg-dark-light p-4 sm:p-5"><h2 className="font-semibold text-white">Clients fidèles</h2><p className="mt-1 text-xs text-gray-500">Historique global · commandes payées</p><div className="mt-4 grid grid-cols-2 gap-3"><div className="rounded-xl bg-dark p-3"><p className="text-xs text-gray-500">Récurrents</p><p className="mt-1 text-2xl font-bold text-primary">{number(data.repeat_customers)}</p></div><div className="rounded-xl bg-dark p-3"><p className="text-xs text-gray-500">Un seul achat</p><p className="mt-1 text-2xl font-bold text-white">{number(data.one_time_customers)}</p></div></div></article>
      </div>

      <div className="grid min-w-0 grid-cols-1 gap-6 xl:grid-cols-2">
        <article className="rounded-2xl border border-white/5 bg-dark-light p-4 sm:p-6">
          <div className="mb-4"><h2 className="font-semibold text-white">Performance par catégorie / marque</h2><p className="mt-1 text-xs text-gray-500">Les catégories créées dans le dashboard apparaissent automatiquement ici. Leur retrait les enlève de cette analyse.</p></div>
          {(data.categories_performance || []).length ? <div className="space-y-3">{data.categories_performance.map((item) => <div key={item.category_id} className="rounded-xl bg-dark p-3"><div className="flex items-center justify-between gap-3"><p className="min-w-0 truncate font-semibold text-white">{item.name}</p><strong className="shrink-0 text-primary">{money(item.revenue)}</strong></div><p className="mt-1 text-xs text-gray-500">{number(item.quantity)} unité(s) vendue(s)</p></div>)}</div> : <p className="py-8 text-center text-sm text-gray-500">Aucune vente payée rattachée aux catégories existantes.</p>}
        </article>
        <article className="rounded-2xl border border-white/5 bg-dark-light p-4 sm:p-6">
          <div className="mb-4"><h2 className="font-semibold text-white">Meilleurs clients</h2><p className="mt-1 text-xs text-gray-500">Historique global · classement selon le montant encaissé</p></div>
          {(data.top_customers || []).length ? <div className="space-y-3">{data.top_customers.map((item, index) => <div key={`${item.name}-${index}`} className="flex items-center justify-between gap-3 rounded-xl bg-dark p-3"><div className="min-w-0"><p className="truncate font-semibold text-white">{item.name || 'Client'}</p><p className="mt-1 text-xs text-gray-500">{number(item.orders)} commande(s) payée(s)</p></div><strong className="shrink-0 text-primary">{money(item.revenue)}</strong></div>)}</div> : <p className="py-8 text-center text-sm text-gray-500">Aucun achat payé enregistré.</p>}
        </article>
      </div>

      <article className="rounded-2xl border border-white/5 bg-dark-light p-4 sm:p-6">
        <div className="mb-4"><h2 className="font-semibold text-white">Produits à surveiller</h2><p className="mt-1 text-xs text-gray-500">Produits avec une vente enregistrée ou moins, à examiner pour éviter le stock dormant.</p></div>
        {(data.slow_moving_products || []).length ? <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">{data.slow_moving_products.map((item) => <div key={item.id} className="rounded-xl bg-dark p-3"><p className="truncate font-semibold text-white">{item.name}</p><p className="mt-2 text-xs text-gray-500">Stock : {number(item.stock)}</p><p className="text-xs text-gray-500">Vendus : {number(item.sold_count)}</p></div>)}</div> : <p className="text-sm text-gray-500">Aucun produit à surveiller.</p>}
      </article>

      <div className="grid min-w-0 grid-cols-1 gap-6 xl:grid-cols-3">
        <article className="min-w-0 rounded-2xl border border-white/5 bg-dark-light p-4 sm:p-6 xl:col-span-2">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-semibold text-white">Évolution des ventes</h2><p className="mt-1 text-xs text-gray-500">Montants encaissés · {days} derniers jours</p></div><span className="rounded-lg bg-primary/10 px-3 py-2 text-xs text-primary"><CalendarDays size={14} className="mr-1 inline"/> {days} jours</span></div>
          <div className="h-64 w-full sm:h-72">{chartData.length ? <ResponsiveContainer width="100%" height="100%"><AreaChart data={chartData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}><defs><linearGradient id="salesFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#00FF66" stopOpacity={0.28}/><stop offset="95%" stopColor="#00FF66" stopOpacity={0}/></linearGradient></defs><CartesianGrid stroke="#ffffff12" vertical={false}/><XAxis dataKey="label" tick={{ fill: '#9ca3af', fontSize: 11 }} axisLine={false} tickLine={false} minTickGap={22}/><YAxis tick={{ fill: '#9ca3af', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(v)=>`$${v}`}/><Tooltip contentStyle={{ background: '#101510', border: '1px solid #26352a', borderRadius: 12, color: '#fff' }} formatter={(value)=>[money(value), 'Encaissé']}/><Area type="monotone" dataKey="revenue" stroke="#00FF66" strokeWidth={2.5} fill="url(#salesFill)" activeDot={{ r: 5, fill: '#00FF66' }}/></AreaChart></ResponsiveContainer> : <div className="flex h-full items-center justify-center text-sm text-gray-500">Aucune vente encaissée sur cette période.</div>}</div>
        </article>
        <article className="rounded-2xl border border-white/5 bg-dark-light p-4 sm:p-6"><div className="mb-5 flex items-center gap-2"><Activity className="text-primary" size={18}/><div><h2 className="font-semibold text-white">État des commandes</h2><p className="text-xs text-gray-500">Toutes périodes confondues</p></div></div><div className="mb-5 h-2 overflow-hidden rounded-full bg-white/5">{statusItems.map(([label,count,color])=><span key={label} className={`inline-block h-full ${color}`} style={{width: statusTotal ? `${count/statusTotal*100}%` : '0%'}}/>)}</div><div className="space-y-3">{statusItems.map(([label,count,color])=><div key={label} className="flex items-center justify-between gap-3 text-sm"><span className="flex items-center gap-2 text-gray-400"><i className={`h-2.5 w-2.5 rounded-full ${color}`}/>{label}</span><strong className="text-white">{number(count)}</strong></div>)}</div></article>
      </div>

      <div className="grid min-w-0 grid-cols-1 gap-6 xl:grid-cols-2">
        <article className="min-w-0 rounded-2xl border border-white/5 bg-dark-light p-4 sm:p-6"><div className="mb-5"><h2 className="font-semibold text-white">Produits les plus vendus</h2><p className="text-xs text-gray-500">Basé sur les commandes payées</p></div>{data.top_products?.length ? <div className="h-64"><ResponsiveContainer width="100%" height="100%"><BarChart data={data.top_products} layout="vertical" margin={{left: 8, right: 12}}><CartesianGrid stroke="#ffffff12" horizontal={false}/><XAxis type="number" tick={{fill:'#9ca3af',fontSize:11}} axisLine={false} tickLine={false}/><YAxis type="category" dataKey="name" width={105} tick={{fill:'#d1d5db',fontSize:11}} axisLine={false} tickLine={false}/><Tooltip contentStyle={{background:'#101510',border:'1px solid #26352a',borderRadius:12,color:'#fff'}}/><Bar dataKey="quantity" name="Unités vendues" fill="#00FF66" radius={[0,6,6,0]}/></BarChart></ResponsiveContainer></div> : <p className="py-12 text-center text-sm text-gray-500">Pas encore de vente payée.</p>}</article>
        <article className="rounded-2xl border border-white/5 bg-dark-light p-4 sm:p-6"><div className="mb-5"><h2 className="font-semibold text-white">Indicateurs complémentaires</h2><p className="text-xs text-gray-500">État actuel de la boutique</p></div><div className="grid grid-cols-1 gap-3 sm:grid-cols-2"><div className="rounded-xl bg-dark p-4"><div className="mb-2 flex items-center gap-2 text-amber-300"><Clock3 size={17}/><span className="text-xs">En attente</span></div><p className="text-2xl font-bold text-white">{number(data.pending_orders)}</p></div><div className="rounded-xl bg-dark p-4"><div className="mb-2 flex items-center gap-2 text-primary"><CheckCircle2 size={17}/><span className="text-xs">Taux de paiement</span></div><p className="text-2xl font-bold text-white">{data.total_orders ? Math.round(data.paid_orders/data.total_orders*100) : 0}%</p></div><div className="rounded-xl bg-dark p-4"><div className="mb-2 flex items-center gap-2 text-blue-300"><ArrowUpRight size={17}/><span className="text-xs">Panier moyen encaissé</span></div><p className="text-xl font-bold text-white">{money(data.average_paid_order)}</p></div><div className="rounded-xl bg-dark p-4"><div className="mb-2 flex items-center gap-2 text-orange-300"><ArrowDownRight size={17}/><span className="text-xs">Stock faible</span></div><p className="text-2xl font-bold text-white">{number(data.low_stock_products)}</p></div></div><p className="mt-4 text-xs leading-relaxed text-gray-500">Les réservations non payées ne sont pas comptées dans le chiffre d'affaires encaissé.</p></article>
      </div>
    </>}
    <p className="text-center text-xs text-gray-600">Données mises à jour à chaque actualisation · KOFFI SHOP</p>
  </section></>;
};

export default AdminStatistics;
