import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';
import { Button } from '../components/ui/Button.jsx';
import { Field, Input } from '../components/ui/Input.jsx';
import { ROLES } from '../utils/constants.js';
import { errorMessage } from '../utils/format.js';

const DEMO_ACCOUNTS = [
  { label: 'Admin', email: 'admin@pharma.com' },
  { label: 'Pharmacist', email: 'pharmacist@pharma.com' },
  { label: 'Customer', email: 'customer@pharma.com' },
];

export default function Login() {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [isSubmitting, setSubmitting] = useState(false);

  const update = (key) => (event) => setForm({ ...form, [key]: event.target.value });

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await signIn(form);
      const fallback = user.role === ROLES.CUSTOMER ? '/shop' : '/dashboard';
      navigate(location.state?.from || fallback, { replace: true });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const useDemo = (email) => setForm({ email, password: 'Password@123' });

  return (
    <div className="mt-10">
      <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Sign in</h1>
      <p className="mt-1.5 text-sm text-slate-500">Use your MediStock account to continue.</p>

      <form onSubmit={handleSubmit} className="mt-8 space-y-4">
        <Field label="Email" required>
          <Input
            type="email"
            value={form.email}
            onChange={update('email')}
            placeholder="you@pharma.com"
            autoComplete="email"
            required
          />
        </Field>

        <Field label="Password" required>
          <Input
            type="password"
            value={form.password}
            onChange={update('password')}
            placeholder="••••••••"
            autoComplete="current-password"
            required
          />
        </Field>

        {error && (
          <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
            {error}
          </p>
        )}

        <Button type="submit" size="lg" isLoading={isSubmitting} className="w-full">
          Sign in
        </Button>
      </form>

      <div className="mt-8 rounded-lg border border-slate-200 bg-slate-50 p-4">
        <p className="text-xs font-medium text-slate-600">Demo accounts</p>
        <div className="mt-2.5 flex flex-wrap gap-2">
          {DEMO_ACCOUNTS.map((account) => (
            <button
              key={account.email}
              type="button"
              onClick={() => useDemo(account.email)}
              className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:border-brand-300 hover:text-brand-700"
            >
              {account.label}
            </button>
          ))}
        </div>
        <p className="mt-2.5 font-mono text-xs text-slate-400">Password@123</p>
      </div>

      <p className="mt-8 text-sm text-slate-500">
        New here?{' '}
        <Link to="/register" className="font-medium text-brand-600 hover:text-brand-700">
          Create a customer account
        </Link>
      </p>
    </div>
  );
}
