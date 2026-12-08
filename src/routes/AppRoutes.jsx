import { Navigate, Outlet, Route, Routes } from 'react-router-dom'
import MainLayout from '../layouts/MainLayout/MainLayout'
import ProtectedRoute from './ProtectedRoute'
import AdminRoute from './AdminRoute'
import StudentRoute from './StudentRoute'
import ProfessorRoute from './ProfessorRoute'
import { useAuth } from '../hooks/useAuth'
import ScrollToTop from '../components/ScrollToTop/ScrollToTop'

import Login from '../pages/Login/Login'
import PaginaInicial from '../pages/PaginaInicial/PaginaInicial'
import PainelCoordenacao from '../pages/PainelCoordenacao/PainelCoordenacao'
import PainelDocente from '../pages/PainelDocente/PainelDocente'
import TurmaVirtual from '../pages/TurmaVirtual/TurmaVirtual'
import MinhasDisciplinas from '../pages/MinhasDisciplinas/MinhasDisciplinas'
import GradeHorarios from '../pages/GradeHorarios/GradeHorarios'
import ProximosCompromissos from '../pages/ProximosCompromissos/ProximosCompromissos'
import NoticiasEstudante from '../pages/NoticiasEstudante/NoticiasEstudante'
import GerenciamentoTurmas from '../pages/GerenciamentoTurmas/GerenciamentoTurmas'
import NotificacoesEstudante from '../pages/NotificacoesEstudante/NotificacoesEstudante'
import CentralAjuda from '../pages/CentralAjuda/CentralAjuda'
import PoliticaPrivacidade from '../pages/Legal/PoliticaPrivacidade'
import TermosUso from '../pages/Legal/TermosUso'
import DesempenhoAcademico from '../pages/DesempenhoAcademico/DesempenhoAcademico'
import DocumentosAcademicos from '../pages/DocumentosAcademicos/DocumentosAcademicos'
import CalendarioAcademico from '../pages/CalendarioAcademico/CalendarioAcademico'
import NotFound from '../pages/NotFound/NotFound'
import MeuPerfil from '../pages/MeuPerfil/MeuPerfil'
import { MatriculaProvider } from '../pages/Matricula/context/MatriculaContext'
import SelecaoTurmas from '../pages/Matricula/SelecaoTurmas'
import RevisaoSolicitacao from '../pages/Matricula/RevisaoSolicitacao'
import ComprovanteSolicitacao from '../pages/Matricula/ComprovanteSolicitacao'
import MinhasSolicitacoes from '../pages/Matricula/MinhasSolicitacoes'

import { PATHS } from './paths'

function HomeRoute() {
  const { eAdmin, eProfessor } = useAuth()
  if (eAdmin) return <PainelCoordenacao />
  if (eProfessor) return <PainelDocente />
  return <PaginaInicial />
}

function TurmasRoute() {
  const { eAdmin } = useAuth()
  if (eAdmin) {
    return <Navigate to={`${PATHS.inicio}?aba=turmas`} replace />
  }
  return <GerenciamentoTurmas />
}

function MatriculaLayout() {
  return (
    <MatriculaProvider>
      <Outlet />
    </MatriculaProvider>
  )
}

