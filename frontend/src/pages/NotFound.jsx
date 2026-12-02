import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import EmptyState from '../components/EmptyState.jsx';

export default function NotFound() {
  return (
    <div className="page">
      <EmptyState
        icon={Compass}
        title="Página não encontrada"
        description="O endereço informado não existe ou foi movido."
        action={
          <Link to="/" className="btn btn--primary">
            Ir para o dashboard
          </Link>
        }
      />
    </div>
  );
}
