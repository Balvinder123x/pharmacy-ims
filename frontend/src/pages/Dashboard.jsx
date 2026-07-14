import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { fetchDashboard } from '../services/dashboard.api.js';
import { Card, CardBody, CardHeader } from '../components/ui/Card.jsx';
import { StatCard } from '../components/ui/StatCard.jsx';
import { PageLoader } from '../components/ui/Spinner.jsx';
import { EmptyState } from '../components/ui/EmptyState.jsx';
import { useToast } from '../hooks/useToast.js';
import { CHART_COLORS } from '../utils/constants.js';
import { formatCompactCurrency, formatCurrency, formatMonth, errorMessage } from '../utils/format.js';

const Icon = ({ d }) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
);

const tooltipStyle = {
  borderRadius: 8,
  border: '1px solid #E2E8F0',
  fontSize: 12,
  boxShadow: '0 4px 12px rgb(15 23 42 / 0.08)',
};

export default function Dashboard() {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [isLoading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboard()
      .then(setData)
      .catch((error) => toast.error(errorMessage(error)))
      .finally(() => setLoading(false));
  }, [toast]);

  if (isLoading) return <PageLoader label="Loading dashboard…" />;
  if (!data) return <EmptyState title="Dashboard unavailable" message="Could not reach the API." />;

  const { summary, monthlySales, categoryDistribution, topSelling } = data;
  const salesData = monthlySales.map((row) => ({ ...row, label: formatMonth(row.month) }));

  return (
    <div className="space-y-6">
      {/* Alerts first — they are the only thing on this page that needs action today. */}
      {(summary.lowStock > 0 || summary.expired > 0) && (
        <Link
          to="/inventory"
          className="animate-fade-up flex items-center gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 transition-colors hover:bg-amber-100/70"
        >
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-amber-100 text-amber-700">
            <Icon d="M12 9v4m0 4h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" />
          </span>
          <p className="flex-1 text-sm text-amber-900">
            <span className="font-semibold">{summary.lowStock}</span> medicines are low on stock and{' '}
            <span className="font-semibold">{summary.expired}</span> have expired.
          </p>
          <span className="text-sm font-medium text-amber-800">Review inventory →</span>
        </Link>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Revenue"
          value={formatCurrency(summary.revenue)}
          hint="Completed orders"
          tone="brand"
          icon={<Icon d="M12 2v20M17 6H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />}
        />
        <StatCard
          label="Orders"
          value={summary.totalOrders}
          hint={`${summary.totalCustomers} customers`}
          tone="emerald"
          icon={<Icon d="M6 6h15l-1.5 9h-12L6 6Zm0 0-.8-3H2" />}
        />
        <StatCard
          label="Medicines"
          value={summary.totalMedicines}
          hint={`Stock worth ${formatCompactCurrency(summary.stockValue)}`}
          tone="slate"
          icon={<Icon d="M4 12a5 5 0 0 1 5-5h6a5 5 0 0 1 0 10H9a5 5 0 0 1-5-5Z" />}
        />
        <StatCard
          label="Needs attention"
          value={summary.lowStock + summary.expired}
          hint={`${summary.lowStock} low · ${summary.expired} expired`}
          tone={summary.lowStock + summary.expired > 0 ? 'red' : 'emerald'}
          icon={<Icon d="M12 9v4m0 4h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" />}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title="Monthly sales" subtitle="Revenue from the last 12 months" />
          <CardBody className="pl-0">
            <ResponsiveContainer width="100%" height={260}>
              <LineChart data={salesData} margin={{ top: 8, right: 16, bottom: 0, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                <YAxis
                  tick={{ fontSize: 11, fill: '#94A3B8' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={formatCompactCurrency}
                  width={56}
                />
                <Tooltip contentStyle={tooltipStyle} formatter={(value) => formatCurrency(value)} />
                <Line
                  type="monotone"
                  dataKey="revenue"
                  name="Revenue"
                  stroke="#2563EB"
                  strokeWidth={2.5}
                  dot={{ r: 3, fill: '#2563EB' }}
                  activeDot={{ r: 5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Catalogue by category" subtitle="Share of medicines" />
          <CardBody>
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie
                  data={categoryDistribution}
                  dataKey="medicines"
                  nameKey="category"
                  innerRadius={52}
                  outerRadius={82}
                  paddingAngle={2}
                  stroke="none"
                >
                  {categoryDistribution.map((entry, index) => (
                    <Cell key={entry.category} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} />
                <Legend
                  verticalAlign="bottom"
                  iconType="circle"
                  iconSize={7}
                  wrapperStyle={{ fontSize: 11, color: '#64748B' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </CardBody>
        </Card>
      </div>

      <Card>
        <CardHeader title="Top selling medicines" subtitle="By units sold, excluding cancelled orders" />
        <CardBody className="pl-0">
          {topSelling.length === 0 ? (
            <EmptyState title="No sales yet" message="Charts fill in once orders start coming through." />
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={topSelling} margin={{ top: 8, right: 16, bottom: 0, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} width={36} />
                <Tooltip contentStyle={tooltipStyle} cursor={{ fill: '#F8FAFC' }} />
                <Bar dataKey="unitsSold" name="Units sold" fill="#2563EB" radius={[6, 6, 0, 0]} maxBarSize={44} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
