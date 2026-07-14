import { useCallback, useEffect, useState } from 'react';
import { fetchAlerts, fetchHistory, restock, adjustStock, discardExpired } from '../services/inventory.api.js';
import { Card, CardBody, CardHeader } from '../components/ui/Card.jsx';
import { StatCard } from '../components/ui/StatCard.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Modal } from '../components/ui/Modal.jsx';
import { Field, Input, Select } from '../components/ui/Input.jsx';
import { Badge } from '../components/ui/Badge.jsx';
import { Table, Thead, Tbody, Tr, Th, Td } from '../components/ui/Table.jsx';
import { Pagination } from '../components/ui/Pagination.jsx';
import { EmptyState } from '../components/ui/EmptyState.jsx';
import { PageLoader } from '../components/ui/Spinner.jsx';
import { useToast } from '../hooks/useToast.js';
import { CHANGE_TYPES } from '../utils/constants.js';
import { formatDate, formatDateTime, daysUntil, errorMessage } from '../utils/format.js';

const Icon = ({ d }) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
);

const CHANGE_TONE = {
  INITIAL: 'slate',
  RESTOCK: 'green',
  SALE: 'brand',
  ADJUSTMENT: 'amber',
  EXPIRY_REMOVAL: 'red',
};

export default function Inventory() {
  const toast = useToast();

  const [alerts, setAlerts] = useState(null);
  const [isLoadingAlerts, setLoadingAlerts] = useState(true);

  const [historyQuery, setHistoryQuery] = useState({ page: 1, limit: 10, changeType: '' });
  const [history, setHistory] = useState([]);
  const [historyMeta, setHistoryMeta] = useState(null);
  const [isLoadingHistory, setLoadingHistory] = useState(true);

  const [action, setAction] = useState(null); // { medicine, mode }

  const loadAlerts = useCallback(() => {
    setLoadingAlerts(true);
    fetchAlerts()
      .then(setAlerts)
      .catch((error) => toast.error(errorMessage(error)))
      .finally(() => setLoadingAlerts(false));
  }, [toast]);

  const loadHistory = useCallback(() => {
    setLoadingHistory(true);
    fetchHistory(historyQuery)
      .then((response) => {
        setHistory(response.data);
        setHistoryMeta(response.meta);
      })
      .catch((error) => toast.error(errorMessage(error)))
      .finally(() => setLoadingHistory(false));
  }, [historyQuery, toast]);

  useEffect(loadAlerts, [loadAlerts]);
  useEffect(loadHistory, [loadHistory]);

  const refresh = () => {
    loadAlerts();
    loadHistory();
  };

  if (isLoadingAlerts && !alerts) return <PageLoader label="Loading inventory…" />;

  const { counts, lowStock, expired } = alerts;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Low stock" value={counts.lowStock} hint="At or below reorder level" tone="amber"
          icon={<Icon d="M12 9v4m0 4h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" />} />
        <StatCard label="Out of stock" value={counts.outOfStock} hint="Cannot be sold" tone="red"
          icon={<Icon d="M18 6 6 18M6 6l12 12" />} />
        <StatCard label="Expired" value={counts.expired} hint="Write these off" tone="red"
          icon={<Icon d="M12 8v4l3 2M12 21a9 9 0 1 1 0-18 9 9 0 0 1 0 18Z" />} />
        <StatCard label="Expiring in 90 days" value={counts.expiringSoon} hint="Plan to move these" tone="slate"
          icon={<Icon d="M8 2v4m8-4v4M3 10h18M5 6h14a2 2 0 0 1 2 2v12H3V8a2 2 0 0 1 2-2Z" />} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title="Low stock" subtitle="Reorder these before they run out" />
          {lowStock.length === 0 ? (
            <EmptyState title="Everything is stocked" message="No medicine is at its reorder level." />
          ) : (
            <Table>
              <Thead>
                <Th>Medicine</Th>
                <Th className="text-right">Stock</Th>
                <Th className="text-right">Reorder at</Th>
                <Th className="text-right">Action</Th>
              </Thead>
              <Tbody>
                {lowStock.map((medicine) => (
                  <Tr key={medicine.id}>
                    <Td>
                      <p className="font-medium text-slate-900">{medicine.name}</p>
                      <p className="font-mono text-xs text-slate-500">{medicine.batch_number}</p>
                    </Td>
                    <Td className="text-right tabular-nums font-semibold text-amber-600">{medicine.stock}</Td>
                    <Td className="text-right tabular-nums text-slate-500">{medicine.low_stock_threshold}</Td>
                    <Td className="text-right">
                      <Button size="sm" variant="subtle" onClick={() => setAction({ medicine, mode: 'restock' })}>
                        Restock
                      </Button>
                    </Td>
                  </Tr>
                ))}
              </Tbody>
            </Table>
          )}
        </Card>

        <Card>
          <CardHeader title="Expired" subtitle="These are blocked from sale until written off" />
          {expired.length === 0 ? (
            <EmptyState title="Nothing has expired" message="Every batch is still in date." />
          ) : (
            <Table>
              <Thead>
                <Th>Medicine</Th>
                <Th>Expired</Th>
                <Th className="text-right">Units</Th>
                <Th className="text-right">Action</Th>
              </Thead>
              <Tbody>
                {expired.map((medicine) => (
                  <Tr key={medicine.id}>
                    <Td>
                      <p className="font-medium text-slate-900">{medicine.name}</p>
                      <p className="font-mono text-xs text-slate-500">{medicine.batch_number}</p>
                    </Td>
                    <Td>
                      <p className="text-slate-600">{formatDate(medicine.expiry_date)}</p>
                      <p className="text-xs text-red-600">{Math.abs(daysUntil(medicine.expiry_date))} days ago</p>
                    </Td>
                    <Td className="text-right tabular-nums font-semibold">{medicine.stock}</Td>
                    <Td className="text-right">
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-red-600 hover:bg-red-50"
                        disabled={medicine.stock === 0}
                        onClick={() => setAction({ medicine, mode: 'discard' })}
                      >
                        Write off
                      </Button>
                    </Td>
                  </Tr>
                ))}
              </Tbody>
            </Table>
          )}
        </Card>
      </div>

      <Card>
        <CardHeader
          title="Stock history"
          subtitle="Every movement, including automatic ones from orders"
          action={
            <Select
              value={historyQuery.changeType}
              onChange={(event) => setHistoryQuery({ ...historyQuery, page: 1, changeType: event.target.value })}
              className="w-44"
            >
              <option value="">All movements</option>
              {CHANGE_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type.replace('_', ' ').toLowerCase()}
                </option>
              ))}
            </Select>
          }
        />

        {isLoadingHistory ? (
          <PageLoader />
        ) : history.length === 0 ? (
          <EmptyState title="No movements yet" message="Restocks, sales and adjustments will appear here." />
        ) : (
          <>
            <Table>
              <Thead>
                <Th>When</Th>
                <Th>Medicine</Th>
                <Th>Movement</Th>
                <Th className="text-right">Change</Th>
                <Th className="text-right">Stock after</Th>
                <Th>By</Th>
                <Th>Note</Th>
              </Thead>
              <Tbody>
                {history.map((log) => (
                  <Tr key={log.id}>
                    <Td className="whitespace-nowrap text-slate-500">{formatDateTime(log.created_at)}</Td>
                    <Td>
                      <p className="font-medium text-slate-900">{log.medicine_name}</p>
                      <p className="font-mono text-xs text-slate-500">{log.batch_number}</p>
                    </Td>
                    <Td>
                      <Badge tone={CHANGE_TONE[log.change_type]}>
                        {log.change_type.replace('_', ' ').toLowerCase()}
                      </Badge>
                    </Td>
                    <Td
                      className={`text-right tabular-nums font-semibold ${
                        log.quantity_delta > 0 ? 'text-emerald-600' : 'text-red-600'
                      }`}
                    >
                      {log.quantity_delta > 0 ? '+' : ''}
                      {log.quantity_delta}
                    </Td>
                    <Td className="text-right tabular-nums">{log.stock_after}</Td>
                    <Td className="text-slate-600">{log.performed_by_name || 'System'}</Td>
                    <Td className="max-w-48 truncate text-slate-500">{log.note || '—'}</Td>
                  </Tr>
                ))}
              </Tbody>
            </Table>
            <Pagination
              meta={historyMeta}
              onPageChange={(page) => setHistoryQuery((current) => ({ ...current, page }))}
            />
          </>
        )}
      </Card>

      {action && (
        <StockActionModal
          medicine={action.medicine}
          mode={action.mode}
          onClose={() => setAction(null)}
          onDone={() => {
            setAction(null);
            refresh();
          }}
        />
      )}
    </div>
  );
}

