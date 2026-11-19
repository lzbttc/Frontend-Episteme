import { AuthProvider } from './context/AuthProvider'
import { NotificacoesProvider } from './context/NotificacoesProvider'
import AppRoutes from './routes/AppRoutes'

function App() {
  return (
    <AuthProvider>
      <NotificacoesProvider>
        <AppRoutes />
      </NotificacoesProvider>
    </AuthProvider>
  )
}

export default App
