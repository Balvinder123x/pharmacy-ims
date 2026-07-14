import { useCallback, useEffect, useState } from 'react';
import {
  fetchSuppliers,
  fetchSupplier,
  createSupplier,
  updateSupplier,
  deleteSupplier,
} from '../services/supplier.api.js';
import { Card, CardBody, CardHeader } from '../components/ui/Card.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Modal } from '../components/ui/Modal.jsx';
import { Field, Input, Textarea } from '../components/ui/Input.jsx';
import { SearchBar } from '../components/ui/SearchBar.jsx';
import { Table, Thead, Tbody, Tr, Th, Td } from '../components/ui/Table.jsx';
import { Pagination } from '../components/ui/Pagination.jsx';
import { EmptyState } from '../components/ui/EmptyState.jsx';
import { PageLoader, Spinner } from '../components/ui/Spinner.jsx';
import { ConfirmDialog } from '../components/ui/ConfirmDialog.jsx';
import { useDebounce } from '../hooks/useDebounce.js';
import { useToast } from '../hooks/useToast.js';
import { formatCurrency, formatDate, errorMessage } from '../utils/format.js';

export default function Suppliers() {
  const toast = useToast();

  const [query, setQuery] = useState({ page: 1, limit: 10, search: '' });
  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState(null);
  const [isLoading, setLoading] = useState(true);

  const [editing, setEditing] = useState(null);   // supplier | 'new' | null
  const [viewingId, setViewingId] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const debouncedSearch = useDebounce(query.search);

  const load = useCallback(() => {
    setLoading(true);
    fetchSuppliers({ ...query, search: debouncedSearch })
      .then((response) => {
        setRows(response.data);
        setMeta(response.meta);
      })
      .catch((error) => toast.error(errorMessage(error)))
      .finally(() => setLoading(false));
  }, [query, debouncedSearch, toast]);

  useEffect(load, [load]);

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      await deleteSupplier(deleting.id);
      toast.success(`${deleting.name} removed`);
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
          onChange={(search) => setQuery((c) => ({ ...c, page: 1, search }))}
          placeholder="Search suppliers…"
          className="sm:max-w-xs"
        />
        <Button className="sm:ml-auto" onClick={() => setEditing('new')}>
          Add supplier
        </Button>
      </div>

      <Card>
        {isLoading ? (
          <PageLoader />
        ) : rows.length === 0 ? (
          <EmptyState
            title="No suppliers yet"
            message="Add the distributors you buy from to track what each one supplies."
            action={<Button onClick={() => setEditing('new')}>Add supplier</Button>}
          />
        ) : (
          <>
            <Table>
              <Thead>
                <Th>Supplier</Th>
                <Th>Contact</Th>
                <Th>Phone</Th>
                <Th className="text-right">Medicines</Th>
                <Th className="text-right">Actions</Th>
              </Thead>
              <Tbody>
                {rows.map((supplier) => (
                  <Tr key={supplier.id}>
                    <Td>
                      <p className="font-medium text-slate-900">{supplier.name}</p>
                      <p className="truncate text-xs text-slate-500">{supplier.address || '—'}</p>
                    </Td>
                    <Td>
                      <p className="text-slate-700">{supplier.contact_person || '—'}</p>
                      <p className="text-xs text-slate-500">{supplier.email || '—'}</p>
                    </Td>
                    <Td className="text-slate-600">{supplier.phone || '—'}</Td>
                    <Td className="text-right tabular-nums font-medium">{supplier.medicine_count}</Td>
                    <Td className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button size="sm" variant="ghost" onClick={() => setViewingId(supplier.id)}>
                          History
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => setEditing(supplier)}>
                          Edit
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-red-600 hover:bg-red-50"
                          onClick={() => setDeleting(supplier)}
                        >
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
        <SupplierForm
          supplier={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            load();
          }}
        />
      )}

      {viewingId && <SupplierHistory id={viewingId} onClose={() => setViewingId(null)} />}

      <ConfirmDialog
        open={Boolean(deleting)}
        title={`Remove ${deleting?.name}?`}
        message="Medicines already supplied by them stay in the catalogue, with their supplier field cleared."
        confirmLabel="Remove"
        isLoading={isDeleting}
        onConfirm={handleDelete}
        onClose={() => setDeleting(null)}
      />
    </div>
  );
}

