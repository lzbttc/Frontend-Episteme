import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { PATHS } from './paths'

/**
 * Rota protegida exclusiva para estudantes (Aluno).
 * Redireciona administradores e professores para sua visão inicial em PATHS.inicio.
 */
export function StudentRoute({ children }) {
  const { token, eAdmin, eProfessor } = useAuth()
  const location = useLocation()

  if (!token) {
    return <Navigate to={PATHS.login} state={{ from: location }} replace />
  }

  if (eAdmin || eProfessor) {
    return <Navigate to={PATHS.inicio} replace />
  }

  return children ? children : <Outlet />
}

export default StudentRoute
