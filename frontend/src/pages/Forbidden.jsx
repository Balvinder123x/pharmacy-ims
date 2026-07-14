import { Link } from 'react-router-dom';
import { Button } from '../components/ui/Button.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { ROLES } from '../utils/constants.js';

export default function Forbidden() {
  const { user } = useAuth();
  const home = user?.role === ROLES.CUSTOMER ? '/shop' : '/dashboard';

  return (
    <div className="grid min-h-screen place-items-center bg-slate-50 px-6">
      <div className="text-center">
        <p className="font-mono text-sm font-medium text-red-600">403</p>
        <h1 className="mt-2 text-2xl font-semibold text-slate-900">You cannot open this page</h1>
        <p className="mt-2 max-w-sm text-sm text-slate-500">
          Your account does not have access to this part of MediStock. If that looks wrong, ask an
          admin to check your role.
        </p>
        <Link to={home} className="mt-6 inline-block">
          <Button>Back to safety</Button>
        </Link>
      </div>
    </div>
  );
}
