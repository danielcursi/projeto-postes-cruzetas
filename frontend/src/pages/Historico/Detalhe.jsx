import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CalendarDays,
  ClipboardPlus,
  Clock3,
  MapPin,
  Network,
  RefreshCw,
  UserRound,
} from 'lucide-react';
import PageHeader from '../../components/PageHeader.jsx';
import Button from '../../components/Button.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import Loader from '../../components/Loader.jsx';
import MaterialDisplayGroups from '../../components/MaterialDisplayGroups.jsx';
import { getCount } from '../../services/countService.js';
import { formatDate, formatDateTime } from '../../utils/format.js';

function groupItems(items = []) {
  const grouped = {
    CONCRETO: { POSTE: [], CRUZETA: [] },
    FIBRA: { POSTE: [], CRUZETA: [] },
  };
  for (const item of items) {
    grouped[item.material.type][item.material.category].push({
      materialId: item.material.id,
      code: item.material.code,
      description: item.material.description,
      quantity: item.quantity,
    });
  }
  return grouped;
}

export default function HistoricoDetalhePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [count, setCount] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function load() {
    setLoading(true);
    setError('');
    try {
      setCount(await getCount(id));
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, [id]);

  if (loading) {
    return (
      <div className="page">
        <PageHeader
          eyebrow="Histórico"
          title="Detalhes da contagem"
          description="Carregando informações do registro..."
        />
        <div className="card">
          <Loader label="Buscando contagem..." />
        </div>
      </div>
    );
  }

  if (error || !count) {
    return (
      <div className="page">
        <PageHeader eyebrow="Histórico" title="Detalhes da contagem" />
        <EmptyState
          icon={RefreshCw}
          title="Não foi possível abrir a contagem"
          description={error || 'Registro não encontrado.'}
          action={
            <div className="button-row">
              <Button variant="secondary" onClick={() => navigate('/historico')}>
                Voltar ao histórico
              </Button>
              <Button onClick={load}>Tentar novamente</Button>
            </div>
          }
        />
      </div>
    );
  }

  const groupedItems = groupItems(count.items);

  return (
    <div className="page page--detail">
      <PageHeader
        eyebrow="Histórico de contagens"
        title="Detalhes da contagem"
        description="Consulte as informações preservadas no momento do registro."
        actions={
          <>
            <Link to="/historico" className="btn btn--secondary">
              <ArrowLeft size={17} />
              Voltar ao histórico
            </Link>
            <Link to="/contagem" className="btn btn--primary">
              <ClipboardPlus size={17} />
              Nova contagem
            </Link>
          </>
        }
      />

      <section className="card detail-hero">
        <div className="detail-hero__main">
          <span className="detail-hero__eyebrow">Contagem registrada</span>
          <h2>{formatDate(count.countDate)}</h2>
          <p>
            {count.city.name} · {count.logisticCenter.name} · {count.region.name}
          </p>
          <div className="detail-hero__meta">
            <span>
              <UserRound size={15} aria-hidden="true" />
              Responsável: {count.responsible}
            </span>
            <span>
              <Clock3 size={15} aria-hidden="true" />
              Registrado por {count.createdBy?.name || '—'} em{' '}
              {formatDateTime(count.createdAt)}
            </span>
          </div>
        </div>
        <div className="detail-hero__stamp">
          <span>Registro</span>
          <strong>{count.id.slice(0, 8).toUpperCase()}</strong>
          <small>{count.items.length} materiais</small>
        </div>
      </section>

      <section className="detail-grid" aria-label="Dados da contagem">
        <div className="detail-item card">
          <span className="detail-item__icon">
            <MapPin size={18} />
          </span>
          <div>
            <span>Região</span>
            <strong>{count.region.name}</strong>
          </div>
        </div>
        <div className="detail-item card">
          <span className="detail-item__icon">
            <Network size={18} />
          </span>
          <div>
            <span>Centro logístico</span>
            <strong>{count.logisticCenter.name}</strong>
          </div>
        </div>
        <div className="detail-item card">
          <span className="detail-item__icon">
            <MapPin size={18} />
          </span>
          <div>
            <span>Cidade</span>
            <strong>{count.city.name}</strong>
          </div>
        </div>
        <div className="detail-item card">
          <span className="detail-item__icon">
            <CalendarDays size={18} />
          </span>
          <div>
            <span>Data da contagem</span>
            <strong>{formatDate(count.countDate)}</strong>
          </div>
        </div>
        <div className="detail-item card">
          <span className="detail-item__icon">
            <UserRound size={18} />
          </span>
          <div>
            <span>Responsável</span>
            <strong>{count.responsible}</strong>
          </div>
        </div>
        <div className="detail-item card">
          <span className="detail-item__icon">
            <Clock3 size={18} />
          </span>
          <div>
            <span>Data e hora do registro</span>
            <strong>{formatDateTime(count.createdAt)}</strong>
          </div>
        </div>
      </section>

      <div className="history-note">
        <CalendarDays size={17} aria-hidden="true" />
        <p>
          Os códigos, descrições e localidades exibidos são os dados preservados no
          momento desta contagem. Alterações posteriores nos cadastros não modificam
          este histórico.
        </p>
      </div>

      <section className="detail-materials">
        <div className="section-heading">
          <div>
            <span className="section-kicker">Materiais contabilizados</span>
            <h2>Quantidades registradas</h2>
          </div>
        </div>
        <MaterialDisplayGroups items={groupedItems} />
      </section>
    </div>
  );
}
