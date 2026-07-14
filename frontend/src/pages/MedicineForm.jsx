import { useState } from 'react';
import { createMedicine, updateMedicine } from '../services/medicine.api.js';
import { Modal } from '../components/ui/Modal.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Field, Input, Select } from '../components/ui/Input.jsx';
import { ImagePicker } from '../components/ui/ImagePicker.jsx';
import { useToast } from '../hooks/useToast.js';
import { toInputDate, errorMessage } from '../utils/format.js';

const blankForm = {
  name: '',
  manufacturer: '',
  batchNumber: '',
  categoryId: '',
  supplierId: '',
  price: '',
  stock: '0',
  lowStockThreshold: '10',
  expiryDate: '',
};

const toForm = (medicine) =>
  medicine
    ? {
        name: medicine.name,
        manufacturer: medicine.manufacturer || '',
        batchNumber: medicine.batch_number,
        categoryId: String(medicine.category_id),
        supplierId: medicine.supplier_id ? String(medicine.supplier_id) : '',
        price: String(medicine.price),
        stock: String(medicine.stock),
        lowStockThreshold: String(medicine.low_stock_threshold),
        expiryDate: toInputDate(medicine.expiry_date),
      }
    : blankForm;

export function MedicineForm({ medicine, categories, suppliers, onClose, onSaved }) {
  const toast = useToast();
  const isEditing = Boolean(medicine);

  const [form, setForm] = useState(() => toForm(medicine));
  const [image, setImage] = useState(null);
  const [isSubmitting, setSubmitting] = useState(false);

  const update = (key) => (event) => setForm({ ...form, [key]: event.target.value });

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);

    // `stock` is deliberately not sent on edit: stock only moves through the
    // Inventory screen, so that every change lands in the audit trail.
    const payload = { ...form, ...(image ? { image } : {}) };
    if (isEditing) delete payload.stock;

    try {
      if (isEditing) {
        await updateMedicine(medicine.id, payload);
        toast.success(`${form.name} updated`);
      } else {
        await createMedicine(payload);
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
    <Modal
      open
      onClose={onClose}
      size="lg"
      title={isEditing ? `Edit ${medicine.name}` : 'Add medicine'}
      subtitle={isEditing ? 'Stock is changed from the Inventory screen.' : 'Opening stock is recorded in the inventory log.'}
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <ImagePicker currentUrl={medicine?.image_url} onSelect={setImage} />

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Name" required>
            <Input value={form.name} onChange={update('name')} placeholder="Paracetamol 650mg" required />
          </Field>

          <Field label="Manufacturer">
            <Input value={form.manufacturer} onChange={update('manufacturer')} placeholder="GSK" />
          </Field>

          <Field label="Batch number" required>
            <Input value={form.batchNumber} onChange={update('batchNumber')} placeholder="PCM-2403" required />
          </Field>

          <Field label="Expiry date" required>
            <Input type="date" value={form.expiryDate} onChange={update('expiryDate')} required />
          </Field>

          <Field label="Category" required>
            <Select value={form.categoryId} onChange={update('categoryId')} required>
              <option value="">Select a category</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Supplier">
            <Select value={form.supplierId} onChange={update('supplierId')}>
              <option value="">No supplier</option>
              {suppliers.map((supplier) => (
                <option key={supplier.id} value={supplier.id}>
                  {supplier.name}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Price (₹)" required>
            <Input type="number" step="0.01" min="0" value={form.price} onChange={update('price')} required />
          </Field>

          <Field label="Reorder level" hint="Flag as low stock at or below this">
            <Input type="number" min="0" value={form.lowStockThreshold} onChange={update('lowStockThreshold')} />
          </Field>

          {!isEditing && (
            <Field label="Opening stock">
              <Input type="number" min="0" value={form.stock} onChange={update('stock')} />
            </Field>
          )}
        </div>

        <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" isLoading={isSubmitting}>
            {isEditing ? 'Save changes' : 'Add medicine'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
