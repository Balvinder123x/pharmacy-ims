import { useCallback, useEffect, useState } from 'react';
import { fetchMedicines, deleteMedicine } from '../services/medicine.api.js';
import { fetchCategories } from '../services/category.api.js';
import { fetchSuppliers } from '../services/supplier.api.js';
import { Card } from '../components/ui/Card.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Select } from '../components/ui/Input.jsx';
import { SearchBar } from '../components/ui/SearchBar.jsx';
import { Table, Thead, Tbody, Tr, Th, Td } from '../components/ui/Table.jsx';
import { StockBadge } from '../components/ui/Badge.jsx';
import { Pagination } from '../components/ui/Pagination.jsx';
import { EmptyState } from '../components/ui/EmptyState.jsx';
import { PageLoader } from '../components/ui/Spinner.jsx';
import { ConfirmDialog } from '../components/ui/ConfirmDialog.jsx';
import { MedicineForm } from './MedicineForm.jsx';
import { useDebounce } from '../hooks/useDebounce.js';
import { useToast } from '../hooks/useToast.js';
import { formatCurrency, formatDate, errorMessage } from '../utils/format.js';

const INITIAL_QUERY = {
  page: 1,
  limit: 10,
  search: '',
  categoryId: '',
  status: '',
  sortBy: 'name',
  sortOrder: 'asc',
};

export default function Medicines() {
  const toast = useToast();

  const [query, setQuery] = useState(INITIAL_QUERY);
  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState(null);
  const [isLoading, setLoading] = useState(true);

  const [categories, setCategories] = useState([]);
  const [suppliers, setSuppliers] = useState([]);

  const [editing, setEditing] = useState(null);   // medicine | 'new' | null
  const [deleting, setDeleting] = useState(null); // medicine | null
  const [isDeleting, setIsDeleting] = useState(false);

  const debouncedSearch = useDebounce(query.search);

  // Reference data for the filter and the form — fetched once.
  useEffect(() => {
    Promise.all([fetchCategories(), fetchSuppliers({ limit: 100 })])
      .then(([categoryList, supplierPage]) => {
        setCategories(categoryList);
        setSuppliers(supplierPage.data);
      })
      .catch((error) => toast.error(errorMessage(error)));
  }, [toast]);

  const load = useCallback(() => {
    setLoading(true);
    fetchMedicines({ ...query, search: debouncedSearch })
      .then((response) => {
        setRows(response.data);
        setMeta(response.meta);
      })
      .catch((error) => toast.error(errorMessage(error)))
      .finally(() => setLoading(false));
  }, [query, debouncedSearch, toast]);

  useEffect(load, [load]);

  const patchQuery = (patch) => setQuery((current) => ({ ...current, page: 1, ...patch }));

  const handleSort = (sortBy) =>
    setQuery((current) => ({
      ...current,
      sortBy,
      sortOrder: current.sortBy === sortBy && current.sortOrder === 'asc' ? 'desc' : 'asc',
    }));

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      await deleteMedicine(deleting.id);
      toast.success(`${deleting.name} deleted`);
      setDeleting(null);
      load();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <SearchBar
          value={query.search}
          onChange={(search) => patchQuery({ search })}
          placeholder="Search by name, brand or batch…"
          className="sm:max-w-xs"
        />

        <Select
          value={query.categoryId}
          onChange={(event) => patchQuery({ categoryId: event.target.value })}
          className="sm:w-44"
        >
          <option value="">All categories</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </Select>

        <Select
          value={query.status}
          onChange={(event) => patchQuery({ status: event.target.value })}
          className="sm:w-40"
        >
          <option value="">Any status</option>
          <option value="low">Low stock</option>
          <option value="expired">Expired</option>
          <option value="expiring">Expiring in 90 days</option>
          <option value="in_stock">In stock</option>
        </Select>

        <Button className="sm:ml-auto" onClick={() => setEditing('new')}>
          Add medicine
        </Button>
      </div>

      <Card>
        {isLoading ? (
          <PageLoader />
        ) : rows.length === 0 ? (
          <EmptyState
            title="No medicines match this view"
            message="Clear the filters, or add the first medicine to the catalogue."
            action={<Button onClick={() => setEditing('new')}>Add medicine</Button>}
          />
        ) : (
          <>
            <Table>
              <Thead>
                <Th sortKey="name" sort={query} onSort={handleSort}>Medicine</Th>
                <Th>Category</Th>
                <Th sortKey="price" sort={query} onSort={handleSort} className="text-right">Price</Th>
                <Th sortKey="stock" sort={query} onSort={handleSort} className="text-right">Stock</Th>
                <Th sortKey="expiry_date" sort={query} onSort={handleSort}>Expiry</Th>
                <Th>Status</Th>
                <Th className="text-right">Actions</Th>
              </Thead>
              <Tbody>
                {rows.map((medicine) => (
                  <Tr key={medicine.id}>
                    <Td>
                      <div className="flex items-center gap-3">
                        <div className="grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
                          {medicine.image_url ? (
                            <img src={medicine.image_url} alt="" className="h-full w-full object-cover" />
                          ) : (
                            <span className="text-xs text-slate-300">℞</span>
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-medium text-slate-900">{medicine.name}</p>
                          <p className="truncate text-xs text-slate-500">
                            {medicine.manufacturer || '—'} · <span className="font-mono">{medicine.batch_number}</span>
                          </p>
                        </div>
                      </div>
                    </Td>
                    <Td className="text-slate-600">{medicine.category_name}</Td>
                    <Td className="text-right tabular-nums">{formatCurrency(medicine.price)}</Td>
                    <Td className="text-right tabular-nums font-medium">{medicine.stock}</Td>
                    <Td className="text-slate-600">{formatDate(medicine.expiry_date)}</Td>
                    <Td><StockBadge medicine={medicine} /></Td>
                    <Td className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button size="sm" variant="ghost" onClick={() => setEditing(medicine)}>
                          Edit
                        </Button>
                        <Button size="sm" variant="ghost" className="text-red-600 hover:bg-red-50" onClick={() => setDeleting(medicine)}>
                          Delete
                        </Button>
                      </div>
                    </Td>
                  </Tr>
                ))}
              </Tbody>
            </Table>
            <Pagination meta={meta} onPageChange={(page) => setQuery((c) => ({ ...c, page }))} />
          </>
        )}
      </Card>

      {editing && (
        <MedicineForm
          medicine={editing === 'new' ? null : editing}
          categories={categories}
          suppliers={suppliers}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            load();
          }}
        />
      )}

      <ConfirmDialog
        open={Boolean(deleting)}
        title={`Delete ${deleting?.name}?`}
        message="This cannot be undone. A medicine that already appears in an order cannot be deleted, because that would rewrite past invoices."
        confirmLabel="Delete"
        isLoading={isDeleting}
        onConfirm={handleDelete}
        onClose={() => setDeleting(null)}
      />
    </div>
  );
}
