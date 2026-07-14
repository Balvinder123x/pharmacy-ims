import { useCallback, useEffect, useState } from 'react';
import {
  fetchSalesReport,
  fetchInventoryReport,
  exportSalesCsv,
  exportInventoryCsv,
} from '../services/report.api.js';
import { Card, CardBody, CardHeader } from '../components/ui/Card.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Field, Input } from '../components/ui/Input.jsx';
import { Badge } from '../components/ui/Badge.jsx';
import { Table, Thead, Tbody, Tr, Th, Td } from '../components/ui/Table.jsx';
import { EmptyState } from '../components/ui/EmptyState.jsx';
import { PageLoader } from '../components/ui/Spinner.jsx';
import { useToast } from '../hooks/useToast.js';
import { formatCurrency, formatDate, errorMessage } from '../utils/format.js';

const TABS = [
  { id: 'sales', label: 'Sales' },
  { id: 'inventory', label: 'Inventory' },
];

const today = () => new Date().toISOString().slice(0, 10);
const monthAgo = () => new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 10);

export default function Reports() {
  const [tab, setTab] = useState('sales');

  return (
    <div className="space-y-4">
      <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`rounded-md px-4 py-1.5 text-sm font-medium transition-colors ${
              tab === item.id ? 'bg-brand-600 text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'sales' ? <SalesReport /> : <InventoryReport />}
    </div>
  );
}

function SalesReport() {
  const toast = useToast();

  const [range, setRange] = useState({ startDate: monthAgo(), endDate: today() });
  const [report, setReport] = useState(null);
  const [isLoading, setLoading] = useState(true);
  const [isExporting, setExporting] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    fetchSalesReport(range)
      .then(setReport)
      .catch((error) => toast.error(errorMessage(error)))
      .finally(() => setLoading(false));
  }, [range, toast]);

  useEffect(load, [load]);

  const handleExport = async () => {
    setExporting(true);
    try {
      await exportSalesCsv(range);
      toast.success('Sales report downloaded');
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setExporting(false);
    }
  };

  return (
    <Card>
      <CardHeader
        title="Sales report"
        subtitle="Every line item sold in the selected window"
        action={
          <Button variant="secondary" size="sm" isLoading={isExporting} onClick={handleExport}>
            Export CSV
          </Button>
        }
      />

      <CardBody className="border-b border-slate-100">
        <div className="flex flex-wrap items-end gap-4">
          <Field label="From">
            <Input
              type="date"
              value={range.startDate}
              max={range.endDate}
              onChange={(event) => setRange({ ...range, startDate: event.target.value })}
            />
          </Field>
          <Field label="To">
            <Input
              type="date"
              value={range.endDate}
              min={range.startDate}
              max={today()}
              onChange={(event) => setRange({ ...range, endDate: event.target.value })}
            />
          </Field>

          {report && (
            <dl className="ml-auto flex gap-6 text-sm">
              <div>
                <dt className="text-xs text-slate-500">Orders</dt>
                <dd className="mt-0.5 text-lg font-semibold tabular-nums text-slate-900">
                  {report.orderCount}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Units</dt>
                <dd className="mt-0.5 text-lg font-semibold tabular-nums text-slate-900">
                  {report.totals.units}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Revenue</dt>
                <dd className="mt-0.5 text-lg font-semibold tabular-nums text-brand-600">
                  {formatCurrency(report.totals.revenue)}
                </dd>
              </div>
            </dl>
          )}
        </div>
      </CardBody>

      {isLoading ? (
        <PageLoader />
      ) : report.rows.length === 0 ? (
        <EmptyState title="No sales in this window" message="Widen the date range to see more." />
      ) : (
        <Table>
          <Thead>
            <Th>Order</Th>
            <Th>Date</Th>
            <Th>Customer</Th>
            <Th>Medicine</Th>
            <Th className="text-right">Qty</Th>
            <Th className="text-right">Unit price</Th>
            <Th className="text-right">Subtotal</Th>
          </Thead>
          <Tbody>
            {report.rows.map((row, index) => (
              <Tr key={`${row.order_id}-${index}`}>
                <Td className="font-mono text-slate-900">#{row.order_id}</Td>
                <Td className="whitespace-nowrap text-slate-600">{formatDate(row.order_date)}</Td>
                <Td className="text-slate-700">{row.customer}</Td>
                <Td>
                  <p className="font-medium text-slate-900">{row.medicine}</p>
                  <p className="font-mono text-xs text-slate-500">{row.batch_number}</p>
                </Td>
                <Td className="text-right tabular-nums">{row.quantity}</Td>
                <Td className="text-right tabular-nums">{formatCurrency(row.unit_price)}</Td>
                <Td className="text-right tabular-nums font-medium">{formatCurrency(row.subtotal)}</Td>
              </Tr>
            ))}
          </Tbody>
        </Table>
      )}
    </Card>
  );
}

const STATUS_TONE = {
  OK: 'green',
  'LOW STOCK': 'amber',
  'OUT OF STOCK': 'red',
  EXPIRED: 'red',
};

function InventoryReport() {
  const toast = useToast();

  const [report, setReport] = useState(null);
  const [isLoading, setLoading] = useState(true);
  const [isExporting, setExporting] = useState(false);

  useEffect(() => {
    fetchInventoryReport()
      .then(setReport)
      .catch((error) => toast.error(errorMessage(error)))
      .finally(() => setLoading(false));
  }, [toast]);

  const handleExport = async () => {
    setExporting(true);
    try {
      await exportInventoryCsv();
      toast.success('Inventory report downloaded');
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setExporting(false);
    }
  };

  if (isLoading) return <PageLoader />;

  return (
    <Card>
      <CardHeader
        title="Inventory report"
        subtitle={`${report.totals.units} units on hand, worth ${formatCurrency(report.totals.value)}`}
        action={
          <Button variant="secondary" size="sm" isLoading={isExporting} onClick={handleExport}>
            Export CSV
          </Button>
        }
      />

      <Table>
        <Thead>
          <Th>Medicine</Th>
          <Th>Category</Th>
          <Th>Supplier</Th>
          <Th className="text-right">Price</Th>
          <Th className="text-right">Stock</Th>
          <Th className="text-right">Value</Th>
          <Th>Expiry</Th>
          <Th>Status</Th>
        </Thead>
        <Tbody>
          {report.rows.map((row) => (
            <Tr key={row.id}>
              <Td>
                <p className="font-medium text-slate-900">{row.medicine}</p>
                <p className="font-mono text-xs text-slate-500">{row.batch_number}</p>
              </Td>
              <Td className="text-slate-600">{row.category}</Td>
              <Td className="text-slate-600">{row.supplier}</Td>
              <Td className="text-right tabular-nums">{formatCurrency(row.price)}</Td>
              <Td className="text-right tabular-nums font-medium">{row.stock}</Td>
              <Td className="text-right tabular-nums">{formatCurrency(row.stock_value)}</Td>
              <Td className="whitespace-nowrap text-slate-600">{formatDate(row.expiry_date)}</Td>
              <Td>
                <Badge tone={STATUS_TONE[row.status]}>{row.status.toLowerCase()}</Badge>
              </Td>
            </Tr>
          ))}
        </Tbody>
      </Table>
    </Card>
  );
}
