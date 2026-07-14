import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { fetchInvoice, fetchOrder, updateOrderStatus } from '../services/order.api.js';
import { Card, CardBody, CardHeader } from '../components/ui/Card.jsx';
import { Button } from '../components/ui/Button.jsx';
import { OrderStatusBadge } from '../components/ui/Badge.jsx';
import { Table, Thead, Tbody, Tr, Th, Td } from '../components/ui/Table.jsx';
import { PageLoader } from '../components/ui/Spinner.jsx';
import { EmptyState } from '../components/ui/EmptyState.jsx';
import { ConfirmDialog } from '../components/ui/ConfirmDialog.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { useToast } from '../hooks/useToast.js';
import { formatCurrency, formatDateTime, errorMessage } from '../utils/format.js';

export default function OrderDetail() {
  const { id } = useParams();
  const { isStaff } = useAuth();
  const toast = useToast();

  const [order, setOrder] = useState(null);
  const [invoice, setInvoice] = useState(null);
  const [isLoading, setLoading] = useState(true);
  const [isUpdating, setUpdating] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    Promise.all([fetchOrder(id), fetchInvoice(id)])
      .then(([orderData, invoiceData]) => {
        setOrder(orderData);
        setInvoice(invoiceData);
      })
      .catch((error) => toast.error(errorMessage(error)))
      .finally(() => setLoading(false));
  }, [id, toast]);

  useEffect(load, [load]);

  const changeStatus = async (status) => {
    setUpdating(true);
    try {
      await updateOrderStatus(id, status);
      toast.success(
        status === 'CANCELLED'
          ? `Order #${id} cancelled and stock returned`
          : `Order #${id} marked ${status.toLowerCase()}`
      );
      setConfirmCancel(false);
      load();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setUpdating(false);
    }
  };

  if (isLoading) return <PageLoader label="Loading order…" />;
  if (!order) return <EmptyState title="Order not found" message="It may have been removed." />;

  const isPending = order.status === 'PENDING';

  return (
    <div className="space-y-4">
      <div className="no-print flex flex-wrap items-center gap-3">
        <Link to="/orders" className="text-sm font-medium text-slate-500 transition-colors hover:text-slate-900">
          ← Back to orders
        </Link>

        <div className="ml-auto flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => window.print()}>
            Print invoice
          </Button>

          {isStaff && isPending && (
            <>
              <Button variant="danger" onClick={() => setConfirmCancel(true)}>
                Cancel order
              </Button>
              <Button isLoading={isUpdating} onClick={() => changeStatus('COMPLETED')}>
                Mark completed
              </Button>
            </>
          )}
        </div>
      </div>

      <Card className="print-sheet">
        <CardBody className="space-y-8 p-8">
          {/* Invoice header */}
          <div className="flex flex-wrap items-start justify-between gap-6 border-b border-slate-100 pb-6">
            <div>
              <div className="flex items-center gap-2.5">
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand-600 text-sm font-bold text-white">
                  ℞
                </span>
                <span className="text-base font-semibold text-slate-900">MediStock</span>
              </div>
              <p className="mt-3 text-sm text-slate-500">
                Invoice <span className="font-mono font-medium text-slate-900">{invoice.invoiceNumber}</span>
              </p>
              <p className="text-sm text-slate-500">Issued {formatDateTime(invoice.issuedOn)}</p>
            </div>

            <div className="text-right">
              <OrderStatusBadge status={order.status} />
              <p className="mt-3 text-xs uppercase tracking-wide text-slate-400">Amount due</p>
              <p className="text-2xl font-semibold tabular-nums text-slate-900">
                {formatCurrency(invoice.total)}
              </p>
            </div>
          </div>

          {/* Billed to */}
          <div className="grid gap-6 sm:grid-cols-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Billed to</p>
              <p className="mt-2 font-medium text-slate-900">{invoice.customer.name}</p>
              <p className="text-sm text-slate-500">{invoice.customer.email}</p>
              {invoice.customer.phone && <p className="text-sm text-slate-500">{invoice.customer.phone}</p>}
              {invoice.customer.address && (
                <p className="mt-1 max-w-xs text-sm text-slate-500">{invoice.customer.address}</p>
              )}
            </div>

            <div className="sm:text-right">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Order</p>
              <p className="mt-2 font-mono font-medium text-slate-900">#{order.id}</p>
              <p className="text-sm text-slate-500">{order.items.length} line items</p>
            </div>
          </div>

          {/* Lines */}
          <div className="overflow-hidden rounded-lg border border-slate-200">
            <Table>
              <Thead>
                <Th>Medicine</Th>
                <Th>Batch</Th>
                <Th className="text-right">Qty</Th>
                <Th className="text-right">Unit price</Th>
                <Th className="text-right">Subtotal</Th>
              </Thead>
              <Tbody>
                {order.items.map((item) => (
                  <Tr key={item.id}>
                    <Td>
                      <p className="font-medium text-slate-900">{item.medicine_name}</p>
                      <p className="text-xs text-slate-500">{item.manufacturer || '—'}</p>
                    </Td>
                    <Td className="font-mono text-xs text-slate-500">{item.batch_number}</Td>
                    <Td className="text-right tabular-nums">{item.quantity}</Td>
                    <Td className="text-right tabular-nums">{formatCurrency(item.unit_price)}</Td>
                    <Td className="text-right tabular-nums font-medium">{formatCurrency(item.subtotal)}</Td>
                  </Tr>
                ))}
              </Tbody>
            </Table>
          </div>

          {/* Total */}
          <div className="flex justify-end">
            <dl className="w-full max-w-xs space-y-2 text-sm">
              <div className="flex justify-between text-slate-500">
                <dt>Subtotal</dt>
                <dd className="tabular-nums">{formatCurrency(invoice.subtotal)}</dd>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-semibold text-slate-900">
                <dt>Total</dt>
                <dd className="tabular-nums">{formatCurrency(invoice.total)}</dd>
              </div>
            </dl>
          </div>

          <p className="border-t border-slate-100 pt-6 text-xs leading-relaxed text-slate-400">
            Prices are recorded at the moment of sale, so later catalogue changes never rewrite this invoice.
          </p>
        </CardBody>
      </Card>

      <ConfirmDialog
        open={confirmCancel}
        title={`Cancel order #${order.id}?`}
        message="Every unit on this order is returned to stock and the movement is written to the inventory log. A cancelled order cannot be reopened."
        confirmLabel="Cancel order"
        isLoading={isUpdating}
        onConfirm={() => changeStatus('CANCELLED')}
        onClose={() => setConfirmCancel(false)}
      />
    </div>
  );
}
