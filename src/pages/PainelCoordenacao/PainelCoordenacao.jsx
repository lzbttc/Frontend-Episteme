import { useState, useEffect, useCallback, useMemo } from 'react'
import { Link, useSearchParams, useNavigate } from 'react-router-dom'
import Breadcrumb from '../../components/Breadcrumb/Breadcrumb'
import Button from '../../components/Button/Button'
import SectionHeading from '../../components/SectionHeading/SectionHeading'
import {
  ArrowRightIcon,
  BookOpenIcon,
  CalendarIcon,
  ClockIcon,
  MegaphoneIcon,
} from '../../components/icons'
import { PATHS } from '../../routes/paths'
import { usePageTitle } from '../../hooks/usePageTitle'
import { useAsyncData } from '../../hooks/useAsyncData'
import { requisitar } from '../../services/apiClient'
import {
  listarAlunos,
  listarCursos,
} from '../../services/gerenciamentoAlunoService'
import {
  listarProfessores,
  listarTurmas,
} from '../../services/turmaService'
import { listarComunicados } from '../../services/comunicadoService'
import GerenciamentoAlunos from '../GerenciamentoAlunos/GerenciamentoAlunos'
import GerenciamentoProfessores from '../GerenciamentoProfessores/GerenciamentoProfessores'
import GerenciamentoCursos from '../GerenciamentoCursos/GerenciamentoCursos'
import GerenciamentoTurmas from '../GerenciamentoTurmas/GerenciamentoTurmas'
import GerenciamentoNoticias from '../GerenciamentoNoticias/GerenciamentoNoticias'
import './PainelCoordenacao.css'

const ABAS = [
  { id: 'visao-geral', label: 'Visão Geral' },
  { id: 'alunos', label: 'Alunos', cta: '+ Novo aluno' },
  { id: 'professores', label: 'Professores', cta: '+ Novo professor' },
  { id: 'cursos', label: 'Cursos', cta: '+ Novo curso' },
  { id: 'turmas', label: 'Turmas', cta: '+ Nova turma' },
  { id: 'noticias', label: 'Notícias', cta: '+ Novo comunicado' },
]

const ABAS_VALIDAS = ABAS.map((a) => a.id)

function formatarDataBr(valor) {
  if (!valor) return ''
  const texto = String(valor).trim()
  const matchIso = /^(\d{4})-(\d{2})-(\d{2})/.exec(texto)
  if (matchIso) {
    return `${matchIso[3]}/${matchIso[2]}/${matchIso[1]}`
  }
  const d = new Date(texto)
  if (Number.isNaN(d.getTime())) return texto
  return d.toLocaleDateString('pt-BR')
}

function inicioDoDiaTimestamp(valor) {
  if (!valor) return NaN
  const texto = String(valor).trim()
  const matchIso = /^(\d{4})-(\d{2})-(\d{2})/.exec(texto)
  if (matchIso) {
    return new Date(
      Number(matchIso[1]),
      Number(matchIso[2]) - 1,
      Number(matchIso[3])
    ).getTime()
  }
  const d = new Date(texto)
  return Number.isNaN(d.getTime())
    ? NaN
    : new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
}

