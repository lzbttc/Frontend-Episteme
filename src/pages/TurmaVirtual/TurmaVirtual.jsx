import { useState, useCallback } from 'react'
import { Link, useParams } from 'react-router-dom'
import { usePageTitle } from '../../hooks/usePageTitle'
import { useAuth } from '../../hooks/useAuth'
import { PATHS } from '../../routes/paths'

import Button from '../../components/Button/Button'
import GaugeCard from '../../components/GaugeCard/GaugeCard'
import ActivityCard from '../../components/ActivityCard/ActivityCard'
import ModuleCard from '../../components/ModuleCard/ModuleCard'
import NoticeCard from '../../components/NoticeCard/NoticeCard'
import ResourceItem from '../../components/ResourceItem/ResourceItem'
import SectionHeading from '../../components/SectionHeading/SectionHeading'
import Modal from '../../components/Modal/Modal'
import Input from '../../components/Input/Input'
import {
  ChevronRightSmallIcon,
  UserFilledIcon,
  ClockSolidIcon,
  BuildingIcon,
  MegaphoneIcon,
  LinkIcon,
} from '../../components/icons'

import { useAsyncData } from '../../hooks/useAsyncData'
import {
  obterTurma,
  registrarAcessoMaterial,
  enviarEntregaAtividade,
  baixarMaterial,
  criarAtividade,
  criarAvisoTurma,
  criarModulo,
  listarAlunosDaTurma,
  listarAvaliacoesTurma,
  criarAvaliacaoTurma,
  lancarNotaAvaliacao,
  registrarChamadaTurma,
} from '../../services/turmaService'
import { ErroApi } from '../../services/apiClient'

import './TurmaVirtual.css'

function formatarDataBr(valor) {
  if (!valor) return ''
  const texto = String(valor).trim()
  const matchIso = /^(\d{4})-(\d{2})-(\d{2})/.exec(texto)
  if (matchIso) {
    return `${matchIso[3]}/${matchIso[2]}/${matchIso[1]}`
  }
  const parsed = new Date(texto)
  if (Number.isNaN(parsed.getTime())) return texto
  return parsed.toLocaleDateString('pt-BR')
}

function formatarTipoAvaliacao(tipo) {
  if (!tipo) return 'Avaliação'
  const mapa = {
    prova: 'Prova',
    trabalho: 'Trabalho',
    seminario: 'Seminário',
    exercicio: 'Exercício',
    atividade: 'Atividade',
    projeto: 'Projeto',
  }
  const chave = String(tipo).trim().toLowerCase()
  return mapa[chave] || `${chave.charAt(0).toUpperCase()}${chave.slice(1)}`
}

