import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';
import { Button } from '../components/ui/Button.jsx';
import { Field, Input, Textarea } from '../components/ui/Input.jsx';
import { errorMessage } from '../utils/format.js';

export default function Register() {
  const { signUp } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    address: '',
  });
  const [error, setError] = useState('');
  const [isSubmitting, setSubmitting] = useState(false);

  const update = (key) => (event) => setForm({ ...form, [key]: event.target.value });

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await signUp(form);
      navigate('/shop', { replace: true });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mt-10">
      <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Create an account</h1>
      <p className="mt-1.5 text-sm text-slate-500">
        Customer accounts can browse the catalogue and place orders.
      </p>

      <form onSubmit={handleSubmit} className="mt-8 space-y-4">
        <Field label="Full name" required>
          <Input value={form.name} onChange={update('name')} placeholder="Sneha Kapoor" required />
        </Field>

        <Field label="Email" required>
          <Input
            type="email"
            value={form.email}
            onChange={update('email')}
            placeholder="you@example.com"
            autoComplete="email"
            required
          />
        </Field>

        <Field label="Password" required hint="At least 8 characters">
          <Input
            type="password"
            value={form.password}
            onChange={update('password')}
            placeholder="••••••••"
            minLength={8}
            autoComplete="new-password"
            required
          />
        </Field>

        <Field label="Phone">
          <Input value={form.phone} onChange={update('phone')} placeholder="9876500011" />
        </Field>

        <Field label="Delivery address">
          <Textarea
            value={form.address}
            onChange={update('address')}
            placeholder="Flat, street, city"
          />
        </Field>

        {error && (
          <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
            {error}
          </p>
        )}

        <Button type="submit" size="lg" isLoading={isSubmitting} className="w-full">
          Create account
        </Button>
      </form>

      <p className="mt-8 text-sm text-slate-500">
        Already have an account?{' '}
        <Link to="/login" className="font-medium text-brand-600 hover:text-brand-700">
          Sign in
        </Link>
      </p>
    </div>
  );
}
