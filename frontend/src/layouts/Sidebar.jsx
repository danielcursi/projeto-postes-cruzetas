import { NavLink } from 'react-router-dom';
import {
  ClipboardPlus,
  FileBarChart2,
  History,
  LayoutDashboard,
  LogOut,
  MapPin,
  Network,
  Package,
  Settings,
  Users,
  X,
} from 'lucide-react';
import Brand from '../components/Brand.jsx';
import { useAuth } from '../contexts/AuthContext.jsx';
import { getInitials, roleLabel } from '../utils/format.js';

const mainLinks = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/contagem', label: 'Nova contagem', icon: ClipboardPlus },
  { to: '/historico', label: 'Histórico de contagens', icon: History },
  { to: '/relatorio', label: 'Relatório de histórico', icon: FileBarChart2, permission: 'reports' },
];

const adminLinks = [
  { to: '/admin/materiais', label: 'Materiais', icon: Package },
  { to: '/admin/estrutura', label: 'Regiões e centros', icon: Network },
  { to: '/admin/cidades', label: 'Cidades', icon: MapPin },
  { to: '/admin/usuarios', label: 'Usuários', icon: Users },
];

function NavItem({ item, onNavigate }) {
  const Icon = item.icon;
  return (
    <NavLink
      to={item.to}
      end={item.end}
      className={({ isActive }) => `sidebar-link ${isActive ? 'is-active' : ''}`}
      onClick={onNavigate}
    >
      <Icon size={19} aria-hidden="true" />
      <span>{item.label}</span>
    </NavLink>
  );
}

export default function Sidebar({ open, onClose, onLogout }) {
  const { user, isAdmin, canViewReports } = useAuth();

  const visibleMain = mainLinks.filter(
    (item) => item.permission !== 'reports' || canViewReports,
  );

  return (
    <aside className={`sidebar ${open ? 'sidebar--open' : ''}`} aria-label="Menu principal">
      <div className="sidebar__top">
        <Brand light />
        <button
          type="button"
          className="sidebar__close"
          onClick={onClose}
          aria-label="Fechar menu"
        >
          <X size={20} />
        </button>
      </div>

      <nav className="sidebar__nav">
        <span className="sidebar__section-label">Principal</span>
        {visibleMain.map((item) => (
          <NavItem key={item.to} item={item} onNavigate={onClose} />
        ))}

        {isAdmin ? (
          <>
            <span className="sidebar__section-label">Administração</span>
            {adminLinks.map((item) => (
              <NavItem key={item.to} item={item} onNavigate={onClose} />
            ))}
          </>
        ) : null}

        <span className="sidebar__section-label">Sistema</span>
        <NavItem
          item={{ to: '/configuracoes', label: 'Configurações', icon: Settings }}
          onNavigate={onClose}
        />
      </nav>

      <div className="sidebar__footer">
        <div className="sidebar-user">
          <span className="avatar avatar--dark">{getInitials(user?.name)}</span>
          <div className="sidebar-user__text">
            <strong>{user?.name}</strong>
            <span>{roleLabel(user?.role)}</span>
          </div>
          <button
            type="button"
            className="sidebar-user__logout"
            onClick={onLogout}
            aria-label="Sair do sistema"
            title="Sair"
          >
            <LogOut size={18} />
          </button>
        </div>
        <p className="sidebar__version">Controle de Postes e Cruzetas · v1.0</p>
      </div>
    </aside>
  );
}