function PainelCoordenacao() {
  usePageTitle('Painel da Coordenação')
  const [searchParams, setSearchParams] = useSearchParams()
  const navigate = useNavigate()

  const abaParam = searchParams.get('aba')
  const abaAtiva = ABAS_VALIDAS.includes(abaParam) ? abaParam : 'visao-geral'

  const [abasMontadas, setAbasMontadas] = useState(() => new Set([abaAtiva]))
  const [cursosRefreshKey, setCursosRefreshKey] = useState(0)
  const [signals, setSignals] = useState({
    alunos: 0,
    professores: 0,
    cursos: 0,
    turmas: 0,
    noticias: 0,
  })

  useEffect(() => {
    if (abasMontadas.has(abaAtiva)) return
    let ativo = true
    Promise.resolve().then(() => {
      if (!ativo) return
      setAbasMontadas((prev) =>
        prev.has(abaAtiva) ? prev : new Set([...prev, abaAtiva])
      )
    })
    return () => {
      ativo = false
    }
  }, [abaAtiva, abasMontadas])

  const selecionarAba = useCallback(
    (aba) => {
      setAbasMontadas((prev) =>
        prev.has(aba) ? prev : new Set([...prev, aba])
      )
      if (aba === 'visao-geral') {
        setSearchParams({}, { replace: true })
      } else {
        setSearchParams({ aba }, { replace: true })
      }
    },
    [setSearchParams]
  )

  const dispararNovo = useCallback(
    (aba) => {
      selecionarAba(aba)
      setSignals((prev) => ({ ...prev, [aba]: (prev[aba] || 0) + 1 }))
    },
    [selecionarAba]
  )

  const carregarResumo = useCallback(async () => {
    const [alunos, professores, cursos, turmas, comunicados, eventosRes] =
      await Promise.all([
        listarAlunos(0, 100).catch(() => []),
        listarProfessores(0, 100).catch(() => []),
        listarCursos(0, 100).catch(() => []),
        listarTurmas(0, 100).catch(() => []),
        listarComunicados({ limite: 50, incluirRascunhos: true }).catch(
          () => []
        ),
        requisitar('academico', '/calendario/eventos').catch(() => ({
          eventos: [],
        })),
      ])
    const eventos = Array.isArray(eventosRes)
      ? eventosRes
      : eventosRes?.eventos || []
    return { alunos, professores, cursos, turmas, comunicados, eventos }
  }, [])

  const { data, loading, execute: recarregarResumo } = useAsyncData(
    carregarResumo,
    [carregarResumo]
  )

  const handleCursosAlterados = useCallback(() => {
    setCursosRefreshKey((k) => k + 1)
    recarregarResumo()
  }, [recarregarResumo])

  const kpis = useMemo(() => {
    const alunos = Array.isArray(data?.alunos) ? data.alunos : []
    const professores = Array.isArray(data?.professores)
      ? data.professores
      : []
    const cursos = Array.isArray(data?.cursos) ? data.cursos : []
    const turmas = Array.isArray(data?.turmas) ? data.turmas : []
    const comunicados = Array.isArray(data?.comunicados)
      ? data.comunicados
      : []

    return {
      totalAlunos: alunos.length,
      alunosAtivos: alunos.filter((a) => a.ativo).length,
      totalProfessores: professores.length,
      professoresAtivos: professores.filter((p) => p.ativo !== false).length,
      totalCursos: cursos.length,
      cursosAtivos: cursos.filter((c) => c.ativo !== false).length,
      totalTurmas: turmas.length,
      totalVagas: turmas.reduce(
        (acc, t) => acc + (Number(t.capacidade) || 0),
        0
      ),
      totalComunicados: comunicados.length,
      publicados: comunicados.filter((c) => c.publicado).length,
      rascunhos: comunicados.filter((c) => !c.publicado).length,
    }
  }, [data])

  const proximosMarcos = useMemo(() => {
    const eventos = Array.isArray(data?.eventos) ? data.eventos : []
    const hoje = new Date()
    const inicioHoje = new Date(
      hoje.getFullYear(),
      hoje.getMonth(),
      hoje.getDate()
    ).getTime()

    return eventos
      .filter((ev) => {
        const ts = inicioDoDiaTimestamp(ev.data_inicio)
        return !Number.isNaN(ts) && ts >= inicioHoje
      })
      .sort(
        (a, b) =>
          inicioDoDiaTimestamp(a.data_inicio) -
          inicioDoDiaTimestamp(b.data_inicio)
      )
      .slice(0, 3)
  }, [data])

  const abaObj = ABAS.find((a) => a.id === abaAtiva) || ABAS[0]
  const breadcrumbItems =
    abaAtiva === 'visao-geral'
      ? [
          { label: 'Portal Acadêmico', to: PATHS.inicio },
          { label: 'Painel da Coordenação' },
        ]
      : [
          { label: 'Portal Acadêmico', to: PATHS.inicio },
          { label: 'Painel da Coordenação', to: PATHS.inicio },
          { label: abaObj.label },
        ]

  return (
    <div className="painel-coordenacao">
      <header className="painel-coordenacao__header-card">
        <Breadcrumb items={breadcrumbItems} />
        <div>
          <h1 className="painel-coordenacao__title">Painel da Coordenação</h1>
          <p className="painel-coordenacao__subtitle">
            Gestão centralizada de alunos, professores, cursos, turmas e
            comunicados institucionais.
          </p>
        </div>
      </header>

      <div className="painel-coordenacao__nav-bar">
        <div
          className="painel-coordenacao__tabs"
          role="tablist"
          aria-label="Seções do Painel da Coordenação"
        >
          {ABAS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={abaAtiva === tab.id}
              className={`painel-coordenacao__tab ${
                abaAtiva === tab.id ? 'painel-coordenacao__tab--active' : ''
              }`}
              onClick={() => selecionarAba(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {abaObj.cta && (
          <Button
            variant="primary"
            size="md"
            onClick={() => dispararNovo(abaAtiva)}
          >
            {abaObj.cta}
          </Button>
        )}
      </div>

      <div
        className="painel-coordenacao__tab-panel"
        hidden={abaAtiva !== 'visao-geral'}
        aria-hidden={abaAtiva !== 'visao-geral'}
      >
        <div className="painel-coordenacao__overview-grid">
          {/* Coluna esquerda: Card branco Resumo do Período com 5 mini-cards bege */}
          <section
            className="painel-coordenacao__summary-card"
            aria-label="Resumo do Período"
          >
            <SectionHeading
              title="Resumo do Período"
              subtitle="Clique em um indicador para abrir a gestão correspondente"
            />
            <div className="painel-coordenacao__summary-grid">
              <button
                type="button"
                className="painel-coordenacao__mini-kpi"
                onClick={() => selecionarAba('alunos')}
              >
                <span className="painel-coordenacao__mini-kpi-label">
                  Alunos
                </span>
                <strong className="painel-coordenacao__mini-kpi-value">
                  {loading ? '—' : kpis.totalAlunos}
                </strong>
                <span className="painel-coordenacao__mini-kpi-meta">
                  {loading
                    ? 'Carregando...'
                    : `${kpis.alunosAtivos} ativos no período`}
                </span>
              </button>

              <button
                type="button"
                className="painel-coordenacao__mini-kpi"
                onClick={() => selecionarAba('professores')}
              >
                <span className="painel-coordenacao__mini-kpi-label">
                  Professores
                </span>
                <strong className="painel-coordenacao__mini-kpi-value">
                  {loading ? '—' : kpis.totalProfessores}
                </strong>
                <span className="painel-coordenacao__mini-kpi-meta">
                  {loading
                    ? 'Carregando...'
                    : `${kpis.professoresAtivos} docentes ativos`}
                </span>
              </button>

              <button
                type="button"
                className="painel-coordenacao__mini-kpi"
                onClick={() => selecionarAba('cursos')}
              >
                <span className="painel-coordenacao__mini-kpi-label">
                  Cursos
                </span>
                <strong className="painel-coordenacao__mini-kpi-value">
                  {loading ? '—' : kpis.totalCursos}
                </strong>
                <span className="painel-coordenacao__mini-kpi-meta">
                  {loading
                    ? 'Carregando...'
                    : `${kpis.cursosAtivos} ${kpis.cursosAtivos === 1 ? 'curso ativo' : 'cursos ativos'}`}
                </span>
              </button>

              <button
                type="button"
                className="painel-coordenacao__mini-kpi"
                onClick={() => selecionarAba('turmas')}
              >
                <span className="painel-coordenacao__mini-kpi-label">
                  Turmas
                </span>
                <strong className="painel-coordenacao__mini-kpi-value">
                  {loading ? '—' : kpis.totalTurmas}
                </strong>
                <span className="painel-coordenacao__mini-kpi-meta">
                  {loading
                    ? 'Carregando...'
                    : `${kpis.totalTurmas} turmas • ${kpis.totalVagas} vagas`}
                </span>
              </button>

              <button
                type="button"
                className="painel-coordenacao__mini-kpi"
                onClick={() => selecionarAba('noticias')}
              >
                <span className="painel-coordenacao__mini-kpi-label">
                  Comunicados
                </span>
                <strong className="painel-coordenacao__mini-kpi-value">
                  {loading ? '—' : kpis.totalComunicados}
                </strong>
                <span className="painel-coordenacao__mini-kpi-meta">
                  {loading
                    ? 'Carregando...'
                    : `${kpis.publicados} publicados • ${kpis.rascunhos} rascunhos`}
                </span>
              </button>
            </div>
          </section>

          {/* Coluna direita: Card azul Próximos Marcos com cards internos brancos */}
          <aside
            className="painel-coordenacao__highlight-card"
            aria-label="Próximos Marcos"
          >
            <div className="painel-coordenacao__highlight-head">
              <div className="painel-coordenacao__highlight-title-wrap">
                <span
                  className="painel-coordenacao__highlight-tile"
                  aria-hidden="true"
                >
                  <CalendarIcon size={18} />
                </span>
                <div>
                  <h2 className="painel-coordenacao__highlight-title">
                    Próximos Marcos
                  </h2>
                  <p className="painel-coordenacao__highlight-sub">
                    Datas futuras do calendário acadêmico
                  </p>
                </div>
              </div>
            </div>

            {loading ? (
              <div className="painel-coordenacao__highlight-empty">
                <p className="painel-coordenacao__highlight-empty-desc">
                  Carregando marcos...
                </p>
              </div>
            ) : proximosMarcos.length === 0 ? (
              <div className="painel-coordenacao__highlight-empty">
                <p className="painel-coordenacao__highlight-empty-title">
                  Nenhum marco futuro agendado
                </p>
                <p className="painel-coordenacao__highlight-empty-desc">
                  Novos eventos, datas de matrícula e prazos cadastrados no
                  calendário aparecerão aqui.
                </p>
              </div>
            ) : (
              <div className="painel-coordenacao__highlight-list">
                {proximosMarcos.map((ev) => (
                  <div
                    key={ev.id}
                    className="painel-coordenacao__highlight-item"
                  >
                    <strong>{ev.titulo}</strong>
                    <span>
                      {formatarDataBr(ev.data_inicio)}
                      {ev.periodo_letivo ? ` • ${ev.periodo_letivo}` : ''}
                    </span>
                  </div>
                ))}
              </div>
            )}

            <Link
              to={PATHS.calendario}
              className="painel-coordenacao__highlight-link"
            >
              <span>Abrir calendário</span>
              <ArrowRightIcon size={12} />
            </Link>
          </aside>
        </div>

        {/* Linha 2: Acessos rápidos (sem repetir abas de gestão) */}
        <section className="painel-coordenacao__quick-card">
          <SectionHeading
            title="Acessos rápidos"
            subtitle="Ferramentas e atalhos diretos da coordenação"
          />
          <div className="painel-coordenacao__quick-grid">
            <button
              type="button"
              className="painel-coordenacao__quick-btn"
              onClick={() => navigate(PATHS.gradeHorarios)}
            >
              <span
                className="painel-coordenacao__quick-icon"
                aria-hidden="true"
              >
                <ClockIcon size={20} />
              </span>
              <span className="painel-coordenacao__quick-title">
                Consultar Grade de Horários
              </span>
              <span className="painel-coordenacao__quick-sub">
                Horários semanais por professor ou aluno
              </span>
            </button>

            <button
              type="button"
              className="painel-coordenacao__quick-btn"
              onClick={() => navigate(PATHS.calendario)}
            >
              <span
                className="painel-coordenacao__quick-icon"
                aria-hidden="true"
              >
                <CalendarIcon size={20} />
              </span>
              <span className="painel-coordenacao__quick-title">
                Calendário Acadêmico
              </span>
              <span className="painel-coordenacao__quick-sub">
                Datas de matrícula, prazos e eventos
              </span>
            </button>

            <button
              type="button"
              className="painel-coordenacao__quick-btn"
              onClick={() => dispararNovo('noticias')}
            >
              <span
                className="painel-coordenacao__quick-icon"
                aria-hidden="true"
              >
                <MegaphoneIcon size={20} />
              </span>
              <span className="painel-coordenacao__quick-title">
                Publicar Comunicado
              </span>
              <span className="painel-coordenacao__quick-sub">
                Criar ou agendar aviso institucional
              </span>
            </button>

            <button
              type="button"
              className="painel-coordenacao__quick-btn"
              onClick={() => dispararNovo('cursos')}
            >
              <span
                className="painel-coordenacao__quick-icon"
                aria-hidden="true"
              >
                <BookOpenIcon size={20} />
              </span>
              <span className="painel-coordenacao__quick-title">
                Cadastrar Curso
              </span>
              <span className="painel-coordenacao__quick-sub">
                Gerenciar cursos e matrizes
              </span>
            </button>
          </div>
        </section>
      </div>

      {abasMontadas.has('alunos') && (
        <div
          className="painel-coordenacao__tab-panel"
          hidden={abaAtiva !== 'alunos'}
          aria-hidden={abaAtiva !== 'alunos'}
        >
          <GerenciamentoAlunos
            embedded
            onDadosAlterados={recarregarResumo}
            abrirNovoSignal={signals.alunos}
            cursosRefreshKey={cursosRefreshKey}
          />
        </div>
      )}

      {abasMontadas.has('professores') && (
        <div
          className="painel-coordenacao__tab-panel"
          hidden={abaAtiva !== 'professores'}
          aria-hidden={abaAtiva !== 'professores'}
        >
          <GerenciamentoProfessores
            embedded
            onDadosAlterados={recarregarResumo}
            abrirNovoSignal={signals.professores}
          />
        </div>
      )}

      {abasMontadas.has('cursos') && (
        <div
          className="painel-coordenacao__tab-panel"
          hidden={abaAtiva !== 'cursos'}
          aria-hidden={abaAtiva !== 'cursos'}
        >
          <GerenciamentoCursos
            embedded
            onDadosAlterados={handleCursosAlterados}
            abrirNovoSignal={signals.cursos}
          />
        </div>
      )}

      {abasMontadas.has('turmas') && (
        <div
          className="painel-coordenacao__tab-panel"
          hidden={abaAtiva !== 'turmas'}
          aria-hidden={abaAtiva !== 'turmas'}
        >
          <GerenciamentoTurmas
            embedded
            onDadosAlterados={recarregarResumo}
            abrirNovoSignal={signals.turmas}
            cursosRefreshKey={cursosRefreshKey}
          />
        </div>
      )}

      {abasMontadas.has('noticias') && (
        <div
          className="painel-coordenacao__tab-panel"
          hidden={abaAtiva !== 'noticias'}
          aria-hidden={abaAtiva !== 'noticias'}
        >
          <GerenciamentoNoticias
            embedded
            onDadosAlterados={recarregarResumo}
            abrirNovoSignal={signals.noticias}
          />
        </div>
      )}
    </div>
  )
}

export default PainelCoordenacao
