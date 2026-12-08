import { useContext } from 'react'
import { NotificacoesContext } from '../context/NotificacoesContext'

/**
 * Hook para acessar o contexto de notificações acadêmicas e avisos.
 *
 * @returns {{
 *   notificacoes: Array,
 *   lidas: Array<string>,
 *   loading: boolean,
 *   error: string | null,
 *   naoLidasCount: number,
 *   temNaoLidas: boolean,
 *   pendenciasCount: number,
 *   comunicadosCount: number,
 *   carregarNotificacoes: Function,
 *   toggleMarcarComoLida: Function,
 *   marcarTodasComoLidas: Function,
 * }}
 */
export function useNotificacoes() {
  const context = useContext(NotificacoesContext)
  if (!context) {
    throw new Error(
      'useNotificacoes deve ser utilizado dentro de um NotificacoesProvider'
    )
  }
  return context
}

export default useNotificacoes
