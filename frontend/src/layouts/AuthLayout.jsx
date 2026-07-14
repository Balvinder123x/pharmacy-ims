import { Outlet } from 'react-router-dom';
import { Logo } from '../components/Logo.jsx';

export function AuthLayout() {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* Form */}
      <div className="flex flex-col justify-center px-6 py-12 sm:px-12">
        <div className="mx-auto w-full max-w-sm">
          <Logo />
          <Outlet />
        </div>
      </div>

      {/* Brand panel — hidden on small screens, where it would just push the form down */}
      <div className="relative hidden overflow-hidden bg-brand-600 lg:block">
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              'radial-gradient(circle at 1px 1px, white 1px, transparent 0)',
            backgroundSize: '28px 28px',
          }}
        />
        <div className="relative flex h-full flex-col justify-center px-14 text-white">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-200">
            Pharmacy operations
          </p>
          <h2 className="mt-4 max-w-md text-3xl font-semibold leading-tight">
            Every batch, every sale, every expiry — in one ledger.
          </h2>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-brand-100">
            Track stock down to the batch number, catch expiries before they reach a patient, and
            settle orders without a second system.
          </p>

          <dl className="mt-12 grid grid-cols-3 gap-6 border-t border-white/20 pt-8">
            <div>
              <dt className="text-xs text-brand-200">Stock accuracy</dt>
              <dd className="mt-1 text-xl font-semibold tabular-nums">Row-locked</dd>
            </div>
            <div>
              <dt className="text-xs text-brand-200">Audit trail</dt>
              <dd className="mt-1 text-xl font-semibold tabular-nums">Every move</dd>
            </div>
            <div>
              <dt className="text-xs text-brand-200">Roles</dt>
              <dd className="mt-1 text-xl font-semibold tabular-nums">3</dd>
            </div>
          </dl>
        </div>
      </div>
    </div>
  );
}
