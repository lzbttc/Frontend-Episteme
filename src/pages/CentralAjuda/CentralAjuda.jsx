import { useState, useMemo, useCallback, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { usePageTitle } from '../../hooks/usePageTitle'
import { PATHS } from '../../routes/paths'
import Accordion from '../../components/Accordion/Accordion'
import Badge from '../../components/Badge/Badge'
import {
  AcademicCapIcon,
  BellIcon,
  BookOpenIcon,
  CalendarIcon,
  CheckCircleIcon,
  ChevronRightSmallIcon,
  ClockSolidIcon,
  DocumentIcon,
  HelpChatIcon,
  HelpCircleIcon,
  MegaphoneIcon,
  SearchIcon,
  SearchSlashIcon,
  UserFilledIcon,
  UserIcon,
  ZapOutlineIcon,
} from '../../components/icons'
import {
  CATEGORIAS_AJUDA,
  ORIENTACOES_AJUDA,
  FAQS_AJUDA,
  PERFIS,
  PERFIS_LABELS,
} from '../../mocks/centralAjudaData'
import { identificarPerfilAutenticado } from '../../services/ajudaService'
import './CentralAjuda.css'

const SUBTITULOS_POR_PERFIL = {
  [PERFIS.ALUNO]:
    'Orientações sobre matrícula, turmas virtuais, horários e dúvidas frequentes do estudante.',
  [PERFIS.PROFESSOR]:
    'Orientações sobre gerenciamento de turmas, diários eletrônicos, horários e rotinas docentes.',
  [PERFIS.COORDENACAO]:
    'Orientações sobre gestão acadêmica, deferimento de matrículas, turmas e ensalamento.',
}

const CANAIS_ATENDIMENTO = [
  {
    id: 'secretaria',
    nome: 'Secretaria Acadêmica',
    email: 'secretaria@episteme.dev',
    telefone: '(11) 3456-7890',
    local: 'Prédio Central, Térreo — Sala 102',
    horario: 'Segunda a Sexta, 08h às 20h',
    descricao:
      'Responsável por requerimentos regimentais, certidões acadêmicas, histórico oficial, diplomas e orientações gerais de matrícula.',
    badge: 'Atendimento Geral',
    icone: 'secretaria',
  },
  {
    id: 'suporte',
    nome: 'Suporte Técnico',
    email: 'suporte@episteme.dev',
    telefone: '(11) 3456-7891',
    local: 'Ambiente Virtual / Central TI',
    horario: 'Segunda a Sexta, 08h às 22h',
    descricao:
      'Atendimento a dificuldades de acesso, inconsistências na Turma Virtual, autenticação no portal e suporte a plataformas digitais.',
    badge: 'Sistemas & TI',
    icone: 'suporte',
  },
  {
    id: 'coordenacao',
    nome: 'Coordenação de Curso',
    email: 'coordenacao@episteme.dev',
    telefone: '(11) 3456-7892',
    local: 'Bloco Acadêmico B — 2º Andar',
    horario: 'Segunda a Sexta, 09h às 18h',
    descricao:
      'Dúvidas pedagógicas, equivalência e dispensa de disciplinas, estágios supervisionados, TCC e trancamentos extraordinários.',
    badge: 'Docência & Gestão',
    icone: 'coordenacao',
  },
]

const PLANTOES_INFORMATIVOS = [
  {
    id: 'presencial',
    tipo: 'Atendimento Presencial',
    localizacao: 'Bloco Central',
    periodo: 'Seg a Sex',
    titulo: '08:00 às 20:00 (Bloco Central)',
    descricao:
      'Balcão presencial aberto para entrega de documentos físicos, atestados de frequência e esclarecimento de dúvidas.',
    detalhes:
      'Atendimento realizado por ordem de chegada no guichê da Secretaria Central. Leve documento de identificação com foto.',
  },
  {
    id: 'digital',
    tipo: 'Canal Digital',
    localizacao: 'E-mail Oficial',
    periodo: 'Até 24h úteis',
    titulo: 'Retorno de Solicitações',
    descricao:
      'Demandas enviadas por e-mail oficial recebem número de protocolo institucional e resposta em até 24 horas úteis.',
    detalhes:
      'Ao enviar mensagens aos canais oficiais, informe seu nome completo e número de matrícula para agilizar a triagem.',
  },
  {
    id: 'semestre',
    tipo: 'Semestre Letivo',
    localizacao: 'Período 2026.2',
    periodo: 'Vigente',
    titulo: 'Calendário e Ajustes',
    descricao:
      'Prazos regimentais de cancelamento, matrícula e ajuste de disciplinas em pleno cumprimento do calendário acadêmico.',
    detalhes:
      'Fique atento às notificações na Central de Notificações para acompanhar as datas limites dos requerimentos.',
  },
]

function obterIconeCategoria(iconeNome, size = 15) {
  switch (iconeNome) {
    case 'user':
      return <UserIcon size={size} />
    case 'academic':
      return <AcademicCapIcon size={size} />
    case 'book':
      return <BookOpenIcon size={size} />
    case 'calendar':
      return <CalendarIcon size={size} />
    case 'megaphone':
      return <MegaphoneIcon size={size} />
    case 'bell':
      return <BellIcon size={size} />
    default:
      return <HelpCircleIcon size={size} />
  }
}

function obterIconeCanal(tipo, size = 18) {
  switch (tipo) {
    case 'secretaria':
      return <AcademicCapIcon size={size} />
    case 'suporte':
      return <HelpChatIcon size={size} />
    case 'coordenacao':
      return <UserFilledIcon size={size} />
    default:
      return <DocumentIcon size={size} />
  }
}

function normalizarTexto(texto = '') {
  return String(texto)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

function CentralAjuda() {
  usePageTitle('Central de Ajuda')
  const { aluno, token } = useAuth()

  // Perfil autenticado exclusivo do usuário logado
  const perfilAutenticado = useMemo(
    () => identificarPerfilAutenticado(aluno, token),
    [aluno, token]
  )

  // Estados principais
  const [categoriaAtiva, setCategoriaAtiva] = useState('todas')
  const [termoBusca, setTermoBusca] = useState('')
  const [openFaqIds, setOpenFaqIds] = useState([])
  const [toastMessage, setToastMessage] = useState('')
  const [activeCanalModal, setActiveCanalModal] = useState(null)
  const [activePlantaoModal, setActivePlantaoModal] = useState(null)

  const showToast = useCallback((message) => {
    setToastMessage(message)
    setTimeout(() => {
      setToastMessage('')
    }, 3800)
  }, [])

  const handleCopiarEmail = useCallback(
    (email, nome) => {
      if (navigator?.clipboard?.writeText) {
        navigator.clipboard
          .writeText(email)
          .then(() => {
            showToast(`E-mail de ${nome} copiado para a área de transferência!`)
          })
          .catch(() => {
            showToast(`E-mail: ${email}`)
          })
      } else {
        showToast(`E-mail: ${email}`)
      }
    },
    [showToast]
  )

  // Fechamento de modal via tecla ESC
  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === 'Escape') {
        setActiveCanalModal(null)
        setActivePlantaoModal(null)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  // Alterna FAQ individual
  const handleToggleFaq = useCallback((id) => {
    setOpenFaqIds((atuais) =>
      atuais.includes(id)
        ? atuais.filter((item) => item !== id)
        : [...atuais, id]
    )
  }, [])

  // Limpa a busca
  const handleLimparBusca = useCallback(() => {
    setTermoBusca('')
  }, [])

  // Redefine busca e categoria
  const handleResetFiltros = useCallback(() => {
    setTermoBusca('')
    setCategoriaAtiva('todas')
    showToast('Filtros redefinidos com sucesso!')
  }, [showToast])

  // Categoria atual selecionada (quando não for 'todas')
  const categoriaAtualObj = useMemo(() => {
    return CATEGORIAS_AJUDA.find((c) => c.id === categoriaAtiva) || null
  }, [categoriaAtiva])

  // Guia de Uso: exibido APENAS quando uma categoria específica estiver selecionada
  const orientacaoAtiva = useMemo(() => {
    if (categoriaAtiva === 'todas') return null

    const ori = ORIENTACOES_AJUDA.find(
      (item) =>
        item.categoriaId === categoriaAtiva &&
        item.perfis.includes(perfilAutenticado)
    )

    if (!ori) return null

    // Se houver busca ativa, só exibe o guia se ele corresponder aos termos
    if (termoBusca.trim()) {
      const termo = normalizarTexto(termoBusca)
      const matchTitulo = normalizarTexto(ori.titulo).includes(termo)
      const matchResumo = normalizarTexto(ori.resumo).includes(termo)
      const matchPassos = ori.passos?.some((p) =>
        normalizarTexto(p).includes(termo)
      )
      const matchTags = ori.tags?.some((t) =>
        normalizarTexto(t).includes(termo)
      )
      if (!matchTitulo && !matchResumo && !matchPassos && !matchTags) {
        return null
      }
    }

    return ori
  }, [categoriaAtiva, perfilAutenticado, termoBusca])

  // Todas as FAQs filtradas pela categoria e busca (pertinentes ao perfil + gerais)
  const faqsFiltradas = useMemo(() => {
    let lista = FAQS_AJUDA.filter(
      (faq) => faq.perfis.includes(perfilAutenticado) || faq.perfis.length >= 2
    )

    if (categoriaAtiva !== 'todas') {
      lista = lista.filter((faq) => faq.categoriaId === categoriaAtiva)
    }

    if (termoBusca.trim()) {
      const termo = normalizarTexto(termoBusca)
      lista = lista.filter((faq) => {
        const matchPergunta = normalizarTexto(faq.pergunta).includes(termo)
        const matchResposta = normalizarTexto(faq.resposta).includes(termo)
        const matchTags = faq.tags?.some((t) =>
          normalizarTexto(t).includes(termo)
        )
        return matchPergunta || matchResposta || matchTags
      })
    }

    return lista
  }, [categoriaAtiva, perfilAutenticado, termoBusca])

  // Separação em dois grupos: Prioritárias para o perfil e Gerais
  const { faqsPrioritarias, faqsGerais } = useMemo(() => {
    const prioritarias = []
    const gerais = []

    faqsFiltradas.forEach((faq) => {
      // Pergunta prioritária: explicitamente direcionada ao perfil do usuário
      const ehEspecificoDoPerfil =
        faq.perfis.includes(perfilAutenticado) && faq.perfis.length < 3

      if (ehEspecificoDoPerfil) {
        prioritarias.push(faq)
      } else {
        gerais.push(faq)
      }
    })

    return { faqsPrioritarias: prioritarias, faqsGerais: gerais }
  }, [faqsFiltradas, perfilAutenticado])

  // Ações de expandir e recolher todos os FAQs
  const handleExpandirTodos = useCallback(() => {
    setOpenFaqIds(faqsFiltradas.map((f) => f.id))
  }, [faqsFiltradas])

  const handleRecolherTodos = useCallback(() => {
    setOpenFaqIds([])
  }, [])

  // Helper para mapear FAQ para o Accordion
  const mapearFaqParaAcordeao = useCallback(
    (faq, ehPrioritaria) => {
      const categoria = CATEGORIAS_AJUDA.find((c) => c.id === faq.categoriaId)

      return {
        id: faq.id,
        title: faq.pergunta,
        highlighted: ehPrioritaria,
        badge:
          categoriaAtiva === 'todas' && categoria ? (
            <span className="central-ajuda__faq-badges">
              <Badge variant="soft" size="sm">
                {categoria.nome}
              </Badge>
            </span>
          ) : null,
        content: (
          <div className="central-ajuda__faq-resposta">
            <p className="central-ajuda__faq-texto">{faq.resposta}</p>
            {faq.tags && faq.tags.length > 0 && (
              <div className="central-ajuda__faq-tags">
                <span className="central-ajuda__faq-tags-label">
                  Palavras-chave:
                </span>
                <div className="central-ajuda__faq-tags-list">
                  {faq.tags.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      className="central-ajuda__tag-btn"
                      onClick={() => setTermoBusca(tag)}
                      title={`Buscar por "${tag}"`}
                    >
                      #{tag}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        ),
      }
    },
    [categoriaAtiva]
  )

  const accordionItemsPrioritarias = useMemo(() => {
    return faqsPrioritarias.map((faq) => mapearFaqParaAcordeao(faq, true))
  }, [faqsPrioritarias, mapearFaqParaAcordeao])

  const accordionItemsGerais = useMemo(() => {
    return faqsGerais.map((faq) => mapearFaqParaAcordeao(faq, false))
  }, [faqsGerais, mapearFaqParaAcordeao])

  const totalFaqs = faqsFiltradas.length
  const totalResultados = totalFaqs + (orientacaoAtiva ? 1 : 0)

  return (
    <div className="central-ajuda">
      {/* Toast Notification (padrão Minhas Disciplinas) */}
      {toastMessage && (
        <div className="central-ajuda__toast" role="status" aria-live="polite">
          <CheckCircleIcon className="central-ajuda__toast-icon" />
          <span>{toastMessage}</span>
          <button
            type="button"
            className="central-ajuda__toast-close"
            onClick={() => setToastMessage('')}
            aria-label="Fechar notificação"
          >
            ×
          </button>
        </div>
      )}

      {/* 1. Header Card (Breadcrumb + Title + Role Badge + Subtitle — padrão Minhas Disciplinas) */}
      <header className="central-ajuda__header-card">
        <div className="central-ajuda__header-content">
          <nav
            className="central-ajuda__breadcrumbs"
            aria-label="Navegação estrutural"
          >
            <Link
              to={PATHS.inicio}
              className="central-ajuda__breadcrumb-link"
              title="Voltar para a Página Inicial"
            >
              Portal Acadêmico
            </Link>
            <span
              className="central-ajuda__breadcrumb-separator"
              aria-hidden="true"
            >
              <ChevronRightSmallIcon />
            </span>
            <span
              className="central-ajuda__breadcrumb-current"
              aria-current="page"
            >
              Central de Ajuda
            </span>
          </nav>

          <div className="central-ajuda__title-wrapper">
            <h1 className="central-ajuda__page-title">Central de Ajuda</h1>
            <Badge
              variant="primary"
              size="sm"
              className="central-ajuda__role-badge"
            >
              {PERFIS_LABELS[perfilAutenticado]}
            </Badge>
          </div>

          <p className="central-ajuda__page-subtitle">
            {SUBTITULOS_POR_PERFIL[perfilAutenticado] ||
              'Orientações sobre matrícula, turmas virtuais, horários e dúvidas frequentes do estudante.'}
          </p>
        </div>
      </header>

      {/* 2. Filter & Switcher Bar (padrão Minhas Disciplinas) */}
      <div className="central-ajuda__filter-bar">
        {/* Status segmented pills */}
        <div
          className="central-ajuda__status-pills"
          role="tablist"
          aria-label="Categorias de ajuda"
        >
          <button
            type="button"
            role="tab"
            id="tab-todas"
            aria-selected={categoriaAtiva === 'todas'}
            className={`central-ajuda__pill-btn ${
              categoriaAtiva === 'todas'
                ? 'central-ajuda__pill-btn--active'
                : ''
            }`}
            onClick={() => setCategoriaAtiva('todas')}
          >
            <HelpCircleIcon size={14} />
            <span>Todas as dúvidas</span>
          </button>

          {CATEGORIAS_AJUDA.map((cat) => {
            const isActive = categoriaAtiva === cat.id
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                id={`tab-${cat.id}`}
                aria-selected={isActive}
                className={`central-ajuda__pill-btn ${
                  isActive ? 'central-ajuda__pill-btn--active' : ''
                }`}
                onClick={() => setCategoriaAtiva(cat.id)}
              >
                {obterIconeCategoria(cat.icone, 14)}
                <span>{cat.nome}</span>
              </button>
            )
          })}
        </div>

        {/* Search input with live sensitivity */}
        <div className="central-ajuda__search-box">
          <SearchIcon className="central-ajuda__search-icon" size={16} />
          <input
            type="text"
            className="central-ajuda__search-input"
            placeholder="Pesquisar por assunto ou palavra-chave..."
            value={termoBusca}
            onChange={(e) => setTermoBusca(e.target.value)}
            aria-label="Pesquisar por assunto ou palavra-chave"
          />
          {termoBusca && (
            <button
              type="button"
              className="central-ajuda__search-clear"
              onClick={handleLimparBusca}
              title="Limpar busca"
              aria-label="Limpar busca"
            >
              ×
            </button>
          )}
        </div>
      </div>

      {/* 3. Primary Workspace Grid (8-col Primary Track + 4-col Sidebar) */}
      <div className="central-ajuda__workspace-grid">
        {/* 8-col Primary Track */}
        <section
          className="central-ajuda__primary-track"
          aria-label="Conteúdo da Central de Ajuda"
        >
          {/* Feedback de busca ativa */}
          {termoBusca && (
            <div className="central-ajuda__search-feedback" role="status">
              <span>
                Exibindo resultados para:{' '}
                <strong>&ldquo;{termoBusca}&rdquo;</strong> ({totalResultados}{' '}
                {totalResultados === 1 ? 'item' : 'itens'})
              </span>
              <button
                type="button"
                className="central-ajuda__search-feedback-clear"
                onClick={handleLimparBusca}
              >
                Limpar busca
              </button>
            </div>
          )}

          {/* Guia de Uso (quando categoria específica está ativa) */}
          {orientacaoAtiva && (
            <article
              className="central-ajuda__guide-card"
              aria-label="Guia de uso da categoria"
            >
              <div className="central-ajuda__guide-header">
                <span className="central-ajuda__guide-kicker">
                  Guia Prático • {categoriaAtualObj?.nome} •{' '}
                  {PERFIS_LABELS[perfilAutenticado]}
                </span>
                <h2 className="central-ajuda__guide-title">
                  {orientacaoAtiva.titulo}
                </h2>
                <p className="central-ajuda__guide-summary">
                  {orientacaoAtiva.resumo}
                </p>
              </div>

              <div className="central-ajuda__guide-steps-wrapper">
                <h3 className="central-ajuda__guide-steps-heading">
                  Procedimento passo a passo:
                </h3>
                <ol className="central-ajuda__guide-steps">
                  {orientacaoAtiva.passos.map((passo, idx) => (
                    <li key={idx} className="central-ajuda__guide-step">
                      <span
                        className="central-ajuda__step-number"
                        aria-hidden="true"
                      >
                        {idx + 1}
                      </span>
                      <span className="central-ajuda__step-text">{passo}</span>
                    </li>
                  ))}
                </ol>
              </div>
            </article>
          )}

          {/* Toolbar de Ações (Contagem + Expandir/Recolher) */}
          {totalFaqs > 0 && (
            <div
              className="central-ajuda__toolbar"
              aria-label="Ações de visualização das dúvidas"
            >
              <div className="central-ajuda__toolbar-meta">
                <span className="central-ajuda__toolbar-count">
                  {totalFaqs}{' '}
                  {totalFaqs === 1
                    ? 'dúvida disponível'
                    : 'dúvidas disponíveis'}
                  {categoriaAtiva !== 'todas' && categoriaAtualObj
                    ? ` em ${categoriaAtualObj.nome}`
                    : ''}
                </span>
              </div>

              <div className="central-ajuda__toolbar-actions">
                <button
                  type="button"
                  className="central-ajuda__action-link"
                  onClick={handleExpandirTodos}
                >
                  Expandir todos
                </button>
                <span className="central-ajuda__action-sep" aria-hidden="true">
                  |
                </span>
                <button
                  type="button"
                  className="central-ajuda__action-link"
                  onClick={handleRecolherTodos}
                >
                  Recolher todos
                </button>
              </div>
            </div>
          )}

          {/* Estado Vazio (quando não há resultados) */}
          {totalResultados === 0 && (
            <div className="central-ajuda__empty-state">
              <div className="central-ajuda__empty-icon">
                <SearchSlashIcon size={48} />
              </div>
              <h3 className="central-ajuda__empty-title">
                Nenhum conteúdo encontrado
              </h3>
              <p className="central-ajuda__empty-desc">
                Não encontramos dúvidas ou orientações para &ldquo;{termoBusca}
                &rdquo;. Tente buscar por outro termo ou redefina os filtros de
                busca.
              </p>
              <button
                type="button"
                className="central-ajuda__btn-reset"
                onClick={handleResetFiltros}
              >
                Limpar filtros de busca
              </button>
            </div>
          )}

          {/* Lista de FAQs */}
          {totalFaqs > 0 && (
            <div className="central-ajuda__faq-section">
              {/* Grupo 1: Dúvidas frequentes do perfil */}
              {faqsPrioritarias.length > 0 && (
                <div className="central-ajuda__faq-group">
                  <div className="central-ajuda__faq-group-header">
                    <h2 className="central-ajuda__faq-group-title">
                      Dúvidas frequentes ({faqsPrioritarias.length})
                    </h2>
                  </div>
                  <Accordion
                    items={accordionItemsPrioritarias}
                    openIds={openFaqIds}
                    onToggle={handleToggleFaq}
                  />
                </div>
              )}

              {/* Grupo 2: Perguntas Gerais */}
              {faqsGerais.length > 0 && (
                <div className="central-ajuda__faq-group">
                  <div className="central-ajuda__faq-group-header">
                    <h2 className="central-ajuda__faq-group-title">
                      Perguntas Gerais ({faqsGerais.length})
                    </h2>
                  </div>
                  <Accordion
                    items={accordionItemsGerais}
                    openIds={openFaqIds}
                    onToggle={handleToggleFaq}
                  />
                </div>
              )}
            </div>
          )}
        </section>

        {/* 4-col Secondary Track: Acesso Rápido + Plantão & Horários */}
        <aside
          className="central-ajuda__secondary-track"
          aria-label="Canais de Atendimento e Plantão"
        >
          {/* Module 1: Acesso Rápido — Canais de Atendimento */}
          <div className="central-ajuda__quick-access-card">
            <div className="central-ajuda__module-header">
              <div className="central-ajuda__icon-container central-ajuda__icon-container--sand">
                <ZapOutlineIcon />
              </div>
              <h2 className="central-ajuda__module-title">
                Canais de Atendimento
              </h2>
            </div>

            <div className="central-ajuda__quick-action-tiles">
              {CANAIS_ATENDIMENTO.map((canal) => (
                <button
                  key={canal.id}
                  type="button"
                  className="central-ajuda__tile-btn"
                  onClick={() => setActiveCanalModal(canal)}
                  title={`Abrir detalhes de contato: ${canal.nome}`}
                >
                  <div className="central-ajuda__tile-icon-wrapper">
                    {obterIconeCanal(canal.icone)}
                  </div>
                  <div className="central-ajuda__tile-texts">
                    <span className="central-ajuda__tile-title">
                      {canal.nome}
                    </span>
                    <span className="central-ajuda__tile-sub">
                      {canal.email}
                    </span>
                  </div>
                  <span className="central-ajuda__tile-badge">
                    {canal.badge}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Module 2: Plantão e Horários (Blue Accent Card) */}
          <div className="central-ajuda__recent-notices-card">
            <div className="central-ajuda__notices-header">
              <div className="central-ajuda__notices-title-group">
                <div className="central-ajuda__icon-container central-ajuda__icon-container--white">
                  <ClockSolidIcon />
                </div>
                <h2 className="central-ajuda__notices-title">
                  Plantão & Prazos
                </h2>
              </div>
            </div>

            <div className="central-ajuda__notices-list">
              {PLANTOES_INFORMATIVOS.map((plantao) => (
                <button
                  key={plantao.id}
                  type="button"
                  className="central-ajuda__notice-item-btn"
                  onClick={() => setActivePlantaoModal(plantao)}
                  title="Clique para ver informações completas do plantão"
                >
                  <div className="central-ajuda__notice-item-top">
                    <span className="central-ajuda__notice-course">
                      {plantao.tipo}
                    </span>
                    <span className="central-ajuda__notice-time">
                      {plantao.periodo}
                    </span>
                  </div>
                  <h3 className="central-ajuda__notice-item-title">
                    {plantao.titulo}
                  </h3>
                  <p className="central-ajuda__notice-item-desc">
                    {plantao.descricao}
                  </p>
                </button>
              ))}
            </div>
          </div>
        </aside>
      </div>

      {/* Modal de Canal de Atendimento */}
      {activeCanalModal && (
        <div
          className="central-ajuda__modal-overlay"
          onClick={() => setActiveCanalModal(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="central-ajuda__modal-content"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="central-ajuda__modal-header">
              <div>
                <span className="central-ajuda__modal-badge">
                  {activeCanalModal.badge}
                </span>
                <h3 className="central-ajuda__modal-title">
                  {activeCanalModal.nome}
                </h3>
              </div>
              <button
                type="button"
                className="central-ajuda__modal-close"
                onClick={() => setActiveCanalModal(null)}
                aria-label="Fechar modal"
              >
                ×
              </button>
            </div>

            <div className="central-ajuda__modal-body">
              <p>{activeCanalModal.descricao}</p>

              <div className="central-ajuda__modal-info-list">
                <div className="central-ajuda__modal-info-item">
                  <strong>E-mail oficial:</strong>{' '}
                  <a
                    href={`mailto:${activeCanalModal.email}`}
                    className="central-ajuda__modal-link"
                  >
                    {activeCanalModal.email}
                  </a>
                </div>
                <div className="central-ajuda__modal-info-item">
                  <strong>Telefone:</strong> {activeCanalModal.telefone}
                </div>
                <div className="central-ajuda__modal-info-item">
                  <strong>Local presencial:</strong> {activeCanalModal.local}
                </div>
                <div className="central-ajuda__modal-info-item">
                  <strong>Horário de expediente:</strong>{' '}
                  {activeCanalModal.horario}
                </div>
              </div>

              <div className="central-ajuda__modal-note">
                Dica: mencione seu nome e matrícula institucional ao entrar em
                contato para agilizar seu atendimento.
              </div>
            </div>

            <div className="central-ajuda__modal-footer">
              <button
                type="button"
                className="central-ajuda__modal-btn-secondary"
                onClick={() => setActiveCanalModal(null)}
              >
                Fechar
              </button>
              <button
                type="button"
                className="central-ajuda__modal-btn-primary"
                onClick={() => {
                  handleCopiarEmail(
                    activeCanalModal.email,
                    activeCanalModal.nome
                  )
                  setActiveCanalModal(null)
                }}
              >
                Copiar e-mail
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Plantão & Prazos */}
      {activePlantaoModal && (
        <div
          className="central-ajuda__modal-overlay"
          onClick={() => setActivePlantaoModal(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="central-ajuda__modal-content"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="central-ajuda__modal-header">
              <div>
                <span className="central-ajuda__modal-badge">
                  {activePlantaoModal.tipo} • {activePlantaoModal.localizacao}
                </span>
                <h3 className="central-ajuda__modal-title">
                  {activePlantaoModal.titulo}
                </h3>
              </div>
              <button
                type="button"
                className="central-ajuda__modal-close"
                onClick={() => setActivePlantaoModal(null)}
                aria-label="Fechar modal"
              >
                ×
              </button>
            </div>

            <div className="central-ajuda__modal-body">
              <p>{activePlantaoModal.descricao}</p>
              <div className="central-ajuda__modal-quick-info">
                <strong>Orientações regimentais:</strong>{' '}
                {activePlantaoModal.detalhes}
              </div>
            </div>

            <div className="central-ajuda__modal-footer">
              <button
                type="button"
                className="central-ajuda__modal-btn-primary"
                onClick={() => {
                  setActivePlantaoModal(null)
                  showToast('Informações confirmadas!')
                }}
              >
                Entendido
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default CentralAjuda
