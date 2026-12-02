import { LogOut, Menu } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import ThemeToggle from '../components/ThemeToggle.jsx';
import { useAuth } from '../contexts/AuthContext.jsx';
import { getInitials, roleLabel } from '../utils/format.js';

function currentTitle(pathname) {
  if (pathname === '/') return 'Dashboard';
  if (pathname.startsWith('/contagem')) return 'Nova contagem';
  if (pathname.startsWith('/historico/')) return 'Detalhes da contagem';
  if (pathname.startsWith('/historico')) return 'Histórico de contagens';
  if (pathname.startsWith('/relatorio')) return 'Relatório de histórico';
  if (pathname.startsWith('/admin/materiais')) return 'Materiais';
  if (pathname.startsWith('/admin/estrutura')) return 'Regiões e centros logísticos';
  if (pathname.startsWith('/admin/cidades')) return 'Cidades';
  if (pathname.startsWith('/admin/usuarios')) return 'Usuários';
  if (pathname.startsWith('/configuracoes')) return 'Configurações';
  return 'Sistema';
}

export default function Topbar({ onOpenMenu, onLogout }) {
  const { user } = useAuth();
  const location = useLocation();

  return (
    <header className="topbar">
      <div className="topbar__left">
        <button
          type="button"
          className="icon-btn topbar__menu"
          onClick={onOpenMenu}
          aria-label="Abrir menu"
        >
          <Menu size={22} />
        </button>
        <div className="topbar__title">
          <span>Controle de Postes e Cruzetas</span>
          <strong>{currentTitle(location.pathname)}</strong>
        </div>
      </div>

      <div className="topbar__actions">
        <ThemeToggle compact />
        <div className="topbar__divider" aria-hidden="true" />
        <div className="topbar-user">
          <span className="avatar">{getInitials(user?.name)}</span>
          <div className="topbar-user__text">
            <strong>{user?.name}</strong>
            <span>{roleLabel(user?.role)}</span>
          </div>
        </div>
        <button
          type="button"
          className="icon-btn"
          onClick={onLogout}
          aria-label="Sair do sistema"
          title="Sair"
        >
          <LogOut size={19} />
        </button>
      </div>
    </header>
  );
}
