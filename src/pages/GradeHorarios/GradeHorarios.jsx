import { useState, useCallback, useMemo } from 'react'
import { Link } from 'react-router-dom'
import Breadcrumb from '../../components/Breadcrumb/Breadcrumb'
import Button from '../../components/Button/Button'
import { MapPinIcon, ClockIcon } from '../../components/icons'
import { PATHS, turmaPath } from '../../routes/paths'
import { useAuth } from '../../hooks/useAuth'
import { usePageTitle } from '../../hooks/usePageTitle'
import { useAsyncData } from '../../hooks/useAsyncData'
import { obterToken } from '../../services/apiClient'
import { lerUsuarioId } from '../../services/authService'
import {
  obterCadastroAlunoPorUsuario,
  obterHorariosAluno,
  obterHorariosProfessor,
  obterProximasAulas,
  descobrirProfessorPorUsuario,
  listarProfessoresAdmin,
  listarAlunosAdmin,
} from '../../services/horarioService'
import { enriquecerNomesProfessores } from '../../services/turmaService'
import { enriquecerNomesAlunos } from '../../services/gerenciamentoAlunoService'
import './GradeHorarios.css'

const DIAS_SEMANA = [
  { key: 'Segunda', short: 'Seg' },
  { key: 'Terça', short: 'Ter' },
  { key: 'Quarta', short: 'Qua' },
  { key: 'Quinta', short: 'Qui' },
  { key: 'Sexta', short: 'Sex' },
]

function diaInicialMobile() {
  const dayIndex = new Date().getDay() // 0=Dom, 1=Seg .. 5=Sex, 6=Sab
  if (dayIndex >= 1 && dayIndex <= 5) {
    return DIAS_SEMANA[dayIndex - 1].key
  }
  return 'Segunda'
}

function formatarHora(valor) {
  if (!valor) return ''
  return String(valor).slice(0, 5)
}

function formatarDataHoraProximaAula(dataIso) {
  if (!dataIso) return ''
  const data = new Date(dataIso)
  if (Number.isNaN(data.getTime())) return ''
  const diaSemana = data.toLocaleDateString('pt-BR', { weekday: 'short' })
  const diaMes = data.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
  })
  const hora = `${String(data.getHours()).padStart(2, '0')}:${String(
    data.getMinutes()
  ).padStart(2, '0')}`
  return `${diaSemana}, ${diaMes} • ${hora}`
}

function ehProximaAulaCorrespondente(horario, proximaAula) {
  if (!proximaAula) return false
  if (horario?.turma?.id !== proximaAula.turma_id) return false

  const data = new Date(proximaAula.data)
  if (Number.isNaN(data.getTime())) return false

  const mapDias = {
    1: 'Segunda',
    2: 'Terça',
    3: 'Quarta',
    4: 'Quinta',
    5: 'Sexta',
  }
  const diaProxima = mapDias[data.getDay()]
  const horaProxima = `${String(data.getHours()).padStart(2, '0')}:${String(
    data.getMinutes()
  ).padStart(2, '0')}`

  return (
    horario.dia_semana === diaProxima &&
    formatarHora(horario.horario_inicio) === horaProxima
  )
}

