import { Link, Outlet } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';
import EmptyState from '../components/EmptyState.jsx';

export default function AdminRoute() {
  const { isAdmin } = useAuth();

  if (!isAdmin) {
    return (
      <div className="page">
        <EmptyState
          icon={ShieldAlert}
          title="Acesso restrito"
          description="Esta área é exclusiva para administradores do sistema."
          action={
            <Link to="/" className="btn btn--primary">
              Voltar ao dashboard
            </Link>
          }
        />
      </div>
    );
  }

  return <Outlet />;
}
