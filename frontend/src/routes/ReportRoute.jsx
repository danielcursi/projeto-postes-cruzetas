import { Link, Outlet } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';
import EmptyState from '../components/EmptyState.jsx';

export default function ReportRoute() {
  const { canViewReports } = useAuth();

  if (!canViewReports) {
    return (
      <div className="page">
        <EmptyState
          icon={ShieldAlert}
          title="Consulta não liberada"
          description="Seu usuário não possui permissão para consultar relatórios. Procure o administrador."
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
