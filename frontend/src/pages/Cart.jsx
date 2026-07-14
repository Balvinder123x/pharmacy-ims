import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { placeOrder } from '../services/order.api.js';
import { Card, CardBody, CardHeader } from '../components/ui/Card.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Input } from '../components/ui/Input.jsx';
import { EmptyState } from '../components/ui/EmptyState.jsx';
import { useCart } from '../hooks/useCart.js';
import { useToast } from '../hooks/useToast.js';
import { formatCurrency, errorMessage } from '../utils/format.js';

export default function Cart() {
  const { lines, total, itemCount, setQuantity, removeItem, clear } = useCart();
  const toast = useToast();
  const navigate = useNavigate();

  const [isPlacing, setPlacing] = useState(false);

  const handleCheckout = async () => {
    setPlacing(true);
    try {
      const order = await placeOrder(
        lines.map((line) => ({ medicineId: line.id, quantity: line.quantity }))
      );
      clear();
      toast.success(`Order #${order.id} placed`);
      navigate(`/orders/${order.id}`);
    } catch (error) {
      // The server re-checks stock and expiry, so this is where a stale cart is caught.
      toast.error(errorMessage(error));
    } finally {
      setPlacing(false);
    }
  };

  if (lines.length === 0) {
    return (
      <Card>
        <EmptyState
          title="Your cart is empty"
          message="Add a few medicines from the shop and they will show up here."
          action={
            <Link to="/shop">
              <Button>Browse medicines</Button>
            </Link>
          }
        />
      </Card>
    );
  }

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <Card className="lg:col-span-2">
        <CardHeader
          title={`${itemCount} ${itemCount === 1 ? 'item' : 'items'}`}
          subtitle="Quantities are capped at what is currently in stock"
          action={
            <Button size="sm" variant="ghost" onClick={clear}>
              Clear cart
            </Button>
          }
        />

        <ul className="divide-y divide-slate-100">
          {lines.map((line) => (
            <li key={line.id} className="flex items-center gap-4 p-5">
              <div className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
                {line.imageUrl ? (
                  <img src={line.imageUrl} alt="" className="h-full w-full object-cover" />
                ) : (
                  <span className="text-slate-300">℞</span>
                )}
              </div>

              <div className="min-w-0 flex-1">
                <p className="truncate font-medium text-slate-900">{line.name}</p>
                <p className="text-sm text-slate-500">{formatCurrency(line.price)} each</p>
              </div>

              <Input
                type="number"
                min={1}
                max={line.stock}
                value={line.quantity}
                onChange={(event) => setQuantity(line.id, event.target.value)}
                className="w-20 text-center"
                aria-label={`Quantity of ${line.name}`}
              />

              <p className="w-24 text-right font-medium tabular-nums text-slate-900">
                {formatCurrency(line.price * line.quantity)}
              </p>

              <button
                type="button"
                onClick={() => removeItem(line.id)}
                aria-label={`Remove ${line.name}`}
                className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600"
              >
                ✕
              </button>
            </li>
          ))}
        </ul>
      </Card>

      <Card className="h-fit">
        <CardHeader title="Summary" />
        <CardBody className="space-y-4">
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between text-slate-500">
              <dt>Items</dt>
              <dd className="tabular-nums">{itemCount}</dd>
            </div>
            <div className="flex justify-between text-slate-500">
              <dt>Subtotal</dt>
              <dd className="tabular-nums">{formatCurrency(total)}</dd>
            </div>
            <div className="flex justify-between border-t border-slate-100 pt-3 text-base font-semibold text-slate-900">
              <dt>Total</dt>
              <dd className="tabular-nums">{formatCurrency(total)}</dd>
            </div>
          </dl>

          <Button size="lg" className="w-full" isLoading={isPlacing} onClick={handleCheckout}>
            Place order
          </Button>

          <p className="text-xs leading-relaxed text-slate-400">
            Stock and price are confirmed on the server when the order is placed, so nothing can be
            oversold.
          </p>
        </CardBody>
      </Card>
    </div>
  );
}