const MODES = {
  restock: {
    title: 'Restock',
    label: 'Units received',
    confirm: 'Add to stock',
    call: restock,
    hint: 'Adds units and records a RESTOCK entry.',
  },
  adjust: {
    title: 'Adjust stock',
    label: 'Change (+/-)',
    confirm: 'Apply adjustment',
    call: adjustStock,
    hint: 'Use a negative number to correct an overcount.',
  },
  discard: {
    title: 'Write off expired stock',
    label: 'Units to discard',
    confirm: 'Write off',
    call: discardExpired,
    hint: 'Removes units and records an EXPIRY_REMOVAL entry.',
  },
};

function StockActionModal({ medicine, mode, onClose, onDone }) {
  const toast = useToast();
  const config = MODES[mode];

  const [quantity, setQuantity] = useState(mode === 'discard' ? String(medicine.stock) : '');
  const [note, setNote] = useState('');
  const [isSubmitting, setSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    try {
      const result = await config.call(medicine.id, { quantity: Number(quantity), note });
      toast.success(`${medicine.name} is now at ${result.stock} units`);
      onDone();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal open title={config.title} subtitle={`${medicine.name} · currently ${medicine.stock} units`} onClose={onClose} size="sm">
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label={config.label} hint={config.hint} required>
          <Input
            type="number"
            value={quantity}
            onChange={(event) => setQuantity(event.target.value)}
            placeholder="0"
            required
            autoFocus
          />
        </Field>

        <Field label="Note">
          <Input value={note} onChange={(event) => setNote(event.target.value)} placeholder="Invoice #, reason…" />
        </Field>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant={mode === 'discard' ? 'danger' : 'primary'} isLoading={isSubmitting}>
            {config.confirm}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
