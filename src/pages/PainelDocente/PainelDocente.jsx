import { useCallback, useMemo } from 'react'
import { Link } from 'react-router-dom'
import Button from '../../components/Button/Button'
import SectionHeading from '../../components/SectionHeading/SectionHeading'
import QuickActionCard from '../../components/QuickActionCard/QuickActionCard'
import {
  ArrowRightIcon,
  CalendarIcon,
  UserOutlineIcon,
  ZapIcon,
} from '../../components/icons'
import { useAuth } from '../../hooks/useAuth'
import { usePageTitle } from '../../hooks/usePageTitle'
import { useAsyncData } from '../../hooks/useAsyncData'
import { PATHS, turmaPath } from '../../routes/paths'
import { obterToken } from '../../services/apiClient'
import { lerUsuarioId } from '../../services/authService'
import { listarTurmas } from '../../services/turmaService'
import './PainelDocente.css'

function PainelDocente() {
  usePageTitle('Painel Docente')
  const { aluno } = useAuth()
  const usuarioId = lerUsuarioId(obterToken())

  const carregar = useCallback(() => listarTurmas(0, 100), [])
  const { data: turmas, loading, error, execute } = useAsyncData(carregar)

  const minhasTurmas = useMemo(() => {
    if (!Array.isArray(turmas)) return []
    if (!usuarioId) return turmas
    return turmas.filter(
      (t) =>
        t?.professor?.usuario_id === usuarioId ||
        t?.professor_id === aluno?.professorId
    )
  }, [turmas, usuarioId, aluno?.professorId])

  const periodoAtual = minhasTurmas[0]?.periodo_letivo || 'Semestre vigente'

  return (
    <div className="painel-docente">
      {/* 1. Hero Banner Docente */}
      <header className="painel-docente__banner">
        <div className="painel-docente__banner-info">
          <span className="painel-docente__badge">Docente</span>
          <h1 className="painel-docente__title">
            Olá, {aluno?.name || 'Professor'}
          </h1>
          <p className="painel-docente__subtitle">
            {periodoAtual} &bull; Gerencie suas turmas, chamadas, avaliações e
            avisos.
          </p>
        </div>

        <div className="painel-docente__kpis" aria-label="Resumo docente">
          <div className="painel-docente__kpi">
            <span className="painel-docente__kpi-label">Turmas Ativas</span>
            <span className="painel-docente__kpi-value">
              {loading ? '—' : minhasTurmas.length}
            </span>
          </div>
          <div className="painel-docente__kpi">
            <span className="painel-docente__kpi-label">Período</span>
            <span className="painel-docente__kpi-value">
              {minhasTurmas[0]?.periodo_letivo || '—'}
            </span>
          </div>
        </div>
      </header>

      {/* 2. Grid Assimétrico 7fr / 5fr */}
      <div className="painel-docente__split">
        <section
          className="painel-docente__highlight"
          aria-label="Próximas Aulas e Turmas"
        >
          <div>
            <div className="painel-docente__highlight-head">
              <div className="painel-docente__highlight-title-wrap">
                <span
                  className="painel-docente__icon-tile-light"
                  aria-hidden="true"
                >
                  <CalendarIcon size={20} />
                </span>
                <div>
                  <h2 className="painel-docente__highlight-title">
                    Próximas Aulas & Turmas
                  </h2>
                  <p className="painel-docente__highlight-sub">
                    Acesso rápido às salas virtuais sob sua responsabilidade
                  </p>
                </div>
              </div>
              <Button
                variant="ghost-light"
                size="sm"
                to={PATHS.gradeHorarios}
                className="painel-docente__ghost-light-btn"
              >
                <span>Ver grade completa</span>
                <ArrowRightIcon size={12} className="arrow-shift" />
              </Button>
            </div>
          </div>

          {loading ? (
            <p className="painel-docente__empty painel-docente__empty--light">
              Carregando turmas...
            </p>
          ) : minhasTurmas.length === 0 ? (
            <p className="painel-docente__empty painel-docente__empty--light">
              Nenhuma turma atribuída ao seu perfil docente neste semestre.
            </p>
          ) : (
            <div className="painel-docente__highlight-list">
              {minhasTurmas.slice(0, 3).map((turma) => (
                <Link
                  key={turma.id}
                  to={turmaPath(turma.id)}
                  className="painel-docente__highlight-item"
                >
                  <div>
                    <strong>{turma.materia || turma.nome || 'Turma'}</strong>
                    <span>
                      {turma.codigo ? `${turma.codigo} • ` : ''}
                      {turma.periodo_letivo
                        ? `Período ${turma.periodo_letivo}`
                        : 'Turma ativa'}
                    </span>
                  </div>
                  <span>Abrir &rarr;</span>
                </Link>
              ))}
            </div>
          )}
        </section>

        <section
          className="painel-docente__acesso-rapido-card"
          aria-label="Acesso Rápido Docente"
        >
          <SectionHeading
            icon={
              <div className="painel-docente__acesso-rapido-icon-tile">
                <ZapIcon size={20} />
              </div>
            }
            title="Acesso rápido"
            subtitle="Ferramentas essenciais do dia a dia"
            className="painel-docente__acesso-rapido-header"
          />

          <div className="painel-docente__quick-grid">
            {[
              {
                id: 'coordenacao',
                title: 'Coordenação & Suporte',
                description: 'Rotinas docentes, diários e canais',
                icon: 'message',
                href: PATHS.ajuda,
              },
              {
                id: 'perfil',
                title: 'Meu Perfil',
                description: 'Dados docentes e conta',
                icon: <UserOutlineIcon size={20} />,
                href: PATHS.meuPerfil,
              },
            ].map((action) => (
              <QuickActionCard key={action.id} action={action} />
            ))}
          </div>
        </section>
      </div>

      {/* 3. Seção Minhas Turmas do Semestre */}
      <section className="painel-docente__section">
        <div className="painel-docente__section-head">
          <SectionHeading
            title="Minhas Turmas do Semestre"
            subtitle="Abra uma turma para lançar chamada, avaliações, notas e avisos"
          />
        </div>

        {loading ? (
          <p className="painel-docente__empty">Carregando suas turmas...</p>
        ) : error ? (
          <div role="alert">
            <p className="painel-docente__empty">
              Não foi possível carregar suas turmas no momento.
            </p>
            <Button variant="primary" size="sm" onClick={execute}>
              Tentar novamente
            </Button>
          </div>
        ) : minhasTurmas.length === 0 ? (
          <p className="painel-docente__empty">
            Nenhuma turma atribuída ao seu perfil docente neste semestre.
          </p>
        ) : (
          <div className="painel-docente__turmas-grid">
            {minhasTurmas.map((turma) => (
              <article key={turma.id} className="painel-docente__turma-card">
                <div>
                  {turma.codigo && (
                    <span className="painel-docente__turma-code">
                      {turma.codigo}
                    </span>
                  )}
                  <h3 className="painel-docente__turma-title">
                    {turma.materia || turma.nome || 'Turma'}
                  </h3>
                  <p className="painel-docente__turma-meta">
                    {turma.periodo_letivo
                      ? `Período ${turma.periodo_letivo}`
                      : 'Turma em andamento'}
                  </p>
                </div>

                <div className="painel-docente__turma-actions">
                  <Button variant="primary" size="sm" to={turmaPath(turma.id)}>
                    Abrir Turma
                  </Button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

export default PainelDocente
