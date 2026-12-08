import { useState, useEffect, useCallback, useMemo } from 'react'
import { NotificacoesContext } from './NotificacoesContext'
import { useAuth } from '../hooks/useAuth'
import {
  listarTodasNoticiasEstudante,
  getPendencias,
} from '../services/alunoService'
import { parseParaTimestamp } from '../services/comunicadoService'

const STORAGE_KEY = 'notificacoes_lidas'
const TRES_DIAS_MS = 3 * 24 * 60 * 60 * 1000
const SETE_DIAS_MS = 7 * 24 * 60 * 60 * 1000

const FORMATO_TIPO = {
  leitura: 'Leitura',
  exercicio: 'Lista de Exercícios',
  trabalho: 'Trabalho',
  avaliacao: 'Avaliação',
}

const MESES_ABREVIADOS = [
  'JAN',
  'FEV',
  'MAR',
  'ABR',
  'MAI',
  'JUN',
  'JUL',
  'AGO',
  'SET',
  'OUT',
  'NOV',
  'DEZ',
]

function extrairDiaMes(dataValor) {
  if (!dataValor) {
    const hoje = new Date()
    return {
      dia: String(hoje.getDate()).padStart(2, '0'),
      mes: MESES_ABREVIADOS[hoje.getMonth()],
    }
  }
  const t = parseParaTimestamp(dataValor)
  const d = t ? new Date(t) : new Date(dataValor)
  if (Number.isNaN(d.getTime())) {
    const hoje = new Date()
    return {
      dia: String(hoje.getDate()).padStart(2, '0'),
      mes: MESES_ABREVIADOS[hoje.getMonth()],
    }
  }
  return {
    dia: String(d.getDate()).padStart(2, '0'),
    mes: MESES_ABREVIADOS[d.getMonth()],
  }
}

function isAlertaDePrazo(item, agoraMs) {
  if (item.situacao === 'vencida') return true
  if (!item.prazo) return false
  const prazoMs = new Date(item.prazo).getTime()
  if (Number.isNaN(prazoMs)) return false
  return prazoMs - agoraMs <= TRES_DIAS_MS
}

function lerLidasSalvas() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    return saved ? JSON.parse(saved) : []
  } catch {
    return []
  }
}

function processarNotificacoes(pendenciasRes, comunicadosRes) {
  const agoraMs = Date.now()
  const lidasSalvas = lerLidasSalvas()

  const pendencias =
    pendenciasRes.status === 'fulfilled'
      ? (pendenciasRes.value.pendencias || [])
          .filter((item) => isAlertaDePrazo(item, agoraMs))
          .map((item) => {
            const tipoLabel =
              FORMATO_TIPO[item.tipo] || item.tipo || 'Atividade'
            const isVencida = item.situacao === 'vencida'
            const situacaoLabel = isVencida ? 'Vencida' : 'Prazo próximo'
            const dataCriacao =
              item.enviado_em ||
              item.data_envio ||
              item.criado_em ||
              item.created_at ||
              item.data_criacao ||
              item.data ||
              new Date(agoraMs).toISOString()
            const { dia, mes } = extrairDiaMes(dataCriacao)

            return {
              id: `pendencia-${item.id}`,
              titulo: item.titulo,
              mensagem: `Atividade do tipo ${tipoLabel}.`,
              origem: item.disciplina || 'Disciplina',
              isDisciplina: true,
              situacao: item.situacao,
              situacaoLabel,
              data: dataCriacao,
              dateDay: dia,
              dateMonth: mes,
              temDataCriacaoApi: Boolean(
                item.enviado_em ||
                item.data_envio ||
                item.criado_em ||
                item.created_at ||
                item.data_criacao ||
                item.data
              ),
            }
          })
      : []

  const listaComunicadosRaw =
    comunicadosRes.status === 'fulfilled'
      ? comunicadosRes.value?.comunicados || comunicadosRes.value || []
      : []

  const comunicados = Array.isArray(listaComunicadosRaw)
    ? listaComunicadosRaw
        .filter((com) => {
          const comId = `comunicado-${com.id}`
          if (!lidasSalvas.includes(comId)) return true
          if (!com.publicado_em) return false
          const pubMs = new Date(com.publicado_em).getTime()
          return !Number.isNaN(pubMs) && agoraMs - pubMs <= SETE_DIAS_MS
        })
        .map((com) => {
          const dataCriacao =
            com.enviado_em ||
            com.data_envio ||
            com.criado_em ||
            com.created_at ||
            com.publicado_em ||
            com.inicio_em ||
            com.data ||
            new Date(agoraMs).toISOString()
          const { dia, mes } = extrairDiaMes(dataCriacao)

          return {
            id: `comunicado-${com.id}`,
            titulo: com.title,
            mensagem: com.summary || '',
            origem: 'Institucional',
            isDisciplina: false,
            situacao: null,
            situacaoLabel: null,
            data: dataCriacao,
            dateDay: com.dateDay || dia,
            dateMonth: com.dateMonth || mes,
            temDataCriacaoApi: Boolean(
              com.enviado_em ||
              com.data_envio ||
              com.criado_em ||
              com.created_at ||
              com.publicado_em ||
              com.data
            ),
          }
        })
    : []

  return [...pendencias, ...comunicados].sort(
    (a, b) => new Date(b.data) - new Date(a.data)
  )
}

