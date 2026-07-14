import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchOrders } from '../services/order.api.js';
import { Card } from '../components/ui/Card.jsx';
import { Select } from '../components/ui/Input.jsx';
import { SearchBar } from '../components/ui/SearchBar.jsx';
import { Table, Thead, Tbody, Tr, Th, Td } from '../components/ui/Table.jsx';
import { OrderStatusBadge } from '../components/ui/Badge.jsx';
import { Pagination } from '../components/ui/Pagination.jsx';
import { EmptyState } from '../components/ui/EmptyState.jsx';
import { PageLoader } from '../components/ui/Spinner.jsx';
import { Button } from '../components/ui/Button.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { useDebounce } from '../hooks/useDebounce.js';
import { useToast } from '../hooks/useToast.js';
import { ORDER_STATUS } from '../utils/constants.js';
import { formatCurrency, formatDateTime, errorMessage } from '../utils/format.js';

export default function Orders() {
  const { isStaff } = useAuth();
  const toast = useToast();

  const [query, setQuery] = useState({
    page: 1,
    limit: 10,
    status: '',
    search: '',
    sortBy: 'order_date',
    sortOrder: 'desc',
  });
  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState(null);
  const [isLoading, setLoading] = useState(true);

  const debouncedSearch = useDebounce(query.search);

  const load = useCallback(() => {
    setLoading(true);
    fetchOrders({ ...query, search: debouncedSearch })
      .then((response) => {
        setRows(response.data);
        setMeta(response.meta);
      })
      .catch((error) => toast.error(errorMessage(error)))
      .finally(() => setLoading(false));
  }, [query, debouncedSearch, toast]);

  useEffect(load, [load]);

  const handleSort = (sortBy) =>
    setQuery((current) => ({
      ...current,
      sortBy,
      sortOrder: current.sortBy === sortBy && current.sortOrder === 'desc' ? 'asc' : 'desc',
    }));

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        {isStaff && (
          <SearchBar
            value={query.search}
            onChange={(search) => setQuery((c) => ({ ...c, page: 1, search }))}
            placeholder="Search by customer or order #…"
            className="sm:max-w-xs"
          />
        )}

        <Select
          value={query.status}
          onChange={(event) => setQuery((c) => ({ ...c, page: 1, status: event.target.value }))}
          className="sm:w-40"
        >
          <option value="">All statuses</option>
          {ORDER_STATUS.map((status) => (
            <option key={status} value={status}>
              {status.charAt(0) + status.slice(1).toLowerCase()}
            </option>
          ))}
        </Select>

        {!isStaff && (
          <Link to="/shop" className="sm:ml-auto">
            <Button variant="secondary">Browse medicines</Button>
          </Link>
        )}
      </div>

      <Card>
        {isLoading ? (
          <PageLoader />
        ) : rows.length === 0 ? (
          <EmptyState
            title="No orders here"
            message={isStaff ? 'Orders placed by customers will show up in this list.' : 'Once you place an order it will appear here.'}
            action={
              !isStaff && (
                <Link to="/shop">
                  <Button>Browse medicines</Button>
                </Link>
              )
            }
          />
        ) : (
          <>
            <Table>
              <Thead>
                <Th sortKey="id" sort={query} onSort={handleSort}>Order</Th>
                {isStaff && <Th>Customer</Th>}
                <Th sortKey="order_date" sort={query} onSort={handleSort}>Placed</Th>
                <Th className="text-right">Items</Th>
                <Th sortKey="total_amount" sort={query} onSort={handleSort} className="text-right">Total</Th>
                <Th sortKey="status" sort={query} onSort={handleSort}>Status</Th>
                <Th className="text-right">Actions</Th>
              </Thead>
              <Tbody>
                {rows.map((order) => (
                  <Tr key={order.id}>
                    <Td className="font-mono font-medium text-slate-900">#{order.id}</Td>
                    {isStaff && (
                      <Td>
                        <p className="font-medium text-slate-900">{order.customer_name}</p>
                        <p className="text-xs text-slate-500">{order.customer_email}</p>
                      </Td>
                    )}
                    <Td className="whitespace-nowrap text-slate-600">{formatDateTime(order.order_date)}</Td>
                    <Td className="text-right tabular-nums">{order.item_count}</Td>
                    <Td className="text-right tabular-nums font-medium">{formatCurrency(order.total_amount)}</Td>
                    <Td><OrderStatusBadge status={order.status} /></Td>
                    <Td className="text-right">
                      <Link to={`/orders/${order.id}`}>
                        <Button size="sm" variant="ghost">View</Button>
                      </Link>
                    </Td>
                  </Tr>
                ))}
              </Tbody>
            </Table>
            <Pagination meta={meta} onPageChange={(page) => setQuery((c) => ({ ...c, page }))} />
          </>
        )}
      </Card>
    </div>
  );
}
