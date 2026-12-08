import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { PATHS } from './paths'

/**
 * Rota protegida para perfis não-administrativos (Aluno e Professor).
 * Redireciona administradores para o Painel da Coordenação em PATHS.inicio.
 */
export function StudentRoute({ children }) {
  const { token, eAdmin } = useAuth()
  const location = useLocation()

  if (!token) {
    return <Navigate to={PATHS.login} state={{ from: location }} replace />
  }

  if (eAdmin) {
    return <Navigate to={PATHS.inicio} replace />
  }

  return children ? children : <Outlet />
}

export default StudentRoute
