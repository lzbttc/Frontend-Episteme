import { useState, useEffect, useMemo, useCallback, useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { PATHS, matriculaComprovantePath } from '../../routes/paths'
import { usePageTitle } from '../../hooks/usePageTitle'
import { useMatricula } from './context/MatriculaContext'
import {
  obterPeriodosMatricula,
  obterTurmasDisponiveis,
  obterMinhasSolicitacoes,
} from '../../services/matriculaService'
import MatriculaStepper from './components/MatriculaStepper'
import CardTurmaOfertada from './components/CardTurmaOfertada'
import CardResumoSolicitacao from './components/CardResumoSolicitacao'
import Button from '../../components/Button/Button'
import {
  ChevronDownIcon,
  ChevronRightSmallIcon,
  SearchIcon,
  EditIcon,
  FileTextIcon,
  CalendarIcon,
} from '../../components/icons'
import { TURMAS_DEMONSTRACAO } from './mocks/turmasMock'
import './SelecaoTurmas.css'

const DIAS_OPCOES = ['Todos', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta']

function formatarSituacao(situacao) {
  if (!situacao) return 'Pendente'
  const str = String(situacao).trim()
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase()
}

function formatarDatasPeriodo(periodo) {
  if (!periodo) return '01/10 a 15/12/2026'
  if (periodo.data_inicial && periodo.data_final) {
    try {
      const dIni = new Date(periodo.data_inicial)
      const dFim = new Date(periodo.data_final)
      const diaIni = String(dIni.getDate()).padStart(2, '0')
      const mesIni = String(dIni.getMonth() + 1).padStart(2, '0')
      const diaFim = String(dFim.getDate()).padStart(2, '0')
      const mesFim = String(dFim.getMonth() + 1).padStart(2, '0')
      const anoFim = dFim.getFullYear()
      return `${diaIni}/${mesIni} a ${diaFim}/${mesFim}/${anoFim}`
    } catch {
      return '01/10 a 15/12/2026'
    }
  }
  return '01/10 a 15/12/2026'
}

function formatarDataEnvio(dataIso) {
  if (!dataIso) return ''
  try {
    const data = new Date(dataIso)
    const dia = String(data.getDate()).padStart(2, '0')
    const mes = String(data.getMonth() + 1).padStart(2, '0')
    const ano = data.getFullYear()
    const hora = String(data.getHours()).padStart(2, '0')
    const min = String(data.getMinutes()).padStart(2, '0')
    return `${dia}/${mes}/${ano} · ${hora}:${min}`
  } catch {
    return dataIso
  }
}

export default function SelecaoTurmas() {
  usePageTitle('Solicitação de Matrícula')
  const navigate = useNavigate()

  const {
    periodoSelecionado,
    setPeriodoSelecionado,
    periodoInfo,
    setPeriodoInfo,
    turmasSelecionadas,
    alternarTurma,
    estaSelecionada,
    cargaHorariaTotal,
    solicitacaoRecente,
    solicitacaoEmEdicao,
    modoEdicao,
    iniciarEdicao,
    cancelarEdicao,
  } = useMatricula()

  // Estados locais
  const [periodos, setPeriodos] = useState([])
  const [turmas, setTurmas] = useState([])
  const [loading, setLoading] = useState(true)
  const [erro, setErro] = useState(null)

  // Solicitação existente para o período selecionado
  const [solicitacaoExistente, setSolicitacaoExistente] = useState(null)
  const [carregandoSolicitacao, setCarregandoSolicitacao] = useState(true)

  // Filtros
  const [filtroAberto, setFiltroAberto] = useState(false)
  const [buscaTexto, setBuscaTexto] = useState('')
  const [filtroDia, setFiltroDia] = useState('Todos')
  const [filtroHorarioInicio, setFiltroHorarioInicio] = useState('')
  const [filtroHorarioFim, setFiltroHorarioFim] = useState('')
  const [dropdownPeriodoAberto, setDropdownPeriodoAberto] = useState(false)
  const dropdownPeriodoRef = useRef(null)

  // Fecha o dropdown de período letivo ao clicar fora
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownPeriodoRef.current && !dropdownPeriodoRef.current.contains(event.target)) {
        setDropdownPeriodoAberto(false)
      }
    }
    if (dropdownPeriodoAberto) {
      document.addEventListener('mousedown', handleClickOutside)
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [dropdownPeriodoAberto])

  // 1. Carrega os períodos de matrícula
  useEffect(() => {
    let ativo = true
    async function carregarPeriodos() {
      try {
        const lista = await obterPeriodosMatricula()
        if (!ativo) return

        if (Array.isArray(lista) && lista.length > 0) {
          setPeriodos(lista)
          const aberto = lista.find((p) => p.status === 'aberto') || lista[0]
          if (aberto && !periodoSelecionado) {
            setPeriodoSelecionado(aberto.periodo_letivo)
            setPeriodoInfo(aberto)
          }
        } else {
          const mockPeriodo = {
            periodo_letivo: '2026.2',
            status: 'aberto',
            data_inicial: '2026-11-10T00:00:00Z',
            data_final: '2026-11-25T23:59:59Z',
          }
          setPeriodos([mockPeriodo])
          setPeriodoInfo(mockPeriodo)
        }
      } catch {
        if (!ativo) return
        const mockPeriodo = {
          periodo_letivo: '2026.2',
          status: 'aberto',
          data_inicial: '2026-11-10T00:00:00Z',
          data_final: '2026-11-25T23:59:59Z',
        }
        setPeriodos([mockPeriodo])
        setPeriodoInfo(mockPeriodo)
      }
    }
    carregarPeriodos()
    return () => {
      ativo = false
    }
  }, [periodoSelecionado, setPeriodoSelecionado, setPeriodoInfo])

  // 2. Carrega as turmas disponíveis para o período selecionado
  const carregarTurmas = useCallback(async () => {
    if (!periodoSelecionado) return
    setLoading(true)
    setErro(null)

    try {
      const filtrosApi = {}
      if (buscaTexto.trim()) filtrosApi.disciplina = buscaTexto.trim()
      if (filtroDia && filtroDia !== 'Todos') filtrosApi.dia_semana = filtroDia
      if (filtroHorarioInicio) filtrosApi.horario_inicio = filtroHorarioInicio
      if (filtroHorarioFim) filtrosApi.horario_fim = filtroHorarioFim

      const resposta = await obterTurmasDisponiveis(periodoSelecionado, filtrosApi)
      if (Array.isArray(resposta?.turmas) && resposta.turmas.length > 0) {
        setTurmas(resposta.turmas)
      } else {
        setTurmas(TURMAS_DEMONSTRACAO)
      }
    } catch {
      setTurmas(TURMAS_DEMONSTRACAO)
    } finally {
      setLoading(false)
    }
  }, [periodoSelecionado, buscaTexto, filtroDia, filtroHorarioInicio, filtroHorarioFim])

  useEffect(() => {
    let ativo = true
    Promise.resolve().then(() => {
      if (ativo) carregarTurmas()
    })
    return () => {
      ativo = false
    }
  }, [carregarTurmas])

  // 3. Consulta se já existe uma solicitação enviada para o período selecionado
  useEffect(() => {
    let ativo = true
    Promise.resolve()
      .then(() => {
        if (!ativo) return null
        setCarregandoSolicitacao(true)
        return obterMinhasSolicitacoes({ periodo_letivo: periodoSelecionado })
      })
      .then((lista) => {
        if (!ativo || lista === null) return
        const encontrada = Array.isArray(lista)
          ? lista.find(
              (s) =>
                s.periodo_letivo === periodoSelecionado &&
                (s.situacao || '').toLowerCase() !== 'cancelada'
            )
          : null

        if (encontrada) {
          setSolicitacaoExistente(encontrada)
        } else if (
          solicitacaoRecente &&
          solicitacaoRecente.periodo_letivo === periodoSelecionado &&
          (solicitacaoRecente.situacao || '').toLowerCase() !== 'cancelada'
        ) {
          setSolicitacaoExistente(solicitacaoRecente)
        } else {
          setSolicitacaoExistente(null)
        }
      })
      .catch(() => {
        if (!ativo) return
        if (
          solicitacaoRecente &&
          solicitacaoRecente.periodo_letivo === periodoSelecionado &&
          (solicitacaoRecente.situacao || '').toLowerCase() !== 'cancelada'
        ) {
          setSolicitacaoExistente(solicitacaoRecente)
        } else {
          setSolicitacaoExistente(null)
        }
      })
      .finally(() => {
        if (ativo) setCarregandoSolicitacao(false)
      })

    return () => {
      ativo = false
    }
  }, [periodoSelecionado, solicitacaoRecente])

  // Turmas da solicitação existente para exibição no card de solicitação ativa
  const turmasDaSolicitacaoExistente = useMemo(() => {
    if (!solicitacaoExistente || !Array.isArray(solicitacaoExistente.turmas_ids)) return []
    const ids = solicitacaoExistente.turmas_ids.map(String)
    const pool = turmas.length > 0 ? turmas : TURMAS_DEMONSTRACAO
    const encontradas = pool.filter((t) => ids.includes(String(t.id)))
    const idsEncontrados = new Set(encontradas.map((t) => String(t.id)))

    TURMAS_DEMONSTRACAO.forEach((t) => {
      if (ids.includes(String(t.id)) && !idsEncontrados.has(String(t.id))) {
        encontradas.push(t)
        idsEncontrados.add(String(t.id))
      }
    })

    const faltantes = ids
      .filter((id) => !idsEncontrados.has(id))
      .map((id) => ({
        id,
        nome: `Turma (${id.slice(0, 8)})`,
        disciplina: 'Disciplina Solicitada',
        codigo: 'MAT',
        carga_horaria: 60,
      }))

    return [...encontradas, ...faltantes]
  }, [solicitacaoExistente, turmas])

  const cargaHorariaExistente = useMemo(() => {
    return turmasDaSolicitacaoExistente.reduce(
      (acc, t) => acc + (Number(t.carga_horaria) || 60),
      0
    )
  }, [turmasDaSolicitacaoExistente])

  function handleIniciarEdicao() {
    const pool = turmas.length > 0 ? turmas : TURMAS_DEMONSTRACAO
    iniciarEdicao(solicitacaoExistente, pool)
  }

  function handleCancelarEdicao() {
    cancelarEdicao()
  }

  // Filtragem local adicional (para resposta imediata do usuário)
  const turmasFiltradas = useMemo(() => {
    return turmas.filter((item) => {
      if (buscaTexto.trim()) {
        const termo = buscaTexto.toLowerCase().trim()
        const disc = (item.disciplina || item.materia || '').toLowerCase()
        const cod = (item.codigo || '').toLowerCase()
        const prof = (item.professor?.nome || item.professor_nome || '').toLowerCase()
        if (!disc.includes(termo) && !cod.includes(termo) && !prof.includes(termo)) {
          return false
        }
      }

      if (filtroDia && filtroDia !== 'Todos') {
        const temDia = (item.horarios || []).some((h) => {
          const diaSemana = (h.dia_semana || '').toLowerCase()
          return diaSemana.includes(filtroDia.toLowerCase())
        })
        if (!temDia) return false
      }

      return true
    })
  }, [turmas, buscaTexto, filtroDia])

  const periodoAberto = periodoInfo?.status === 'aberto' || !periodoInfo?.status

  function limparFiltros() {
    setBuscaTexto('')
    setFiltroDia('Todos')
    setFiltroHorarioInicio('')
    setFiltroHorarioFim('')
  }

  function handleAvancarParaRevisao() {
    if (turmasSelecionadas.length === 0) return
    navigate(PATHS.matriculaRevisao)
  }

  return (
    <div className="matricula-page">
      {/* ── 1. Cabeçalho com Breadcrumb ── */}
      <section className="matricula-page__header-card">
        <nav className="matricula-page__breadcrumb" aria-label="Navegação estrutural">
          <Link to={PATHS.inicio} className="matricula-page__breadcrumb-link">
            Portal Acadêmico
          </Link>
          <span className="matricula-page__breadcrumb-sep" aria-hidden="true">
            <ChevronRightSmallIcon size={10} />
          </span>
          <span className="matricula-page__breadcrumb-current" aria-current="page">
            Solicitação de matrícula
          </span>
        </nav>

        <div>
          <h1 className="matricula-page__title">Solicitação de Matrícula</h1>
          <p className="matricula-page__subtitle">
            {modoEdicao
              ? 'Ajuste as turmas da sua solicitação e confirme as alterações para reenviar.'
              : solicitacaoExistente
                ? 'Você já possui uma solicitação enviada para este período letivo.'
                : 'Selecione as turmas que deseja cursar e envie sua solicitação para análise.'}
          </p>
        </div>
      </section>

      {/* ── 2. Stepper de Etapas + Botão Minhas Solicitações alinhado aos tabs ── */}
      <div className="matricula-stepper-row">
        <MatriculaStepper etapaAtual={1} />

        <Button
          variant="outline"
          size="md"
          to={PATHS.matriculaSolicitacoes}
          className="matricula-btn-minhas-solicitacoes"
        >
          Minhas Solicitações
        </Button>
      </div>

      {/* ── 3. Barra de Período e Status ── */}
      <div className="matricula-periodo-row">
        <div className="matricula-periodo-col" ref={dropdownPeriodoRef}>
          <span className="matricula-periodo-label">PERÍODO LETIVO</span>
          <div
            className={`matricula-periodo-select-wrap ${
              dropdownPeriodoAberto ? 'matricula-periodo-select-wrap--open' : ''
            }`}
            onClick={() => setDropdownPeriodoAberto((prev) => !prev)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                setDropdownPeriodoAberto((prev) => !prev)
              }
            }}
            aria-haspopup="menu"
            aria-expanded={dropdownPeriodoAberto}
            aria-label="Selecionar período letivo"
          >
            <span className="matricula-periodo-select-value">{periodoSelecionado}</span>
            <span
              className={`header__profile-shortcut matricula-periodo-shortcut ${
                dropdownPeriodoAberto ? 'header__profile-shortcut--open' : ''
              }`}
              aria-hidden="true"
            >
              <ChevronDownIcon size={10} />
            </span>

            {dropdownPeriodoAberto && (
              <div
                className="matricula-periodo-dropdown"
                role="menu"
                aria-label="Opções de período letivo"
              >
                {periodos.map((p) => {
                  const val = p.periodo_letivo || p
                  const isSelected = val === periodoSelecionado
                  return (
                    <button
                      key={p.id || val}
                      type="button"
                      role="menuitem"
                      className={`matricula-periodo-dropdown-item ${
                        isSelected ? 'matricula-periodo-dropdown-item--selected' : ''
                      }`}
                      onClick={(e) => {
                        e.stopPropagation()
                        setPeriodoSelecionado(val)
                        const info = periodos.find((item) => item.periodo_letivo === val)
                        if (info) setPeriodoInfo(info)
                        setDropdownPeriodoAberto(false)
                      }}
                    >
                      <span>{val}</span>
                    </button>
                  )
                })}
              </div>
            )}
          </div>
        </div>

        <div className="matricula-periodo-col">
          <span className="matricula-periodo-label">PERÍODO DE MATRÍCULA</span>
          <div
            className={`matricula-periodo-badge ${
              periodoAberto
                ? 'matricula-periodo-badge--open'
                : 'matricula-periodo-badge--closed'
            }`}
          >
            <span className="matricula-periodo-badge__dot" aria-hidden="true" />
            <span className="matricula-periodo-badge__status">
              {periodoAberto ? 'Aberto' : 'Encerrado'}
            </span>
            <span className="matricula-periodo-badge__sep">•</span>
            <CalendarIcon size={12} className="matricula-periodo-badge__icon" aria-hidden="true" />
            <span className="matricula-periodo-badge__datas">
              {formatarDatasPeriodo(periodoInfo)}
            </span>
          </div>
        </div>
      </div>

      {/* ── 4. Conteúdo: Solicitação Existente OU Seleção de Turmas ── */}
      {carregandoSolicitacao ? (
        <div className="matricula-loading">Verificando solicitações do período...</div>
      ) : solicitacaoExistente && !modoEdicao ? (
        /* Caso já exista uma solicitação para o período e não esteja em modo de edição */
        <section className="matricula-existente-card" aria-label="Solicitação já registrada">
          <div className="matricula-existente-card__header">
            <div className="matricula-existente-card__title-wrap">
              <div>
                <h2 className="matricula-existente-card__title">
                  Solicitação registrada para o período {periodoSelecionado}
                </h2>
                <p className="matricula-existente-card__subtitle">
                  Você já enviou uma solicitação de matrícula para este semestre. Para consultar o comprovante
                  completo com todas as disciplinas, salas e acompanhamento, utilize a opção abaixo. Caso deseje
                  ajustar suas turmas, selecione a opção de edição.
                </p>
              </div>
            </div>

            <div className="matricula-existente-card__status-badge">
              <span>{formatarSituacao(solicitacaoExistente.situacao)}</span>
            </div>
          </div>

          <div className="matricula-existente-card__meta-grid">
            <div className="matricula-existente-card__meta-item">
              <span className="matricula-existente-card__meta-label">PROTOCOLO</span>
              <span className="matricula-existente-card__meta-value matricula-existente-card__meta-value--protocolo">
                {solicitacaoExistente.protocolo || solicitacaoExistente.id}
              </span>
            </div>

            <div className="matricula-existente-card__meta-item">
              <span className="matricula-existente-card__meta-label">DATA DO ENVIO</span>
              <span className="matricula-existente-card__meta-value">
                {formatarDataEnvio(solicitacaoExistente.data_solicitacao)}
              </span>
            </div>

            <div className="matricula-existente-card__meta-item">
              <span className="matricula-existente-card__meta-label">TURMAS SOLICITADAS</span>
              <span className="matricula-existente-card__meta-value">
                {turmasDaSolicitacaoExistente.length}{' '}
                {turmasDaSolicitacaoExistente.length === 1 ? 'turma' : 'turmas'} · {cargaHorariaExistente}h
              </span>
            </div>
          </div>

          <div className="matricula-existente-card__actions">
            <Button
              variant="dark"
              size="md"
              className="matricula-existente-card__btn-editar"
              onClick={handleIniciarEdicao}
            >
              <EditIcon size={16} />
              <span>Editar solicitação</span>
            </Button>

            <Button
              variant="outline"
              size="md"
              to={matriculaComprovantePath(solicitacaoExistente.protocolo || solicitacaoExistente.id)}
            >
              <FileTextIcon size={16} />
              <span>Ver comprovante</span>
            </Button>

            <Button
              variant="outline"
              size="md"
              to={PATHS.matriculaSolicitacoes}
            >
              <span>Minhas solicitações</span>
            </Button>
          </div>
        </section>
      ) : (
        <>
          {/* Se estiver no modo de edição, exibe banner informativo */}
          {modoEdicao && (
            <div className="matricula-edicao-banner" role="status">
              <div className="matricula-edicao-banner__left">
                <div className="matricula-edicao-banner__icon-wrap">
                  <EditIcon size={20} />
                </div>
                <div>
                  <h3 className="matricula-edicao-banner__title">
                    Modo de edição: Solicitação #{solicitacaoEmEdicao?.protocolo || solicitacaoEmEdicao?.id}
                  </h3>
                  <p className="matricula-edicao-banner__desc">
                    Marque ou desmarque as turmas desejadas abaixo. Suas alterações substituirão a solicitação anterior quando você revisar e reenviar.
                  </p>
                </div>
              </div>

              <Button
                variant="outline"
                size="sm"
                className="matricula-edicao-banner__btn-cancelar"
                onClick={handleCancelarEdicao}
              >
                Cancelar edição
              </Button>
            </div>
          )}

          {/* ── 5. Barra de Filtro de Turmas ── */}
          <div className="matricula-filter-card">
            <button
              type="button"
              className="matricula-filter-toggle"
              onClick={() => setFiltroAberto((prev) => !prev)}
              aria-expanded={filtroAberto}
            >
              <div className="matricula-filter-toggle-left">
                <SearchIcon size={16} />
                <span className="matricula-filter-toggle-title">Filtrar turmas</span>
              </div>
              <span className="matricula-filter-toggle-placeholder">
                {buscaTexto || filtroDia !== 'Todos'
                  ? 'Filtros aplicados'
                  : 'Curso, disciplina, código, dia e horário'}
                <ChevronDownIcon
                  size={12}
                  className={`matricula-filter-chevron ${filtroAberto ? 'matricula-filter-chevron--open' : ''}`}
                />
              </span>
            </button>

            {filtroAberto && (
              <div className="matricula-filter-body">
                <div className="matricula-filter-group">
                  <label htmlFor="filtro-busca-input" className="matricula-filter-label">
                    Busca textual
                  </label>
                  <input
                    id="filtro-busca-input"
                    type="text"
                    className="matricula-filter-input"
                    placeholder="Ex.: Engenharia, ES014, Mariana..."
                    value={buscaTexto}
                    onChange={(e) => setBuscaTexto(e.target.value)}
                  />
                </div>

                <div className="matricula-filter-group">
                  <label className="matricula-filter-label">Dia da semana</label>
                  <div className="matricula-filter-dias">
                    {DIAS_OPCOES.map((dia) => (
                      <button
                        key={dia}
                        type="button"
                        className={`matricula-filter-dia-btn ${
                          filtroDia === dia ? 'matricula-filter-dia-btn--active' : ''
                        }`}
                        onClick={() => setFiltroDia(dia)}
                      >
                        {dia}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="matricula-filter-actions">
                  <button
                    type="button"
                    className="matricula-filter-btn-clear"
                    onClick={limparFiltros}
                  >
                    Limpar filtros
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* ── 6. Grid Principal: Ofertas à esquerda + Resumo à direita ── */}
          <div className="matricula-grid">
            {/* Coluna da Esquerda: Lista de turmas */}
            <section className="matricula-turmas-col" aria-label="Turmas ofertadas">
              <div className="matricula-turmas-header">
                <h2 className="matricula-turmas-title">Turmas ofertadas</h2>
                <span className="matricula-turmas-count">
                  {turmasFiltradas.length}{' '}
                  {turmasFiltradas.length === 1 ? 'turma' : 'turmas'} · Engenharia de Software
                </span>
              </div>

              {loading ? (
                <p className="matricula-loading">Carregando ofertas de turmas...</p>
              ) : erro ? (
                <div className="matricula-erro-box" role="alert">
                  <p>{erro}</p>
                </div>
              ) : turmasFiltradas.length === 0 ? (
                <div className="matricula-empty-box">
                  <p>Nenhuma turma encontrada com os filtros selecionados.</p>
                  <button
                    type="button"
                    className="matricula-filter-btn-clear"
                    onClick={limparFiltros}
                  >
                    Limpar filtros
                  </button>
                </div>
              ) : (
                turmasFiltradas.map((item) => (
                  <CardTurmaOfertada
                    key={item.id}
                    turma={item}
                    selecionada={estaSelecionada(item.id)}
                    onToggle={alternarTurma}
                  />
                ))
              )}
            </section>

            {/* Coluna da Direita: Resumo da Solicitação */}
            <div className="matricula-sidebar-col">
              <CardResumoSolicitacao
                periodoLetivo={periodoSelecionado}
                periodoAberto={periodoAberto}
                turmas={turmasSelecionadas}
                cargaHorariaTotal={cargaHorariaTotal}
                etapa={1}
                modoEdicao={modoEdicao}
                onAvancar={handleAvancarParaRevisao}
              />
            </div>
          </div>
        </>
      )}
    </div>
  )
}
