import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CalendarCheck2,
  ClipboardList,
  ClipboardPlus,
  FileBarChart2,
  History,
  MapPin,
  Network,
  Package,
  RefreshCw,
  Settings,
  ShieldCheck,
} from 'lucide-react';
import PageHeader from '../../components/PageHeader.jsx';
import StatCard from '../../components/StatCard.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import Button from '../../components/Button.jsx';
import Badge from '../../components/Badge.jsx';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { getDashboard } from '../../services/dashboardService.js';
import { formatDate, formatDateTime, formatNumber } from '../../utils/format.js';

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Bom dia';
  if (hour < 18) return 'Boa tarde';
  return 'Boa noite';
}

export default function DashboardPage() {
  const { user, isAdmin, canViewReports } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function load() {
    setLoading(true);
    setError('');
    try {
      setData(await getDashboard());
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  const summary = data?.summary;
  const latest = data?.latestCounts || [];

  return (
    <div className="page page--dashboard">
      <PageHeader
        eyebrow={`${greeting()}, ${user?.name?.split(' ')[0] || 'usuário'}`}
        title="Visão geral das contagens"
        description="Acompanhe os registros e a estrutura logística do sistema em tempo real."
        actions={
          <>
            <Button variant="secondary" onClick={load} loading={loading && Boolean(data)}>
              <RefreshCw size={17} aria-hidden="true" />
              Atualizar
            </Button>
            <Link to="/contagem" className="btn btn--primary">
              <ClipboardPlus size={17} aria-hidden="true" />
              Nova contagem
            </Link>
          </>
        }
      />

      {error ? (
        <EmptyState
          icon={RefreshCw}
          title="Não foi possível carregar o dashboard"
          description={error}
          action={
            <Button onClick={load} loading={loading}>
              Tentar novamente
            </Button>
          }
        />
      ) : (
        <>
          <section className="stats-grid" aria-label="Indicadores do sistema">
            <StatCard
              icon={ClipboardList}
              label="Contagens realizadas"
              value={formatNumber(summary?.totalCounts)}
              hint="Histórico completo"
              tone="blue"
              loading={loading}
            />
            <StatCard
              icon={CalendarCheck2}
              label="Contagens hoje"
              value={formatNumber(summary?.todayCounts)}
              hint={formatDate(new Date())}
              tone="teal"
              loading={loading}
            />
            <StatCard
              icon={Network}
              label="Centros logísticos"
              value={formatNumber(summary?.totalLogisticCenters)}
              hint={`${formatNumber(summary?.activeLogisticCenters)} ativos`}
              tone="indigo"
              loading={loading}
            />
            <StatCard
              icon={MapPin}
              label="Cidades cadastradas"
              value={formatNumber(summary?.totalCities)}
              hint={`${formatNumber(summary?.activeCities)} ativas`}
              tone="violet"
              loading={loading}
            />
            <StatCard
              icon={Package}
              label="Materiais ativos"
              value={formatNumber(summary?.activeMaterials)}
              hint="Disponíveis na contagem"
              tone="green"
              loading={loading}
            />
          </section>

          <div className="dashboard-columns">
            <section className="card latest-card">
              <div className="card__header">
                <div>
                  <h2>Últimas contagens registradas</h2>
                  <p>Os registros mais recentes lançados no sistema.</p>
                </div>
                <Link to="/historico" className="btn btn--ghost btn--sm">
                  Ver histórico
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </div>

              {loading ? (
                <div className="skeleton-list" aria-label="Carregando contagens">
                  {[1, 2, 3].map((item) => (
                    <div className="skeleton skeleton--row" key={item} />
                  ))}
                </div>
              ) : latest.length === 0 ? (
                <EmptyState
                  compact
                  icon={ClipboardList}
                  title="Nenhuma contagem registrada"
                  description="A primeira contagem aparecerá aqui assim que for enviada."
                  action={
                    <Link to="/contagem" className="btn btn--primary btn--sm">
                      Registrar primeira contagem
                    </Link>
                  }
                />
              ) : (
                <div className="table-wrap">
                  <table className="table responsive-table">
                    <thead>
                      <tr>
                        <th scope="col">Data</th>
                        <th scope="col">Localidade</th>
                        <th scope="col">Responsável</th>
                        <th scope="col">Registro</th>
                        <th scope="col" className="text-right">
                          Ação
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {latest.map((count) => (
                        <tr key={count.id}>
                          <td data-label="Data">
                            <strong>{formatDate(count.countDate)}</strong>
                          </td>
                          <td data-label="Localidade">
                            <div className="cell-stack">
                              <strong>{count.city.name}</strong>
                              <span>{count.logisticCenter.name}</span>
                            </div>
                          </td>
                          <td data-label="Responsável">{count.responsible}</td>
                          <td data-label="Registro">
                            <span className="muted">{formatDateTime(count.createdAt)}</span>
                          </td>
                          <td data-label="Ação" className="text-right">
                            <Link
                              to={`/historico/${count.id}`}
                              className="btn btn--secondary btn--xs"
                            >
                              Detalhes
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <aside className="dashboard-aside">
              <section className="card quick-card">
                <div className="card__header card__header--tight">
                  <div>
                    <h2>Acesso rápido</h2>
                    <p>Atalhos para as rotinas mais usadas.</p>
                  </div>
                </div>
                <div className="quick-links">
                  <Link to="/contagem" className="quick-link">
                    <span className="quick-link__icon quick-link__icon--blue">
                      <ClipboardPlus size={19} />
                    </span>
                    <span>
                      <strong>Nova contagem</strong>
                      <small>Registrar quantidades do dia</small>
                    </span>
                    <ArrowRight size={17} aria-hidden="true" />
                  </Link>
                  <Link to="/historico" className="quick-link">
                    <span className="quick-link__icon quick-link__icon--teal">
                      <History size={19} />
                    </span>
                    <span>
                      <strong>Histórico</strong>
                      <small>Consultar registros anteriores</small>
                    </span>
                    <ArrowRight size={17} aria-hidden="true" />
                  </Link>
                  {canViewReports ? (
                    <Link to="/relatorio" className="quick-link">
                      <span className="quick-link__icon quick-link__icon--violet">
                        <FileBarChart2 size={19} />
                      </span>
                      <span>
                        <strong>Relatório de histórico</strong>
                        <small>Consolidar e exportar em Excel</small>
                      </span>
                      <ArrowRight size={17} aria-hidden="true" />
                    </Link>
                  ) : null}
                  <Link to="/configuracoes" className="quick-link">
                    <span className="quick-link__icon quick-link__icon--gray">
                      <Settings size={19} />
                    </span>
                    <span>
                      <strong>Configurações</strong>
                      <small>Aparência e dados da conta</small>
                    </span>
                    <ArrowRight size={17} aria-hidden="true" />
                  </Link>
                </div>
              </section>

              {isAdmin ? (
                <section className="card admin-highlight">
                  <span className="admin-highlight__icon">
                    <ShieldCheck size={22} />
                  </span>
                  <div>
                    <Badge tone="info">Administrador</Badge>
                    <h2>Gerencie a estrutura do sistema</h2>
                    <p>
                      Materiais, regiões, centros logísticos, cidades e usuários em
                      um só lugar.
                    </p>
                    <Link to="/admin/materiais" className="btn btn--secondary btn--sm">
                      Abrir administração
                      <ArrowRight size={16} aria-hidden="true" />
                    </Link>
                  </div>
                </section>
              ) : null}
            </aside>
          </div>
        </>
      )}
    </div>
  );
}