function AppRoutes() {
  return (
    <>
      <ScrollToTop />

      <Routes>
        <Route
          path="/"
          element={<Navigate to={PATHS.login} replace />}
        />

        {/* Página sem layout: o Login possui header e footer próprios */}
        <Route path={PATHS.login} element={<Login />} />

        {/* Páginas internas protegidas por autenticação */}
        <Route
          element={
            <ProtectedRoute>
              <MainLayout />
            </ProtectedRoute>
          }
        >
          <Route path={PATHS.inicio} element={<HomeRoute />} />
          <Route
            path={PATHS.noticias}
            element={
              <StudentRoute>
                <NoticiasEstudante />
              </StudentRoute>
            }
          />
          <Route
            path={PATHS.minhasDisciplinas}
            element={
              <StudentRoute>
                <MinhasDisciplinas />
              </StudentRoute>
            }
          />
          <Route
            path={PATHS.gradeHorarios}
            element={<GradeHorarios />}
          />
          <Route
            path={PATHS.proximosCompromissos}
            element={
              <StudentRoute>
                <ProximosCompromissos />
              </StudentRoute>
            }
          />

          {/* Turma Virtual */}
          <Route
            path="/turma-virtual"
            element={<TurmaVirtual />}
          />

          <Route
            path="/turma-virtual/:disciplinaId"
            element={<TurmaVirtual />}
          />

          {/* Rotas legadas da Coordenação redirecionadas para o Painel unificado */}
          <Route
            path={PATHS.gerenciamentoNoticias}
            element={
              <AdminRoute>
                <Navigate to={`${PATHS.inicio}?aba=noticias`} replace />
              </AdminRoute>
            }
          />

          <Route
            path={PATHS.gerenciamentoAlunos}
            element={
              <AdminRoute>
                <Navigate to={`${PATHS.inicio}?aba=alunos`} replace />
              </AdminRoute>
            }
          />

          {/* Gerenciamento de Turmas (Admin redireciona para aba; Professor mantém Minhas Turmas) */}
          <Route
            path={PATHS.gerenciamentoTurmas}
            element={
              <ProfessorRoute>
                <TurmasRoute />
              </ProfessorRoute>
            }
          />

          {/* Central de Ajuda */}
          <Route
            path={PATHS.ajuda}
            element={<CentralAjuda />}
          />

          {/* Menu de Notificações */}
          <Route
            path={PATHS.notificacoes}
            element={
              <StudentRoute>
                <NotificacoesEstudante />
              </StudentRoute>
            }
          />

          {/* Meu Perfil */}
          <Route
            path={PATHS.meuPerfil}
            element={<MeuPerfil />}
          />

          {/* Desempenho Acadêmico (SA-83) */}
          <Route
            path={PATHS.desempenho}
            element={
              <StudentRoute>
                <DesempenhoAcademico />
              </StudentRoute>
            }
          />

          {/* Documentos Acadêmicos (SA-86) */}
          <Route
            path={PATHS.documentos}
            element={
              <StudentRoute>
                <DocumentosAcademicos />
              </StudentRoute>
            }
          />

          {/* Calendário Acadêmico (SA-26) */}
          <Route
            path={PATHS.calendario}
            element={<CalendarioAcademico />}
          />

          {/* Cadastro de Professores redirecionado para o Painel unificado (SA-29) */}
          <Route
            path={PATHS.gerenciamentoProfessores}
            element={
              <AdminRoute>
                <Navigate to={`${PATHS.inicio}?aba=professores`} replace />
              </AdminRoute>
            }
          />

          {/* Módulo de Solicitação de Matrícula */}
          <Route
            element={
              <StudentRoute>
                <MatriculaLayout />
              </StudentRoute>
            }
          >
            <Route path={PATHS.matricula} element={<SelecaoTurmas />} />
            <Route path={PATHS.matriculaRevisao} element={<RevisaoSolicitacao />} />
            <Route path="/matricula/comprovante" element={<ComprovanteSolicitacao />} />
            <Route path={PATHS.matriculaComprovante} element={<ComprovanteSolicitacao />} />
            <Route path={PATHS.matriculaSolicitacoes} element={<MinhasSolicitacoes />} />
          </Route>

          {/* Redirecionamento da rota alternativa */}
          <Route
            path="/central-de-ajuda"
            element={
              <Navigate to={PATHS.ajuda} replace />
            }
          />
        </Route>

        {/* Páginas legais públicas (acessíveis logado ou deslogado) */}
        <Route path={PATHS.politicaPrivacidade} element={<PoliticaPrivacidade />} />
        <Route path={PATHS.termosUso} element={<TermosUso />} />

        {/* Rota para páginas inexistentes */}
        <Route
          path="*"
          element={<NotFound />}
        />
      </Routes>
    </>
  )
}

export default AppRoutes
