import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { PATHS } from './paths'

/**
 * Rota protegida para perfis docentes (Professor) e administrativos (Coordenação).
 * Redireciona alunos para a Home do estudante (PATHS.inicio).
 */
export function ProfessorRoute({ children }) {
  const { token, eAdmin, eProfessor } = useAuth()
  const location = useLocation()

  if (!token) {
    return <Navigate to={PATHS.login} state={{ from: location }} replace />
  }

  if (!eProfessor && !eAdmin) {
    return <Navigate to={PATHS.inicio} replace />
  }

  return children ? children : <Outlet />
}

export default ProfessorRoute