const blank = { name: '', contactPerson: '', email: '', phone: '', address: '' };

function SupplierForm({ supplier, onClose, onSaved }) {
  const toast = useToast();
  const isEditing = Boolean(supplier);

  const [form, setForm] = useState(() =>
    supplier
      ? {
          name: supplier.name,
          contactPerson: supplier.contact_person || '',
          email: supplier.email || '',
          phone: supplier.phone || '',
          address: supplier.address || '',
        }
      : blank
  );
  const [isSubmitting, setSubmitting] = useState(false);

  const update = (key) => (event) => setForm({ ...form, [key]: event.target.value });

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    try {
      if (isEditing) {
        await updateSupplier(supplier.id, form);
        toast.success(`${form.name} updated`);
      } else {
        await createSupplier(form);
        toast.success(`${form.name} added`);
      }
      onSaved();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal open title={isEditing ? `Edit ${supplier.name}` : 'Add supplier'} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="Name" required>
          <Input value={form.name} onChange={update('name')} placeholder="MedSupply Co." required />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Contact person">
            <Input value={form.contactPerson} onChange={update('contactPerson')} placeholder="R. Sharma" />
          </Field>
          <Field label="Phone">
            <Input value={form.phone} onChange={update('phone')} placeholder="9876543210" />
          </Field>
        </div>

        <Field label="Email">
          <Input type="email" value={form.email} onChange={update('email')} placeholder="contact@medsupply.in" />
        </Field>

        <Field label="Address">
          <Textarea value={form.address} onChange={update('address')} placeholder="Street, city" />
        </Field>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" isLoading={isSubmitting}>
            {isEditing ? 'Save changes' : 'Add supplier'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

function SupplierHistory({ id, onClose }) {
  const toast = useToast();
  const [supplier, setSupplier] = useState(null);

  useEffect(() => {
    fetchSupplier(id)
      .then(setSupplier)
      .catch((error) => toast.error(errorMessage(error)));
  }, [id, toast]);

  return (
    <Modal
      open
      size="lg"
      title={supplier ? supplier.name : 'Supplier'}
      subtitle="Everything they supply, and how much of it has sold"
      onClose={onClose}
    >
      {!supplier ? (
        <div className="grid place-items-center py-10">
          <Spinner />
        </div>
      ) : (
        <div className="space-y-5">
          <dl className="grid grid-cols-2 gap-4 rounded-lg bg-slate-50 p-4 text-sm sm:grid-cols-4">
            <div>
              <dt className="text-xs text-slate-500">Contact</dt>
              <dd className="mt-0.5 font-medium text-slate-900">{supplier.contact_person || '—'}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Phone</dt>
              <dd className="mt-0.5 font-medium text-slate-900">{supplier.phone || '—'}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Units sold</dt>
              <dd className="mt-0.5 font-medium tabular-nums text-slate-900">{supplier.totals.unitsSold}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Revenue</dt>
              <dd className="mt-0.5 font-medium tabular-nums text-slate-900">
                {formatCurrency(supplier.totals.revenue)}
              </dd>
            </div>
          </dl>

          {supplier.purchaseHistory.length === 0 ? (
            <EmptyState title="Nothing supplied yet" message="Assign a medicine to this supplier to see it here." />
          ) : (
            <div className="overflow-hidden rounded-lg border border-slate-200">
              <Table>
                <Thead>
                  <Th>Medicine</Th>
                  <Th>Expiry</Th>
                  <Th className="text-right">In stock</Th>
                  <Th className="text-right">Units sold</Th>
                  <Th className="text-right">Revenue</Th>
                </Thead>
                <Tbody>
                  {supplier.purchaseHistory.map((row) => (
                    <Tr key={row.id}>
                      <Td>
                        <p className="font-medium text-slate-900">{row.name}</p>
                        <p className="font-mono text-xs text-slate-500">{row.batch_number}</p>
                      </Td>
                      <Td className="text-slate-600">{formatDate(row.expiry_date)}</Td>
                      <Td className="text-right tabular-nums">{row.stock}</Td>
                      <Td className="text-right tabular-nums">{row.units_sold}</Td>
                      <Td className="text-right tabular-nums font-medium">{formatCurrency(row.revenue)}</Td>
                    </Tr>
                  ))}
                </Tbody>
              </Table>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}
