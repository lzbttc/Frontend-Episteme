import { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react'

const CHAVE_STORAGE = 'episteme_matricula_estado'

const MatriculaContext = createContext(null)

export function MatriculaProvider({ children }) {
  const [estadoLocal] = useState(() => {
    try {
      const salvo = sessionStorage.getItem(CHAVE_STORAGE)
      return salvo ? JSON.parse(salvo) : null
    } catch {
      return null
    }
  })

  const [periodoSelecionado, setPeriodoSelecionado] = useState(
    () => estadoLocal?.periodoSelecionado || '2026.2'
  )
  const [periodoInfo, setPeriodoInfo] = useState(
    () => estadoLocal?.periodoInfo || null
  )
  const [turmasSelecionadas, setTurmasSelecionadas] = useState(
    () => estadoLocal?.turmasSelecionadas || []
  )
  const [solicitacaoRecente, setSolicitacaoRecente] = useState(
    () => estadoLocal?.solicitacaoRecente || null
  )
  const [solicitacaoEmEdicao, setSolicitacaoEmEdicao] = useState(
    () => estadoLocal?.solicitacaoEmEdicao || null
  )

  // Sincroniza com sessionStorage
  useEffect(() => {
    try {
      sessionStorage.setItem(
        CHAVE_STORAGE,
        JSON.stringify({
          periodoSelecionado,
          periodoInfo,
          turmasSelecionadas,
          solicitacaoRecente,
          solicitacaoEmEdicao,
        })
      )
    } catch {
      // Ignora falhas de storage
    }
  }, [periodoSelecionado, periodoInfo, turmasSelecionadas, solicitacaoRecente, solicitacaoEmEdicao])

  const selecionarTurma = useCallback((turma) => {
    setTurmasSelecionadas((prev) => {
      if (prev.some((t) => t.id === turma.id)) return prev
      return [...prev, turma]
    })
  }, [])

  const desmarcarTurma = useCallback((turmaId) => {
    setTurmasSelecionadas((prev) => prev.filter((t) => t.id !== turmaId))
  }, [])

  const alternarTurma = useCallback((turma) => {
    setTurmasSelecionadas((prev) => {
      const existe = prev.some((t) => t.id === turma.id)
      if (existe) {
        return prev.filter((t) => t.id !== turma.id)
      }
      return [...prev, turma]
    })
  }, [])

  const estaSelecionada = useCallback(
    (turmaId) => turmasSelecionadas.some((t) => t.id === turmaId),
    [turmasSelecionadas]
  )

  const limparSelecao = useCallback(() => {
    setTurmasSelecionadas([])
  }, [])

  const iniciarEdicao = useCallback((solicitacao, turmasDisponiveis = []) => {
    if (!solicitacao) return
    setSolicitacaoEmEdicao(solicitacao)
    if (solicitacao.periodo_letivo) {
      setPeriodoSelecionado(solicitacao.periodo_letivo)
    }

    const ids = Array.isArray(solicitacao.turmas_ids)
      ? solicitacao.turmas_ids.map(String)
      : []

    if (ids.length > 0 && Array.isArray(turmasDisponiveis) && turmasDisponiveis.length > 0) {
      const turmasCorrespondentes = turmasDisponiveis.filter((t) => ids.includes(String(t.id)))
      const idsEncontrados = new Set(turmasCorrespondentes.map((t) => String(t.id)))
      const turmasFaltantes = ids
        .filter((id) => !idsEncontrados.has(id))
        .map((id) => ({
          id,
          nome: `Turma (${id.slice(0, 8)})`,
          disciplina: 'Disciplina Selecionada',
          codigo: 'MAT',
          carga_horaria: 60,
        }))

      setTurmasSelecionadas([...turmasCorrespondentes, ...turmasFaltantes])
    }
  }, [])

  const cancelarEdicao = useCallback(() => {
    setSolicitacaoEmEdicao(null)
    setTurmasSelecionadas([])
  }, [])

  const finalizarEdicao = useCallback((solicitacaoAtualizada) => {
    setSolicitacaoEmEdicao(null)
    if (solicitacaoAtualizada) {
      setSolicitacaoRecente(solicitacaoAtualizada)
    }
  }, [])

  // Carga horária total (padrão de 60h por turma conforme o protótipo, ou carga horária específica)
  const cargaHorariaTotal = useMemo(() => {
    return turmasSelecionadas.reduce((total, t) => {
      const ch = Number(t.carga_horaria) || 60
      return total + ch
    }, 0)
  }, [turmasSelecionadas])

  const valor = useMemo(
    () => ({
      periodoSelecionado,
      setPeriodoSelecionado,
      periodoInfo,
      setPeriodoInfo,
      turmasSelecionadas,
      setTurmasSelecionadas,
      selecionarTurma,
      desmarcarTurma,
      alternarTurma,
      estaSelecionada,
      limparSelecao,
      cargaHorariaTotal,
      quantidadeTurmas: turmasSelecionadas.length,
      solicitacaoRecente,
      setSolicitacaoRecente,
      solicitacaoEmEdicao,
      setSolicitacaoEmEdicao,
      modoEdicao: Boolean(solicitacaoEmEdicao),
      iniciarEdicao,
      cancelarEdicao,
      finalizarEdicao,
    }),
    [
      periodoSelecionado,
      periodoInfo,
      turmasSelecionadas,
      selecionarTurma,
      desmarcarTurma,
      alternarTurma,
      estaSelecionada,
      limparSelecao,
      cargaHorariaTotal,
      solicitacaoRecente,
      solicitacaoEmEdicao,
      iniciarEdicao,
      cancelarEdicao,
      finalizarEdicao,
    ]
  )

  return (
    <MatriculaContext.Provider value={valor}>
      {children}
    </MatriculaContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useMatricula() {
  const contexto = useContext(MatriculaContext)
  if (!contexto) {
    throw new Error('useMatricula deve ser utilizado dentro de um MatriculaProvider')
  }
  return contexto
}