/**
 * Provedor do estado global de notificações (avisos e prazos).
 * Gerencia a contagem de itens não lidos, persistência no localStorage
 * e sincronização com o Header e a página de notificações.
 */
export function NotificacoesProvider({ children }) {
  const { token, eAdmin, eProfessor } = useAuth()
  const ehEstudante = Boolean(token) && !eAdmin && !eProfessor
  const [notificacoes, setNotificacoes] = useState([])
  const [loading, setLoading] = useState(Boolean(token))
  const [error, setError] = useState(null)
  const [lidas, setLidas] = useState(lerLidasSalvas)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(lidas))
    } catch {
      // Ignora erro de gravação em storage restrito
    }
  }, [lidas])

  useEffect(() => {
    function handleStorage(e) {
      if (e.key === STORAGE_KEY) {
        setLidas(lerLidasSalvas())
      }
    }
    window.addEventListener('storage', handleStorage)
    return () => window.removeEventListener('storage', handleStorage)
  }, [])

  const carregarNotificacoes = useCallback(async () => {
    if (!token) {
      setNotificacoes([])
      setLoading(false)
      return
    }

    try {
      const resultados = await Promise.allSettled([
        ehEstudante ? getPendencias() : Promise.resolve({ pendencias: [] }),
        listarTodasNoticiasEstudante(),
      ])
      const todas = processarNotificacoes(resultados[0], resultados[1])
      setNotificacoes(todas)
      setLoading(false)
    } catch {
      setError('Não foi possível carregar as notificações e pendências.')
      setLoading(false)
    }
  }, [token, ehEstudante])

  useEffect(() => {
    let ativo = true

    if (!token) {
      return undefined
    }

    Promise.allSettled([
      ehEstudante ? getPendencias() : Promise.resolve({ pendencias: [] }),
      listarTodasNoticiasEstudante(),
    ])
      .then(([pendenciasRes, comunicadosRes]) => {
        if (!ativo) return
        const todas = processarNotificacoes(pendenciasRes, comunicadosRes)
        setNotificacoes(todas)
        setLoading(false)
      })
      .catch(() => {
        if (ativo) {
          setError('Não foi possível carregar as notificações e pendências.')
          setLoading(false)
        }
      })

    return () => {
      ativo = false
    }
  }, [token, ehEstudante])

  const toggleMarcarComoLida = useCallback((id) => {
    setLidas((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    )
  }, [])

  const marcarTodasComoLidas = useCallback(() => {
    setLidas((prev) => {
      const novosIds = notificacoes.map((n) => n.id)
      return Array.from(new Set([...prev, ...novosIds]))
    })
  }, [notificacoes])

  const naoLidasCount = useMemo(
    () => notificacoes.filter((n) => !lidas.includes(n.id)).length,
    [notificacoes, lidas]
  )

  const pendenciasCount = useMemo(
    () => notificacoes.filter((n) => n.isDisciplina).length,
    [notificacoes]
  )

  const comunicadosCount = useMemo(
    () => notificacoes.filter((n) => !n.isDisciplina).length,
    [notificacoes]
  )

  const value = useMemo(
    () => ({
      notificacoes,
      lidas,
      loading,
      error,
      naoLidasCount,
      temNaoLidas: naoLidasCount > 0,
      pendenciasCount,
      comunicadosCount,
      carregarNotificacoes,
      toggleMarcarComoLida,
      marcarTodasComoLidas,
    }),
    [
      notificacoes,
      lidas,
      loading,
      error,
      naoLidasCount,
      pendenciasCount,
      comunicadosCount,
      carregarNotificacoes,
      toggleMarcarComoLida,
      marcarTodasComoLidas,
    ]
  )

  return (
    <NotificacoesContext.Provider value={value}>
      {children}
    </NotificacoesContext.Provider>
  )
}

export default NotificacoesProvider
