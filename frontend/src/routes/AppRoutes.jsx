import { Route, Routes } from 'react-router-dom';
import ProtectedRoute from './ProtectedRoute.jsx';
import AdminRoute from './AdminRoute.jsx';
import ReportRoute from './ReportRoute.jsx';
import AppLayout from '../layouts/AppLayout.jsx';
import LoginPage from '../pages/Login/index.jsx';
import DashboardPage from '../pages/Dashboard/index.jsx';
import ContagemPage from '../pages/Contagem/index.jsx';
import HistoricoPage from '../pages/Historico/index.jsx';
import HistoricoDetalhePage from '../pages/Historico/Detalhe.jsx';
import RelatorioHistoricoPage from '../pages/RelatorioHistorico/index.jsx';
import MateriaisPage from '../pages/Administracao/Materiais.jsx';
import EstruturaPage from '../pages/Administracao/Estrutura.jsx';
import CidadesPage from '../pages/Administracao/Cidades.jsx';
import UsuariosPage from '../pages/Administracao/Usuarios.jsx';
import ConfiguracoesPage from '../pages/Administracao/Configuracoes.jsx';
import NotFound from '../pages/NotFound.jsx';

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route index element={<DashboardPage />} />
          <Route path="contagem" element={<ContagemPage />} />
          <Route path="historico" element={<HistoricoPage />} />
          <Route path="historico/:id" element={<HistoricoDetalhePage />} />
          <Route element={<ReportRoute />}>
            <Route path="relatorio" element={<RelatorioHistoricoPage />} />
          </Route>
          <Route path="configuracoes" element={<ConfiguracoesPage />} />

          <Route element={<AdminRoute />}>
            <Route path="admin/materiais" element={<MateriaisPage />} />
            <Route path="admin/estrutura" element={<EstruturaPage />} />
            <Route path="admin/cidades" element={<CidadesPage />} />
            <Route path="admin/usuarios" element={<UsuariosPage />} />
          </Route>

          <Route path="*" element={<NotFound />} />
        </Route>
      </Route>
    </Routes>
  );
}