function TurmaVirtual() {
  usePageTitle('Turma Virtual')
  const { disciplinaId } = useParams()
  const { aluno, eProfessor, eAdmin } = useAuth()
  const ehDocente = eProfessor || eAdmin
  const targetId = disciplinaId || ''

  const carregarTurma = useCallback(async () => {
    if (!targetId) return null
    const [turmaData, avaliacoesData] = await Promise.all([
      obterTurma(targetId, { ehDocente }),
      listarAvaliacoesTurma(targetId).catch(() => ({
        avaliacoes: [],
        somaPesos: 0,
      })),
    ])
    if (!turmaData) return null
    return {
      ...turmaData,
      avaliacoes: avaliacoesData.avaliacoes,
      somaPesos: avaliacoesData.somaPesos,
    }
  }, [targetId, ehDocente])
  const {
    data: turma,
    loading,
    error,
    execute,
  } = useAsyncData(carregarTurma, [targetId, ehDocente])

  const [activeTab, setActiveTab] = useState('overview')
  const [feedbackMessage, setFeedbackMessage] = useState('')
  const [atividadeSelecionada, setAtividadeSelecionada] = useState(null)
  const [arquivoEntrega, setArquivoEntrega] = useState(null)
  const [enviandoEntrega, setEnviandoEntrega] = useState(false)
  const [modalNovaAtividade, setModalNovaAtividade] = useState(false)
  const [novaAtividade, setNovaAtividade] = useState({
    titulo: '',
    descricao: '',
    tipo: 'exercicio',
    prazo: '',
    pontos: '',
  })
  const [salvandoAtividade, setSalvandoAtividade] = useState(false)
  const [modalNovoAviso, setModalNovoAviso] = useState(false)
  const [novoAviso, setNovoAviso] = useState({ titulo: '', mensagem: '' })
  const [salvandoAviso, setSalvandoAviso] = useState(false)

  const [modalNovaAvaliacao, setModalNovaAvaliacao] = useState(false)
  const [novaAvaliacao, setNovaAvaliacao] = useState({
    nome: '',
    tipo: 'prova',
    data: new Date().toISOString().slice(0, 10),
    peso: '1',
  })
  const [salvandoAvaliacao, setSalvandoAvaliacao] = useState(false)

  const [modalLancarNota, setModalLancarNota] = useState(false)
  const [notaForm, setNotaForm] = useState({
    avaliacaoId: '',
    alunoId: '',
    valor: '',
  })
  const [salvandoNota, setSalvandoNota] = useState(false)

  const [modalChamada, setModalChamada] = useState(false)
  const [chamadaData, setChamadaData] = useState(
    new Date().toISOString().slice(0, 10)
  )
  const [alunosDaTurma, setAlunosDaTurma] = useState([])
  const [alunosSelecionados, setAlunosSelecionados] = useState([])
  const [buscaAluno, setBuscaAluno] = useState('')
  const [carregandoAlunos, setCarregandoAlunos] = useState(false)
  const [salvandoChamada, setSalvandoChamada] = useState(false)
  const [modalNovoModulo, setModalNovoModulo] = useState(false)
  const [novoModuloTitulo, setNovoModuloTitulo] = useState('')
  const [salvandoModulo, setSalvandoModulo] = useState(false)

  const rotaVoltar = ehDocente
    ? PATHS.gerenciamentoTurmas
    : PATHS.minhasDisciplinas
  const labelVoltar = ehDocente ? 'Minhas Turmas' : 'Minhas disciplinas'

  if (loading) {
    return (
      <div className="turma-virtual turma-virtual--loading">
        <p>Carregando turma virtual...</p>
      </div>
    )
  }

  if (error || !turma) {
    return (
      <div className="turma-virtual turma-virtual--not-found">
        <div className="turma-virtual__not-found-card">
          <h1>Turma não encontrada</h1>
          <p>
            A disciplina solicitada não existe ou não está disponível para este
            semestre.
          </p>
          <Button to={rotaVoltar} variant="primary" size="md">
            {ehDocente ? 'Voltar para Minhas Turmas' : 'Ver minhas disciplinas'}
          </Button>
        </div>
      </div>
    )
  }

  const {
    discipline,
    metrics,
    modules,
    activities,
    notices,
    resources,
    avaliacoes = [],
    somaPesos = 0,
  } = turma
  const totalContentItems = modules.reduce((sum, m) => sum + m.items.length, 0)

  const pendingActivities = activities.filter(
    (activity) => activity.status !== 'completed'
  ).length

  const gauges = [
    {
      id: 'average',
      value: metrics.average.toLocaleString('pt-BR', {
        minimumFractionDigits: 1,
      }),
      label: 'MÉDIA GERAL',
      percentage: Math.round(metrics.average * 10),
    },
    {
      id: 'attendance',
      value: `${metrics.attendance}%`,
      label: 'FREQUÊNCIA',
      percentage: metrics.attendance,
    },
    {
      id: 'pending',
      value: String(pendingActivities),
      label: 'PENDÊNCIAS',
      percentage: activities.length
        ? Math.round((pendingActivities / activities.length) * 100)
        : 0,
    },
  ]

  const tabs = [
    { id: 'overview', label: 'Visão geral' },
    { id: 'content', label: `Conteúdos & Aulas (${totalContentItems})` },
    { id: 'activities', label: `Atividades & Tarefas (${activities.length})` },
    { id: 'assessments', label: `Avaliações (${avaliacoes.length})` },
    { id: 'notices', label: `Avisos (${notices.length})` },
  ]

  const infoDepartamentoCampus = [discipline.department, discipline.campus]
    .filter(Boolean)
    .join(' / ')

  async function handleMaterialAction(item) {
    try {
      if (!ehDocente) {
        await registrarAcessoMaterial(item.id)
      }
      if (item.type === 'file') {
        const arquivo = await baixarMaterial(item.id)
        const url = URL.createObjectURL(arquivo)
        window.open(url, '_blank', 'noopener,noreferrer')
        setTimeout(() => URL.revokeObjectURL(url), 60000)
      }
      setFeedbackMessage(`Acesso ao material "${item.title}" registrado.`)
    } catch (err) {
      const mensagem =
        err instanceof ErroApi
          ? err.message
          : 'Não foi possível acessar o material.'
      setFeedbackMessage(mensagem)
    }
  }

  function handleActivityAction(activity) {
    setArquivoEntrega(null)
    setAtividadeSelecionada(activity)
  }

  async function handleConfirmarEntrega(e) {
    e.preventDefault()
    if (!atividadeSelecionada) return
    setEnviandoEntrega(true)
    try {
      await enviarEntregaAtividade(atividadeSelecionada.id, arquivoEntrega)
      setFeedbackMessage(
        `Entrega da atividade "${atividadeSelecionada.title}" registrada com sucesso.`
      )
      setAtividadeSelecionada(null)
      setArquivoEntrega(null)
      execute()
    } catch (err) {
      const mensagem =
        err instanceof ErroApi
          ? err.message
          : 'Não foi possível registrar a entrega da atividade.'
      setFeedbackMessage(mensagem)
    } finally {
      setEnviandoEntrega(false)
    }
  }

  async function handleCriarAtividade(e) {
    e.preventDefault()
    if (!novaAtividade.titulo.trim()) return
    setSalvandoAtividade(true)
    try {
      await criarAtividade(targetId, {
        titulo: novaAtividade.titulo.trim(),
        descricao: novaAtividade.descricao.trim() || undefined,
        tipo: novaAtividade.tipo,
        prazo: novaAtividade.prazo || undefined,
        pontos: novaAtividade.pontos ? Number(novaAtividade.pontos) : undefined,
      })
      setFeedbackMessage('Atividade publicada com sucesso.')
      setModalNovaAtividade(false)
      setNovaAtividade({
        titulo: '',
        descricao: '',
        tipo: 'exercicio',
        prazo: '',
        pontos: '',
      })
      execute()
    } catch (err) {
      const mensagem =
        err instanceof ErroApi
          ? err.message
          : 'Não foi possível publicar a atividade.'
      setFeedbackMessage(mensagem)
    } finally {
      setSalvandoAtividade(false)
    }
  }

  async function handleCriarAviso(e) {
    e.preventDefault()
    if (!novoAviso.titulo.trim() || !novoAviso.mensagem.trim()) return
    setSalvandoAviso(true)
    try {
      await criarAvisoTurma(targetId, {
        autor: aluno?.name || 'Docente',
        data: new Date().toISOString().slice(0, 10),
        titulo: novoAviso.titulo.trim(),
        mensagem: novoAviso.mensagem.trim(),
      })
      setFeedbackMessage('Aviso publicado na turma com sucesso.')
      setModalNovoAviso(false)
      setNovoAviso({ titulo: '', mensagem: '' })
      execute()
    } catch (err) {
      setFeedbackMessage(
        err instanceof ErroApi
          ? err.message
          : 'Não foi possível publicar o aviso.'
      )
    } finally {
      setSalvandoAviso(false)
    }
  }

  async function handleCriarAvaliacao(e) {
    e.preventDefault()
    if (!novaAvaliacao.nome.trim()) return
    setSalvandoAvaliacao(true)
    try {
      await criarAvaliacaoTurma(targetId, {
        nome: novaAvaliacao.nome.trim(),
        tipo: novaAvaliacao.tipo,
        data: novaAvaliacao.data,
        peso: Number(novaAvaliacao.peso || 1),
      })
      setFeedbackMessage('Avaliação criada com sucesso.')
      setModalNovaAvaliacao(false)
      setNovaAvaliacao({
        nome: '',
        tipo: 'prova',
        data: new Date().toISOString().slice(0, 10),
        peso: '1',
      })
      execute()
    } catch (err) {
      setFeedbackMessage(
        err instanceof ErroApi
          ? err.message
          : 'Não foi possível criar a avaliação.'
      )
    } finally {
      setSalvandoAvaliacao(false)
    }
  }

  async function handleLancarNota(e) {
    e.preventDefault()
    if (!notaForm.avaliacaoId || !notaForm.alunoId.trim() || notaForm.valor === '')
      return
    setSalvandoNota(true)
    try {
      await lancarNotaAvaliacao(
        notaForm.avaliacaoId,
        notaForm.alunoId.trim(),
        Number(notaForm.valor)
      )
      setFeedbackMessage('Nota registrada com sucesso.')
      setModalLancarNota(false)
      setNotaForm({ avaliacaoId: '', alunoId: '', valor: '' })
      execute()
    } catch (err) {
      setFeedbackMessage(
        err instanceof ErroApi
          ? err.message
          : 'Não foi possível lançar a nota.'
      )
    } finally {
      setSalvandoNota(false)
    }
  }

  async function handleRegistrarChamada(e) {
    e.preventDefault()
    if (!alunosSelecionados.length) return
    setSalvandoChamada(true)
    try {
      await registrarChamadaTurma(targetId, {
        data: chamadaData,
        presencas: alunosSelecionados.map((aluno_id) => ({ aluno_id, presente: true })),
      })
      setFeedbackMessage('Chamada de presença registrada com sucesso.')
      setModalChamada(false)
      setAlunosSelecionados([])
    } catch (err) {
      setFeedbackMessage(
        err instanceof ErroApi
          ? err.message
          : 'Não foi possível registrar a chamada de presença.'
      )
    } finally {
      setSalvandoChamada(false)
    }
  }

  async function abrirChamada() {
    setModalChamada(true)
    setBuscaAluno('')
    setCarregandoAlunos(true)
    try {
      setAlunosDaTurma(await listarAlunosDaTurma(targetId))
    } catch (err) {
      setFeedbackMessage(err instanceof ErroApi ? err.message : 'Não foi possível carregar os estudantes da turma.')
    } finally {
      setCarregandoAlunos(false)
    }
  }

  async function handleCriarModulo(e) {
    e.preventDefault()
    if (!novoModuloTitulo.trim()) return
    setSalvandoModulo(true)
    try {
      await criarModulo(targetId, { titulo: novoModuloTitulo.trim() })
      setFeedbackMessage('Módulo criado com sucesso.')
      setNovoModuloTitulo('')
      setModalNovoModulo(false)
      execute()
    } catch (err) {
      setFeedbackMessage(err instanceof ErroApi ? err.message : 'Não foi possível criar o módulo.')
    } finally {
      setSalvandoModulo(false)
    }
  }

  function handleResourceAction(resource) {
    if (resource.type === 'link' && /^https?:\/\//i.test(resource.title)) {
      window.open(resource.title, '_blank', 'noopener,noreferrer')
    }
  }

  function handleTabChange(tabId) {
    setActiveTab(tabId)
    setFeedbackMessage('')
  }

  return (
    <div className="turma-virtual">
      {/* 1. Course header card */}
      <section className="turma-virtual__course-card">
        <nav className="turma-virtual__breadcrumb" aria-label="Navegação">
          <Link to={PATHS.inicio}>Portal Acadêmico</Link>
          <span
            className="turma-virtual__breadcrumb-separator"
            aria-hidden="true"
          >
            <ChevronRightSmallIcon size={10} />
          </span>
          <Link to={rotaVoltar}>{labelVoltar}</Link>
          <span
            className="turma-virtual__breadcrumb-separator"
            aria-hidden="true"
          >
            <ChevronRightSmallIcon size={10} />
          </span>
          <span>{discipline.name}</span>
          {discipline.semester && (
            <>
              <span
                className="turma-virtual__breadcrumb-separator"
                aria-hidden="true"
              >
                <ChevronRightSmallIcon size={10} />
              </span>
              <span aria-current="page">Turma {discipline.semester}</span>
            </>
          )}
        </nav>

        <div
          className={`turma-virtual__course-main ${
            ehDocente ? 'turma-virtual__course-main--docente' : ''
          }`.trim()}
        >
          <div className="turma-virtual__course-info">
            <h1 className="turma-virtual__course-title">{discipline.name}</h1>

            {discipline.professor && (
              <p className="turma-virtual__detail">
                <UserFilledIcon size={11} />
                {discipline.professor}
                {infoDepartamentoCampus ? ` (${infoDepartamentoCampus})` : ''}
              </p>
            )}

            {discipline.schedule && (
              <p className="turma-virtual__detail">
                <ClockSolidIcon size={14} />
                {discipline.schedule}
              </p>
            )}

            {discipline.room && (
              <p className="turma-virtual__detail">
                <BuildingIcon size={12} />
                {discipline.room}
              </p>
            )}

            {discipline.code && (
              <p className="turma-virtual__course-code">
                Código: {discipline.code}
              </p>
            )}
          </div>

          <div className="turma-virtual__course-side">
            {ehDocente ? (
              <div className="turma-virtual__course-actions">
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => setModalNovaAtividade(true)}
                >
                  + Nova atividade
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setModalNovaAvaliacao(true)}
                >
                  + Avaliação
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={abrirChamada}
                >
                  Chamada
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setModalNovoAviso(true)}
                >
                  + Aviso
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setModalNovoModulo(true)}
                >
                  + Módulo
                </Button>
              </div>
            ) : (
              <div className="turma-virtual__gauges">
                {gauges.map((gauge) => (
                  <GaugeCard
                    key={gauge.id}
                    value={gauge.value}
                    label={gauge.label}
                    percentage={gauge.percentage}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 2. Feedback message */}
      {feedbackMessage && (
        <div
          className="turma-virtual__feedback"
          role="status"
          aria-live="polite"
        >
          <p>{feedbackMessage}</p>

          <button
            type="button"
            onClick={() => setFeedbackMessage('')}
            aria-label="Fechar mensagem"
          >
            ×
          </button>
        </div>
      )}

      {/* 3. Navigation tabs */}
      <div
        className="turma-virtual__tabs"
        role="tablist"
        aria-label="Seções da turma"
      >
        {tabs.map((tab) => (
          <button
            key={tab.id}
            id={`turma-tab-${tab.id}`}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            aria-controls={`turma-panel-${tab.id}`}
            className={`turma-virtual__tab ${
              activeTab === tab.id ? 'turma-virtual__tab--active' : ''
            }`}
            onClick={() => handleTabChange(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* 4. Content grid */}
      <div
        id={`turma-panel-${activeTab}`}
        role="tabpanel"
        aria-labelledby={`turma-tab-${activeTab}`}
        className="turma-virtual__content-grid"
      >
        {/* Main column */}
        <div className="turma-virtual__main-column">
          {(activeTab === 'overview' || activeTab === 'content') && (
            <section className="turma-virtual__content-panel">
              <SectionHeading
                title={
                  activeTab === 'overview'
                    ? 'Conteúdos Recentes'
                    : 'Conteúdos & Aulas'
                }
                subtitle={
                  ehDocente
                    ? 'Cronograma e materiais publicados na turma'
                    : 'Cronograma e materiais disponibilizados pelo docente'
                }
                actionLabel={
                  activeTab === 'overview' ? 'Ver todas as aulas' : undefined
                }
                onAction={() => handleTabChange('content')}
              />

              {ehDocente && activeTab === 'content' && (
                <div className="turma-virtual__module-actions">
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => setModalNovoModulo(true)}
                  >
                    + Novo módulo
                  </Button>
                </div>
              )}

              {modules.length === 0 ? (
                <p className="turma-virtual__empty">
                  Nenhum conteúdo publicado nesta turma até o momento.
                </p>
              ) : (
                <div className="turma-virtual__module-list">
                  {(activeTab === 'overview'
                    ? modules.slice(0, 2)
                    : modules
                  ).map((module) => (
                    <ModuleCard
                      key={module.id}
                      module={module}
                      defaultExpanded={
                        activeTab === 'overview'
                          ? module.status !== 'completed'
                          : false
                      }
                      onMaterialAction={handleMaterialAction}
                    />
                  ))}
                </div>
              )}
            </section>
          )}

          {(activeTab === 'overview' || activeTab === 'activities') && (
            <section className="turma-virtual__content-panel">
              <SectionHeading
                title="Atividades da Disciplina"
                subtitle={
                  ehDocente
                    ? 'Gerencie atividades avaliativas e prazos da turma'
                    : 'Quadro unificado de tarefas avaliativas e estudos autônomos'
                }
                actionLabel={activeTab === 'overview' ? 'Ver todas' : undefined}
                onAction={() => handleTabChange('activities')}
              />

              {activities.length === 0 ? (
                <p className="turma-virtual__empty">
                  Nenhuma atividade cadastrada nesta turma até o momento.
                </p>
              ) : (
                <div className="turma-virtual__activity-list">
                  {(activeTab === 'overview'
                    ? activities.slice(0, 2)
                    : activities
                  ).map((activity) => (
                    <ActivityCard
                      key={activity.id}
                      activity={activity}
                      onAction={handleActivityAction}
                    />
                  ))}
                </div>
              )}
            </section>
          )}

          {activeTab === 'assessments' && (
            <section className="turma-virtual__content-panel">
              <SectionHeading
                title="Avaliações & Notas"
                subtitle={`Soma de pesos cadastrados: ${somaPesos}`}
                actionLabel={ehDocente ? '+ Nova avaliação' : undefined}
                onAction={
                  ehDocente ? () => setModalNovaAvaliacao(true) : undefined
                }
              />

              {avaliacoes.length === 0 ? (
                <p className="turma-virtual__empty">
                  Nenhuma avaliação cadastrada nesta turma até o momento.
                </p>
              ) : (
                <div className="turma-virtual__assessment-list">
                  {avaliacoes.map((av) => (
                    <article
                      key={av.id}
                      className="turma-virtual__assessment-card"
                    >
                      <div className="turma-virtual__assessment-header">
                        <span className="turma-virtual__assessment-type">
                          {formatarTipoAvaliacao(av.tipo)}
                        </span>
                        {av.data && (
                          <span className="turma-virtual__assessment-date">
                            {formatarDataBr(av.data)}
                          </span>
                        )}
                      </div>

                      <div className="turma-virtual__assessment-body">
                        <div className="turma-virtual__assessment-info">
                          <h3 className="turma-virtual__assessment-title">
                            {av.nome}
                          </h3>
                          <p className="turma-virtual__assessment-meta">
                            Peso: {av.peso}
                          </p>
                        </div>

                        {ehDocente && (
                          <Button
                            variant="primary"
                            size="sm"
                            onClick={() => {
                              setNotaForm({
                                avaliacaoId: av.id,
                                alunoId: '',
                                valor: '',
                              })
                              setModalLancarNota(true)
                            }}
                          >
                            Lançar / Corrigir nota
                          </Button>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          )}

          {activeTab === 'notices' && (
            <section className="turma-virtual__content-panel">
              <SectionHeading
                title="Avisos"
                subtitle="Comunicados da disciplina"
              />

              {notices.length === 0 ? (
                <p className="turma-virtual__empty">
                  Nenhum aviso publicado nesta turma.
                </p>
              ) : (
                <div className="turma-virtual__notice-list">
                  {notices.map((notice) => (
                    <NoticeCard key={notice.id} notice={notice} />
                  ))}
                </div>
              )}
            </section>
          )}
        </div>

        {/* Side column */}
        <aside className="turma-virtual__side-column">
          {/* Notice board */}
          <section className="turma-virtual__notice-board">
            <header className="turma-virtual__notice-heading">
              <span className="turma-virtual__notice-heading-icon">
                <MegaphoneIcon size={17} />
              </span>

              <h2>Mural de Avisos</h2>
            </header>

            {notices.length === 0 ? (
              <p className="turma-virtual__empty">Nenhum aviso publicado.</p>
            ) : (
              <div className="turma-virtual__side-notices">
                {notices.slice(0, 2).map((notice) => (
                  <NoticeCard key={notice.id} notice={notice} />
                ))}
              </div>
            )}
          </section>

          {/* Resources & links */}
          {resources.length > 0 && (
            <section className="turma-virtual__resource-panel">
              <header className="turma-virtual__resource-heading">
                <LinkIcon size={17} />

                <h2>Recursos & Links Úteis</h2>
              </header>

              <div className="turma-virtual__resource-list">
                {resources.map((resource) => (
                  <ResourceItem
                    key={resource.id}
                    resource={resource}
                    onAction={
                      resource.type === 'link'
                        ? handleResourceAction
                        : undefined
                    }
                  />
                ))}
              </div>
            </section>
          )}
        </aside>
      </div>

      {/* Modal de detalhe e entrega de atividade */}
      <Modal
        isOpen={Boolean(atividadeSelecionada)}
        onClose={() => setAtividadeSelecionada(null)}
        title={atividadeSelecionada?.title || 'Detalhes da atividade'}
      >
        {atividadeSelecionada && (
          <form onSubmit={handleConfirmarEntrega}>
            <p style={{ marginBottom: '0.75rem' }}>
              {atividadeSelecionada.details ||
                'Consulte as instruções da atividade e realize a entrega abaixo.'}
            </p>
            {atividadeSelecionada.dueAt && (
              <p style={{ marginBottom: '0.75rem', fontSize: '0.875rem' }}>
                <strong>Prazo:</strong>{' '}
                {new Date(atividadeSelecionada.dueAt).toLocaleString('pt-BR')}
              </p>
            )}
            {atividadeSelecionada.points != null && (
              <p style={{ marginBottom: '0.75rem', fontSize: '0.875rem' }}>
                <strong>Pontuação:</strong> {atividadeSelecionada.points} pts
              </p>
            )}

            {!ehDocente && (
              <div style={{ marginBottom: '1rem' }}>
                <label
                  htmlFor="entrega-arquivo"
                  style={{ display: 'block', marginBottom: '0.35rem', fontWeight: 500 }}
                >
                  Anexar arquivo (opcional)
                </label>
            <label className="turma-virtual__file-picker" htmlFor="entrega-arquivo">
              <span>{arquivoEntrega?.name || 'Escolher arquivo'}</span>
              <span className="turma-virtual__file-picker-hint">PDF, DOC ou imagem</span>
            </label>
            <input
                  id="entrega-arquivo"
                  type="file"
                  className="turma-virtual__file-input"
                  onChange={(e) => setArquivoEntrega(e.target.files?.[0] || null)}
                />
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setAtividadeSelecionada(null)}
              >
                Fechar
              </Button>
              {!ehDocente && (
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  disabled={enviandoEntrega}
                >
                  {enviandoEntrega ? 'Enviando...' : 'Enviar entrega'}
                </Button>
              )}
            </div>
          </form>
        )}
      </Modal>

      {/* Modal docente para publicar nova atividade */}
      <Modal
        isOpen={modalNovaAtividade}
        onClose={() => setModalNovaAtividade(false)}
        title="Nova atividade"
      >
        <form onSubmit={handleCriarAtividade} style={{ display: 'grid', gap: '0.75rem' }}>
          <Input
            label="Título"
            value={novaAtividade.titulo}
            placeholder="Ex.: Lista de exercícios 01"
            onChange={(e) =>
              setNovaAtividade((prev) => ({ ...prev, titulo: e.target.value }))
            }
            required
          />
          <Input
            label="Descrição"
            value={novaAtividade.descricao}
            placeholder="Descreva as orientações e critérios da atividade"
            onChange={(e) =>
              setNovaAtividade((prev) => ({
                ...prev,
                descricao: e.target.value,
              }))
            }
          />
          <Input
            label="Prazo (YYYY-MM-DD)"
            type="date"
            value={novaAtividade.prazo}
            placeholder="Selecione a data limite"
            onChange={(e) =>
              setNovaAtividade((prev) => ({ ...prev, prazo: e.target.value }))
            }
          />
          <Input
            label="Pontos"
            type="number"
            value={novaAtividade.pontos}
            placeholder="Ex.: 10"
            onChange={(e) =>
              setNovaAtividade((prev) => ({ ...prev, pontos: e.target.value }))
            }
          />
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setModalNovaAtividade(false)}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={salvandoAtividade}
            >
              {salvandoAtividade ? 'Publicando...' : 'Publicar atividade'}
            </Button>
          </div>
        </form>
      </Modal>
      {/* Modal docente para publicar aviso (SA-23) */}
      <Modal
        isOpen={modalNovoAviso}
        onClose={() => setModalNovoAviso(false)}
        title="Novo aviso da turma"
      >
        <form onSubmit={handleCriarAviso} style={{ display: 'grid', gap: '0.75rem' }}>
          <Input
            label="Título"
            value={novoAviso.titulo}
            placeholder="Ex.: Alteração no horário da aula"
            onChange={(e) =>
              setNovoAviso((prev) => ({ ...prev, titulo: e.target.value }))
            }
            required
          />
          <Input
            label="Mensagem"
            value={novoAviso.mensagem}
            placeholder="Escreva o aviso que será publicado para a turma"
            onChange={(e) =>
              setNovoAviso((prev) => ({ ...prev, mensagem: e.target.value }))
            }
            required
          />
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setModalNovoAviso(false)}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={salvandoAviso}
            >
              {salvandoAviso ? 'Publicando...' : 'Publicar aviso'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal docente para criar avaliação (SA-38) */}
      <Modal
        isOpen={modalNovaAvaliacao}
        onClose={() => setModalNovaAvaliacao(false)}
        title="Nova avaliação"
      >
        <form
          onSubmit={handleCriarAvaliacao}
          style={{ display: 'grid', gap: '0.75rem' }}
        >
          <Input
            label="Nome da avaliação"
            value={novaAvaliacao.nome}
            placeholder="Ex.: Avaliação 1"
            onChange={(e) =>
              setNovaAvaliacao((prev) => ({ ...prev, nome: e.target.value }))
            }
            required
          />
          <Input
            label="Tipo (ex.: prova, trabalho)"
            value={novaAvaliacao.tipo}
            placeholder="Ex.: prova, trabalho ou seminário"
            onChange={(e) =>
              setNovaAvaliacao((prev) => ({ ...prev, tipo: e.target.value }))
            }
            required
          />
          <Input
            label="Data"
            type="date"
            value={novaAvaliacao.data}
            onChange={(e) =>
              setNovaAvaliacao((prev) => ({ ...prev, data: e.target.value }))
            }
            required
          />
          <Input
            label="Peso"
            type="number"
            step="0.1"
            min="0.1"
            value={novaAvaliacao.peso}
            placeholder="Ex.: 1"
            onChange={(e) =>
              setNovaAvaliacao((prev) => ({ ...prev, peso: e.target.value }))
            }
            required
          />
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setModalNovaAvaliacao(false)}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={salvandoAvaliacao}
            >
              {salvandoAvaliacao ? 'Salvando...' : 'Criar avaliação'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal docente para lançar/corrigir nota (SA-33 / SA-39) */}
      <Modal
        isOpen={modalLancarNota}
        onClose={() => setModalLancarNota(false)}
        title="Lançar / Corrigir nota"
      >
        <form
          onSubmit={handleLancarNota}
          style={{ display: 'grid', gap: '0.75rem' }}
        >
          <Input
            label="ID do aluno (UUID)"
            value={notaForm.alunoId}
            onChange={(e) =>
              setNotaForm((prev) => ({ ...prev, alunoId: e.target.value }))
            }
            required
          />
          <Input
            label="Nota (0 a 10)"
            type="number"
            step="0.1"
            min="0"
            max="10"
            value={notaForm.valor}
            onChange={(e) =>
              setNotaForm((prev) => ({ ...prev, valor: e.target.value }))
            }
            required
          />
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setModalLancarNota(false)}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={salvandoNota}
            >
              {salvandoNota ? 'Salvando...' : 'Salvar nota'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal docente para chamada de presença (SA-36) */}
      <Modal
        isOpen={modalChamada}
        onClose={() => setModalChamada(false)}
        title="Registrar chamada de presença"
      >
        <form
          onSubmit={handleRegistrarChamada}
          style={{ display: 'grid', gap: '0.75rem' }}
        >
          <Input
            label="Data da aula"
            type="date"
            value={chamadaData}
            onChange={(e) => setChamadaData(e.target.value)}
            required
          />
          <label className="turma-virtual__student-search-label" htmlFor="buscar-aluno-chamada">Estudantes presentes</label>
          <Input id="buscar-aluno-chamada" aria-label="Buscar estudante da turma" value={buscaAluno} onChange={(e) => setBuscaAluno(e.target.value)} placeholder="Buscar por nome ou matrícula" />
          {carregandoAlunos ? <p>Carregando estudantes...</p> : (
            <div className="turma-virtual__student-list">
              {alunosDaTurma.filter((alunoTurma) => `${alunoTurma.nome || ''} ${alunoTurma.matricula_id || ''}`.toLowerCase().includes(buscaAluno.toLowerCase())).map((alunoTurma) => (
                <label key={alunoTurma.id} className="turma-virtual__student-option">
                  <input type="checkbox" checked={alunosSelecionados.includes(alunoTurma.id)} onChange={(e) => setAlunosSelecionados((prev) => e.target.checked ? [...prev, alunoTurma.id] : prev.filter((id) => id !== alunoTurma.id))} />
                  <span>{alunoTurma.nome || 'Estudante'}{alunoTurma.matricula_id ? ` • ${alunoTurma.matricula_id}` : ''}</span>
                </label>
              ))}
              {!alunosDaTurma.length && <p>Nenhum estudante cadastrado nesta turma.</p>}
            </div>
          )}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setModalChamada(false)}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={salvandoChamada || !alunosSelecionados.length}
            >
              {salvandoChamada ? 'Registrando...' : 'Registrar chamada'}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={modalNovoModulo} onClose={() => setModalNovoModulo(false)} title="Criar módulo">
        <form onSubmit={handleCriarModulo} className="turma-virtual__form-stack">
          <Input label="Nome do módulo" value={novoModuloTitulo} onChange={(e) => setNovoModuloTitulo(e.target.value)} placeholder="Ex.: Unidade 1 — Fundamentos" required />
          <div className="turma-virtual__form-actions">
            <Button type="button" variant="outline" size="sm" onClick={() => setModalNovoModulo(false)}>Cancelar</Button>
            <Button type="submit" variant="primary" size="sm" disabled={salvandoModulo}>{salvandoModulo ? 'Criando...' : 'Criar módulo'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}

export default TurmaVirtual
