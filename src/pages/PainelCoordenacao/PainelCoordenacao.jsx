import { useState, useEffect, useCallback, useMemo } from 'react'
import { useSearchParams, useNavigate } from 'react-router-dom'
import Breadcrumb from '../../components/Breadcrumb/Breadcrumb'
import Button from '../../components/Button/Button'
import SectionHeading from '../../components/SectionHeading/SectionHeading'
import { ArrowRightIcon } from '../../components/icons'
import { PATHS } from '../../routes/paths'
import { usePageTitle } from '../../hooks/usePageTitle'
import { useAsyncData } from '../../hooks/useAsyncData'
import { listarAlunos } from '../../services/gerenciamentoAlunoService'
import { listarTurmas } from '../../services/turmaService'
import { listarComunicados } from '../../services/comunicadoService'
import GerenciamentoAlunos from '../GerenciamentoAlunos/GerenciamentoAlunos'
import GerenciamentoTurmas from '../GerenciamentoTurmas/GerenciamentoTurmas'
import GerenciamentoNoticias from '../GerenciamentoNoticias/GerenciamentoNoticias'
import './PainelCoordenacao.css'

const ABAS_VALIDAS = ['visao-geral', 'alunos', 'turmas', 'noticias']

function PainelCoordenacao() {
  usePageTitle('Painel da Coordenação')
  const [searchParams, setSearchParams] = useSearchParams()
  const navigate = useNavigate()

  const abaParam = searchParams.get('aba')
  const abaAtiva = ABAS_VALIDAS.includes(abaParam) ? abaParam : 'visao-geral'

  const [abasMontadas, setAbasMontadas] = useState(() => new Set([abaAtiva]))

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

  const carregarResumo = useCallback(async () => {
    const [alunos, turmas, comunicados] = await Promise.all([
      listarAlunos(0, 100).catch(() => []),
      listarTurmas(0, 100).catch(() => []),
      listarComunicados({ limite: 50, incluirRascunhos: true }).catch(
        () => []
      ),
    ])
    return { alunos, turmas, comunicados }
  }, [])

  const { data, loading, execute: recarregarResumo } = useAsyncData(
    carregarResumo,
    [carregarResumo]
  )

  const kpis = useMemo(() => {
    const alunos = Array.isArray(data?.alunos) ? data.alunos : []
    const turmas = Array.isArray(data?.turmas) ? data.turmas : []
    const comunicados = Array.isArray(data?.comunicados)
      ? data.comunicados
      : []

    const alunosAtivos = alunos.filter((a) => a.ativo).length
    const totalVagas = turmas.reduce(
      (acc, t) => acc + (Number(t.capacidade) || 0),
      0
    )
    const publicados = comunicados.filter((c) => c.publicado).length
    const rascunhos = comunicados.filter((c) => !c.publicado).length

    return {
      totalAlunos: alunos.length,
      alunosAtivos,
      totalTurmas: turmas.length,
      totalVagas,
      totalComunicados: comunicados.length,
      publicados,
      rascunhos,
    }
  }, [data])

  return (
    <div className="painel-coordenacao">
      <header className="painel-coordenacao__header-card">
        <Breadcrumb
          items={[
            { label: 'Portal Acadêmico', to: PATHS.inicio },
            { label: 'Painel da Coordenação' },
          ]}
        />
        <div>
          <h1 className="painel-coordenacao__title">Painel da Coordenação</h1>
          <p className="painel-coordenacao__subtitle">
            Gestão centralizada de alunos, turmas e comunicados institucionais.
          </p>
        </div>
      </header>

      <div className="painel-coordenacao__nav-bar">
        <div
          className="painel-coordenacao__tabs"
          role="tablist"
          aria-label="Seções do Painel da Coordenação"
        >
          {[
            { id: 'visao-geral', label: 'Visão Geral' },
            { id: 'alunos', label: 'Alunos' },
            { id: 'turmas', label: 'Turmas' },
            { id: 'noticias', label: 'Notícias' },
          ].map((tab) => (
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

        <Button variant="outline" size="sm" to={PATHS.gradeHorarios}>
          Consultar Grade de Horários
        </Button>
      </div>

      <div
        className="painel-coordenacao__tab-panel"
        hidden={abaAtiva !== 'visao-geral'}
        aria-hidden={abaAtiva !== 'visao-geral'}
      >
        <section
          className="painel-coordenacao__kpi-grid"
          aria-label="Indicadores da coordenação"
        >
          <article className="painel-coordenacao__kpi-card">
            <span className="painel-coordenacao__kpi-label">Alunos</span>
            <p className="painel-coordenacao__kpi-value">
              {loading ? '—' : kpis.totalAlunos}
            </p>
            <p className="painel-coordenacao__kpi-meta">
              {loading
                ? 'Carregando...'
                : `${kpis.alunosAtivos} ativos no período`}
            </p>
            <Button
              variant="primary"
              size="sm"
              className="painel-coordenacao__kpi-action"
              onClick={() => selecionarAba('alunos')}
            >
              <span>Gerenciar alunos</span>
              <ArrowRightIcon size={12} />
            </Button>
          </article>

          <article className="painel-coordenacao__kpi-card">
            <span className="painel-coordenacao__kpi-label">Turmas</span>
            <p className="painel-coordenacao__kpi-value">
              {loading ? '—' : kpis.totalTurmas}
            </p>
            <p className="painel-coordenacao__kpi-meta">
              {loading
                ? 'Carregando...'
                : `${kpis.totalVagas} vagas totais ofertadas`}
            </p>
            <Button
              variant="primary"
              size="sm"
              className="painel-coordenacao__kpi-action"
              onClick={() => selecionarAba('turmas')}
            >
              <span>Gerenciar turmas</span>
              <ArrowRightIcon size={12} />
            </Button>
          </article>

          <article className="painel-coordenacao__kpi-card">
            <span className="painel-coordenacao__kpi-label">Comunicados</span>
            <p className="painel-coordenacao__kpi-value">
              {loading ? '—' : kpis.totalComunicados}
            </p>
            <p className="painel-coordenacao__kpi-meta">
              {loading
                ? 'Carregando...'
                : `${kpis.publicados} publicados • ${kpis.rascunhos} rascunhos`}
            </p>
            <Button
              variant="primary"
              size="sm"
              className="painel-coordenacao__kpi-action"
              onClick={() => selecionarAba('noticias')}
            >
              <span>Gerenciar notícias</span>
              <ArrowRightIcon size={12} />
            </Button>
          </article>
        </section>

        <section className="painel-coordenacao__quick-card">
          <SectionHeading
            title="Ações rápidas"
            subtitle="Atalhos diretos para rotinas da coordenação"
          />
          <div className="painel-coordenacao__quick-grid">
            <button
              type="button"
              className="painel-coordenacao__quick-btn"
              onClick={() => selecionarAba('alunos')}
            >
              <span className="painel-coordenacao__quick-title">
                Cadastrar e consultar alunos
              </span>
              <span className="painel-coordenacao__quick-sub">
                Vínculos de matrícula e status
              </span>
            </button>

            <button
              type="button"
              className="painel-coordenacao__quick-btn"
              onClick={() => selecionarAba('turmas')}
            >
              <span className="painel-coordenacao__quick-title">
                Organizar turmas e avisos
              </span>
              <span className="painel-coordenacao__quick-sub">
                Ensalamento, docentes e documentos
              </span>
            </button>

            <button
              type="button"
              className="painel-coordenacao__quick-btn"
              onClick={() => navigate(PATHS.gradeHorarios)}
            >
              <span className="painel-coordenacao__quick-title">
                Consultar Grade de Horários
              </span>
              <span className="painel-coordenacao__quick-sub">
                Horários por professor ou aluno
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
          <GerenciamentoAlunos embedded onDadosAlterados={recarregarResumo} />
        </div>
      )}

      {abasMontadas.has('turmas') && (
        <div
          className="painel-coordenacao__tab-panel"
          hidden={abaAtiva !== 'turmas'}
          aria-hidden={abaAtiva !== 'turmas'}
        >
          <GerenciamentoTurmas embedded onDadosAlterados={recarregarResumo} />
        </div>
      )}

      {abasMontadas.has('noticias') && (
        <div
          className="painel-coordenacao__tab-panel"
          hidden={abaAtiva !== 'noticias'}
          aria-hidden={abaAtiva !== 'noticias'}
        >
          <GerenciamentoNoticias embedded onDadosAlterados={recarregarResumo} />
        </div>
      )}
    </div>
  )
}

export default PainelCoordenacao
