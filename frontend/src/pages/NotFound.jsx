import { Link } from 'react-router-dom';
import { Button } from '../components/ui/Button.jsx';

export default function NotFound() {
  return (
    <div className="grid min-h-screen place-items-center bg-slate-50 px-6">
      <div className="text-center">
        <p className="font-mono text-sm font-medium text-brand-600">404</p>
        <h1 className="mt-2 text-2xl font-semibold text-slate-900">This page does not exist</h1>
        <p className="mt-2 text-sm text-slate-500">
          The link may be out of date, or the page may have moved.
        </p>
        <Link to="/" className="mt-6 inline-block">
          <Button>Go to the dashboard</Button>
        </Link>
      </div>
    </div>
  );
}