function GradeHorarios() {
  usePageTitle('Grade de Horários')
  const { eAdmin, eProfessor } = useAuth()
  const [diaMobile, setDiaMobile] = useState(diaInicialMobile)
  const [filtroAdminTipo, setFiltroAdminTipo] = useState('professor')
  const [filtroAdminId, setFiltroAdminId] = useState('')
  const [horariosAdmin, setHorariosAdmin] = useState(null)
  const [carregandoAdmin, setCarregandoAdmin] = useState(false)
  const [erroAdmin, setErroAdmin] = useState('')

  const carregarInicial = useCallback(async () => {
    const usuarioId = lerUsuarioId(obterToken())

    if (!eProfessor && !eAdmin) {
      const aluno = await obterCadastroAlunoPorUsuario(usuarioId)

      if (aluno) {
        const [horarios, proximasAulas] = await Promise.all([
          obterHorariosAluno(aluno.id),
          obterProximasAulas(5),
        ])
        return {
          perfil: 'aluno',
          horarios,
          proximaAula: proximasAulas[0] || null,
          professores: [],
          alunos: [],
        }
      }
    }

    const professor = await descobrirProfessorPorUsuario(usuarioId)
    if (professor) {
      const horarios = await obterHorariosProfessor(professor.id)
      return {
        perfil: 'professor',
        horarios,
        proximaAula: null,
        professores: [],
        alunos: [],
      }
    }

    if (eAdmin) {
      const [professoresRaw, alunosRaw] = await Promise.all([
        listarProfessoresAdmin().catch(() => []),
        listarAlunosAdmin().catch(() => []),
      ])
      const [professores, alunos] = await Promise.all([
        enriquecerNomesProfessores(professoresRaw),
        enriquecerNomesAlunos(alunosRaw),
      ])
      return {
        perfil: 'admin',
        horarios: [],
        proximaAula: null,
        professores,
        alunos,
      }
    }

    return {
      perfil: 'sem-vinculo',
      horarios: [],
      proximaAula: null,
      professores: [],
      alunos: [],
    }
  }, [eAdmin, eProfessor])

  const { data, loading, error, execute } = useAsyncData(carregarInicial)

  const perfil = data?.perfil || 'aluno'
  const horariosAtivos = useMemo(
    () => (horariosAdmin !== null ? horariosAdmin : data?.horarios || []),
    [horariosAdmin, data?.horarios]
  )
  const proximaAula = data?.proximaAula || null

  const horariosPorDia = useMemo(() => {
    const mapa = {}
    for (const dia of DIAS_SEMANA) {
      mapa[dia.key] = []
    }
    for (const item of horariosAtivos) {
      if (mapa[item.dia_semana]) {
        mapa[item.dia_semana].push(item)
      }
    }
    for (const dia of DIAS_SEMANA) {
      mapa[dia.key].sort((a, b) =>
        String(a.horario_inicio || '').localeCompare(
          String(b.horario_inicio || '')
        )
      )
    }
    return mapa
  }, [horariosAtivos])

  async function handleConsultarAdmin(tipo, id) {
    setFiltroAdminTipo(tipo)
    setFiltroAdminId(id)
    setErroAdmin('')

    if (!id) {
      setHorariosAdmin([])
      return
    }

    setCarregandoAdmin(true)
    try {
      const lista =
        tipo === 'professor'
          ? await obterHorariosProfessor(id)
          : await obterHorariosAluno(id)
      setHorariosAdmin(lista)
    } catch {
      setErroAdmin('Não foi possível carregar os horários selecionados.')
    } finally {
      setCarregandoAdmin(false)
    }
  }

  const subtitulo =
    perfil === 'professor'
      ? 'Cronograma semanal de turmas sob sua responsabilidade.'
      : perfil === 'admin'
        ? 'Consulta semanal de horários por professor ou aluno.'
        : 'Cronograma semanal de aulas e salas do semestre vigente.'

  return (
    <div className="grade-horarios">
      <header className="grade-horarios__header-card">
        <Breadcrumb
          items={
            eProfessor || eAdmin || perfil === 'professor' || perfil === 'admin'
              ? [
                  { label: 'Portal Acadêmico', to: PATHS.inicio },
                  { label: 'Grade de Horários' },
                ]
              : [
                  { label: 'Portal Acadêmico', to: PATHS.inicio },
                  { label: 'Minhas Disciplinas', to: PATHS.minhasDisciplinas },
                  { label: 'Grade de Horários' },
                ]
          }
        />
        <div className="grade-horarios__header-row">
          <div>
            <h1 className="grade-horarios__title">Grade de Horários</h1>
            <p className="grade-horarios__subtitle">{subtitulo}</p>
          </div>
          {perfil === 'professor' && (
            <span className="grade-horarios__perfil-badge">
              Visão Docente
            </span>
          )}
          {perfil === 'admin' && (
            <span className="grade-horarios__perfil-badge">
              Visão Coordenação
            </span>
          )}
        </div>
      </header>

      {/* Seletor para Admin sem vínculo próprio de aluno/professor */}
      {!loading && !error && perfil === 'admin' && (
        <section
          className="grade-horarios__admin-bar"
          aria-label="Filtro de horários"
        >
          <div className="grade-horarios__admin-field">
            <label
              htmlFor="grade-admin-tipo"
              className="grade-horarios__admin-label"
            >
              Consultar por
            </label>
            <select
              id="grade-admin-tipo"
              className="grade-horarios__admin-select"
              value={filtroAdminTipo}
              onChange={(e) => {
                setFiltroAdminTipo(e.target.value)
                setFiltroAdminId('')
                setHorariosAdmin([])
              }}
            >
              <option value="professor">Professor</option>
              <option value="aluno">Aluno</option>
            </select>
          </div>

          <div className="grade-horarios__admin-field grade-horarios__admin-field--grow">
            <label
              htmlFor="grade-admin-alvo"
              className="grade-horarios__admin-label"
            >
              {filtroAdminTipo === 'professor'
                ? 'Selecionar professor'
                : 'Selecionar aluno'}
            </label>
            <select
              id="grade-admin-alvo"
              className="grade-horarios__admin-select"
              value={filtroAdminId}
              onChange={(e) =>
                handleConsultarAdmin(filtroAdminTipo, e.target.value)
              }
            >
              <option value="">Selecione...</option>
              {(filtroAdminTipo === 'professor'
                ? data?.professores || []
                : data?.alunos || []
              ).map((item) => (
                <option key={item.id} value={item.id}>
                  {item.nome
                    ? `${item.nome} (${item.matricula_id || 'Sem matrícula'})`
                    : item.matricula_id || 'Sem identificação'}
                </option>
              ))}
            </select>
          </div>
        </section>
      )}

      {/* Destaque da Próxima Aula (Aluno) */}
      {!loading && !error && perfil === 'aluno' && proximaAula && (
        <section
          className="grade-horarios__proxima-card"
          aria-label="Próxima aula"
        >
          <div className="grade-horarios__proxima-info">
            <span className="grade-horarios__proxima-badge">Próxima aula</span>
            <h2 className="grade-horarios__proxima-titulo">
              {proximaAula.disciplina}
            </h2>
            <div className="grade-horarios__proxima-meta">
              <span className="grade-horarios__meta-item">
                <ClockIcon size={14} aria-hidden="true" />
                {formatarDataHoraProximaAula(proximaAula.data)}
                {proximaAula.horario_fim
                  ? ` – ${formatarHora(proximaAula.horario_fim)}`
                  : ''}
              </span>
              {proximaAula.local && (
                <span className="grade-horarios__meta-item">
                  <MapPinIcon size={14} aria-hidden="true" />
                  {proximaAula.local}
                </span>
              )}
            </div>
          </div>

          {proximaAula.turma_id && (
            <Button
              variant="outline"
              size="sm"
              to={turmaPath(proximaAula.turma_id)}
            >
              Acessar turma
            </Button>
          )}
        </section>
      )}

      {/* Estados */}
      {loading || carregandoAdmin ? (
        <div className="grade-horarios__grid" aria-busy="true">
          {DIAS_SEMANA.map((dia) => (
            <div key={dia.key} className="grade-horarios__dia-col">
              <div className="grade-horarios__dia-header">
                <span className="grade-horarios__dia-nome">{dia.key}</span>
              </div>
              <div className="grade-horarios__skeleton" />
              <div className="grade-horarios__skeleton" />
            </div>
          ))}
        </div>
      ) : error || erroAdmin ? (
        <div className="grade-horarios__state grade-horarios__state--error">
          <p className="grade-horarios__state-text">
            {erroAdmin || 'Não foi possível carregar a grade de horários.'}
          </p>
          <Button variant="outline" size="sm" onClick={() => execute()}>
            Tentar novamente
          </Button>
        </div>
      ) : perfil === 'admin' && !filtroAdminId ? (
        <div className="grade-horarios__empty">
          <h2 className="grade-horarios__empty-title">
            Selecione um professor ou aluno acima para consultar a grade semanal.
          </h2>
          <p className="grade-horarios__empty-desc">
            Escolha o perfil e o nome no filtro superior para visualizar os horários alocados.
          </p>
        </div>
      ) : horariosAtivos.length === 0 ? (
        <div className="grade-horarios__empty">
          <h2 className="grade-horarios__empty-title">
            Nenhuma aula cadastrada para esta semana.
          </h2>
          <p className="grade-horarios__empty-desc">
            Os horários aparecerão aqui assim que suas turmas forem alocadas.
          </p>
        </div>
      ) : (
        <>
          {/* Seletor de dia no mobile */}
          <div
            className="grade-horarios__mobile-tabs"
            role="tablist"
            aria-label="Dia da semana"
          >
            {DIAS_SEMANA.map((dia) => (
              <button
                key={dia.key}
                type="button"
                role="tab"
                aria-selected={diaMobile === dia.key}
                className={`grade-horarios__mobile-pill ${
                  diaMobile === dia.key
                    ? 'grade-horarios__mobile-pill--active'
                    : ''
                }`}
                onClick={() => setDiaMobile(dia.key)}
              >
                {dia.short}
              </button>
            ))}
          </div>

          {/* Grade semanal de 5 colunas */}
          <div className="grade-horarios__grid">
            {DIAS_SEMANA.map((dia) => {
              const aulas = horariosPorDia[dia.key] || []
              const ocultoMobile = diaMobile !== dia.key
              return (
                <section
                  key={dia.key}
                  className={`grade-horarios__dia-col ${
                    ocultoMobile ? 'grade-horarios__dia-col--hidden-mobile' : ''
                  }`}
                  aria-label={dia.key}
                >
                  <div className="grade-horarios__dia-header">
                    <h2 className="grade-horarios__dia-nome">{dia.key}</h2>
                    <span className="grade-horarios__dia-count">
                      {aulas.length} {aulas.length === 1 ? 'aula' : 'aulas'}
                    </span>
                  </div>

                  {aulas.length === 0 ? (
                    <p className="grade-horarios__sem-aulas">Sem aulas</p>
                  ) : (
                    <div className="grade-horarios__aulas-list">
                      {aulas.map((aula) => {
                        const ehProxima = ehProximaAulaCorrespondente(
                          aula,
                          proximaAula
                        )
                        const nomeTurma =
                          aula.turma?.materia ||
                          aula.turma?.nome ||
                          'Disciplina'
                        const nomeProfessor = aula.professor?.nome

                        return (
                          <article
                            key={aula.id}
                            className={`grade-horarios__aula-card ${
                              ehProxima
                                ? 'grade-horarios__aula-card--proxima'
                                : ''
                            }`}
                          >
                            <div className="grade-horarios__aula-top">
                              <span className="grade-horarios__aula-hora">
                                {formatarHora(aula.horario_inicio)} –{' '}
                                {formatarHora(aula.horario_fim)}
                              </span>
                              {ehProxima && (
                                <span className="grade-horarios__proxima-tag">
                                  Próxima
                                </span>
                              )}
                            </div>

                            {aula.turma?.id ? (
                              <Link
                                to={turmaPath(aula.turma.id)}
                                className="grade-horarios__aula-disciplina-link"
                              >
                                <h3 className="grade-horarios__aula-disciplina">
                                  {nomeTurma}
                                </h3>
                              </Link>
                            ) : (
                              <h3 className="grade-horarios__aula-disciplina">
                                {nomeTurma}
                              </h3>
                            )}

                            {aula.local && (
                              <span className="grade-horarios__aula-meta">
                                {aula.local}
                              </span>
                            )}
                            {nomeProfessor && (
                              <span className="grade-horarios__aula-meta">
                                Prof. {nomeProfessor}
                              </span>
                            )}
                          </article>
                        )
                      })}
                    </div>
                  )}
                </section>
              )
            })}
          </div>
        </>
      )}
    </div>
  )
}

export default GradeHorarios
