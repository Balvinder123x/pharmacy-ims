import { useCallback, useEffect, useState } from 'react';
import {
  fetchCategories,
  createCategory,
  updateCategory,
  deleteCategory,
} from '../services/category.api.js';
import { Card } from '../components/ui/Card.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Modal } from '../components/ui/Modal.jsx';
import { Field, Input, Textarea } from '../components/ui/Input.jsx';
import { Table, Thead, Tbody, Tr, Th, Td } from '../components/ui/Table.jsx';
import { EmptyState } from '../components/ui/EmptyState.jsx';
import { PageLoader } from '../components/ui/Spinner.jsx';
import { ConfirmDialog } from '../components/ui/ConfirmDialog.jsx';
import { useToast } from '../hooks/useToast.js';
import { errorMessage } from '../utils/format.js';

export default function Categories() {
  const toast = useToast();

  const [rows, setRows] = useState([]);
  const [isLoading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    fetchCategories()
      .then(setRows)
      .catch((error) => toast.error(errorMessage(error)))
      .finally(() => setLoading(false));
  }, [toast]);

  useEffect(load, [load]);

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      await deleteCategory(deleting.id);
      toast.success(`${deleting.name} deleted`);
      setDeleting(null);
      load();
    } catch (error) {
      // The FK is ON DELETE RESTRICT, so a category still in use is refused by MySQL.
      toast.error(errorMessage(error));
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button onClick={() => setEditing('new')}>Add category</Button>
      </div>

      <Card>
        {isLoading ? (
          <PageLoader />
        ) : rows.length === 0 ? (
          <EmptyState
            title="No categories yet"
            message="Categories group the catalogue and drive the dashboard breakdown."
            action={<Button onClick={() => setEditing('new')}>Add category</Button>}
          />
        ) : (
          <Table>
            <Thead>
              <Th>Category</Th>
              <Th>Description</Th>
              <Th className="text-right">Medicines</Th>
              <Th className="text-right">Actions</Th>
            </Thead>
            <Tbody>
              {rows.map((category) => (
                <Tr key={category.id}>
                  <Td className="font-medium text-slate-900">{category.name}</Td>
                  <Td className="text-slate-600">{category.description || '—'}</Td>
                  <Td className="text-right tabular-nums font-medium">{category.medicine_count}</Td>
                  <Td className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button size="sm" variant="ghost" onClick={() => setEditing(category)}>
                        Edit
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-red-600 hover:bg-red-50"
                        onClick={() => setDeleting(category)}
                      >
                        Delete
                      </Button>
                    </div>
                  </Td>
                </Tr>
              ))}
            </Tbody>
          </Table>
        )}
      </Card>

      {editing && (
        <CategoryForm
          category={editing === 'new' ? null : editing}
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
        message="A category that still has medicines in it cannot be deleted. Move them first."
        confirmLabel="Delete"
        isLoading={isDeleting}
        onConfirm={handleDelete}
        onClose={() => setDeleting(null)}
      />
    </div>
  );
}

function CategoryForm({ category, onClose, onSaved }) {
  const toast = useToast();
  const isEditing = Boolean(category);

  const [form, setForm] = useState({
    name: category?.name || '',
    description: category?.description || '',
  });
  const [isSubmitting, setSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    try {
      if (isEditing) {
        await updateCategory(category.id, form);
        toast.success(`${form.name} updated`);
      } else {
        await createCategory(form);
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
    <Modal open title={isEditing ? `Edit ${category.name}` : 'Add category'} onClose={onClose} size="sm">
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="Name" required>
          <Input
            value={form.name}
            onChange={(event) => setForm({ ...form, name: event.target.value })}
            placeholder="Antibiotics"
            required
            autoFocus
          />
        </Field>

        <Field label="Description">
          <Textarea
            value={form.description}
            onChange={(event) => setForm({ ...form, description: event.target.value })}
            placeholder="Treat bacterial infections"
          />
        </Field>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" isLoading={isSubmitting}>
            {isEditing ? 'Save changes' : 'Add category'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
