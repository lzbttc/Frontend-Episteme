import { useState, useMemo, useCallback, useEffect } from 'react'
import { Link } from 'react-router-dom'
import SectionHeading from '../../components/SectionHeading/SectionHeading'
import Button from '../../components/Button/Button'
import NewsCard from '../../components/NewsCard/NewsCard'
import ModalDetalhesComunicado from '../../components/ModalDetalhesComunicado/ModalDetalhesComunicado'
import {
  SearchIcon,
  MegaphoneIcon,
  ChevronRightSmallIcon,
} from '../../components/icons'
import { PATHS } from '../../routes/paths'
import { usePageTitle } from '../../hooks/usePageTitle'
import { useAuth } from '../../hooks/useAuth'
import { useAsyncData } from '../../hooks/useAsyncData'
import {
  estaAtivoParaEstudante,
  normalizarTextoParaBusca,
} from '../../services/comunicadoService'
import { listarTodasNoticiasEstudante } from '../../services/alunoService'
import './NoticiasEstudante.css'

const SETE_DIAS_MS = 7 * 24 * 60 * 60 * 1000

function NoticiasEstudante() {
  usePageTitle('Notícias Institucionais')
  const { eAdmin } = useAuth()

  const [busca, setBusca] = useState('')
  const [activeTab, setActiveTab] = useState('todas') // 'todas' | 'recentes'
  const [noticiaSelecionada, setNoticiaSelecionada] = useState(null)
  const [agoraTimestamp, setAgoraTimestamp] = useState(() => Date.now())

  // Ticker de tempo real para expiração automática sem necessidade de recarregar a tela
  useEffect(() => {
    const interval = setInterval(() => {
      setAgoraTimestamp(Date.now())
    }, 5000)

    const handleVisibility = () => {
      if (!document.hidden) {
        setAgoraTimestamp(Date.now())
      }
    }

    document.addEventListener('visibilitychange', handleVisibility)
    window.addEventListener('focus', handleVisibility)

    return () => {
      clearInterval(interval)
      document.removeEventListener('visibilitychange', handleVisibility)
      window.removeEventListener('focus', handleVisibility)
    }
  }, [])

  const [tentativas, setTentativas] = useState(0)
  const carregarNoticias = useCallback(async () => {
    return await listarTodasNoticiasEstudante()
  }, [tentativas]) // eslint-disable-line react-hooks/exhaustive-deps

  const { data, loading, error } = useAsyncData(carregarNoticias, [tentativas])

  const listaNoticias = useMemo(() => {
    return Array.isArray(data) ? data : []
  }, [data])

  // Filtra em tempo real apenas notícias estritamente ativas (não expiradas e já iniciadas)
  const noticiasVigentes = useMemo(() => {
    return listaNoticias.filter((item) =>
      estaAtivoParaEstudante(item, agoraTimestamp)
    )
  }, [listaNoticias, agoraTimestamp])

  const recentesCount = useMemo(() => {
    return noticiasVigentes.filter((item) => {
      const dataRef = item.publicado_em || item.inicio_em
      if (!dataRef) return false
      const ms = new Date(dataRef).getTime()
      return !Number.isNaN(ms) && agoraTimestamp - ms <= SETE_DIAS_MS
    }).length
  }, [noticiasVigentes, agoraTimestamp])

  const noticiasFiltradas = useMemo(() => {
    const porAba =
      activeTab === 'recentes'
        ? noticiasVigentes.filter((item) => {
            const dataRef = item.publicado_em || item.inicio_em
            if (!dataRef) return false
            const ms = new Date(dataRef).getTime()
            return !Number.isNaN(ms) && agoraTimestamp - ms <= SETE_DIAS_MS
          })
        : noticiasVigentes

    if (!busca.trim()) return porAba

    const termo = normalizarTextoParaBusca(busca)
    return porAba.filter((item) => {
      const tit = normalizarTextoParaBusca(item.title || '')
      const res = normalizarTextoParaBusca(item.summary || '')
      const cor = normalizarTextoParaBusca(item.corpo || '')
      return tit.includes(termo) || res.includes(termo) || cor.includes(termo)
    })
  }, [noticiasVigentes, activeTab, busca, agoraTimestamp])

  return (
    <div className="noticias-estudante">
      {/* 1. Header Card (Breadcrumb + Title + Subtitle + Action — padrão Notificações) */}
      <header className="noticias-estudante__header-card">
        <div className="noticias-estudante__header-top">
          <div className="noticias-estudante__header-content">
            <nav
              className="noticias-estudante__breadcrumbs"
              aria-label="Navegação estrutural"
            >
              <Link
                to={PATHS.inicio}
                className="noticias-estudante__breadcrumb-link"
                title="Voltar para a Página Inicial"
              >
                Portal Acadêmico
              </Link>
              <span
                className="noticias-estudante__breadcrumb-separator"
                aria-hidden="true"
              >
                <ChevronRightSmallIcon />
              </span>
              <span
                className="noticias-estudante__breadcrumb-current"
                aria-current="page"
              >
                Notícias Institucionais
              </span>
            </nav>

            <h1 className="noticias-estudante__title">
              Notícias e Comunicados
            </h1>
            <p className="noticias-estudante__subtitle">
              Acompanhe as publicações oficiais, informes da coordenação e
              avisos acadêmicos vigentes.
            </p>
          </div>

          {eAdmin && (
            <div className="noticias-estudante__header-actions">
              <Button
                variant="outline"
                size="sm"
                to={PATHS.gerenciamentoNoticias}
                className="noticias-estudante__admin-btn"
              >
                <MegaphoneIcon size={14} />
                <span>Gerenciar comunicados</span>
              </Button>
            </div>
          )}
        </div>
      </header>

      {/* 2. Filter & Switcher Bar (padrão Notificações) */}
      <div className="noticias-estudante__filter-bar">
        <div
          className="noticias-estudante__status-pills"
          role="tablist"
          aria-label="Filtro de comunicados"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'todas'}
            className={`noticias-estudante__pill-btn ${
              activeTab === 'todas'
                ? 'noticias-estudante__pill-btn--active'
                : ''
            }`}
            onClick={() => setActiveTab('todas')}
          >
            <span>Todas ({noticiasVigentes.length})</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'recentes'}
            className={`noticias-estudante__pill-btn ${
              activeTab === 'recentes'
                ? 'noticias-estudante__pill-btn--active'
                : ''
            }`}
            onClick={() => setActiveTab('recentes')}
          >
            <span>Recentes ({recentesCount})</span>
          </button>
        </div>

        <div className="noticias-estudante__search-box">
          <SearchIcon className="noticias-estudante__search-icon" size={16} />
          <input
            type="text"
            className="noticias-estudante__search-input"
            placeholder="Filtrar comunicados por título..."
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            aria-label="Filtrar comunicados por título"
          />
          {busca && (
            <button
              type="button"
              className="noticias-estudante__search-clear"
              onClick={() => setBusca('')}
              title="Limpar busca"
              aria-label="Limpar busca"
            >
              ×
            </button>
          )}
        </div>
      </div>

      {/* 3. Card Principal de Notícias */}
      <section className="noticias-estudante__card">
        <SectionHeading
          title="Mural de notícias"
          subtitle="Publicações oficiais da coordenação e informes acadêmicos"
          className="noticias-estudante__section-header"
        />

        {loading ? (
          <div className="noticias-estudante__state">
            <p>Carregando comunicados oficiais...</p>
          </div>
        ) : error ? (
          <div
            className="noticias-estudante__state noticias-estudante__state--error"
            role="alert"
          >
            <p>Não foi possível carregar os comunicados no momento.</p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setTentativas((prev) => prev + 1)}
              className="noticias-estudante__retry-btn"
            >
              Tentar novamente
            </Button>
          </div>
        ) : noticiasFiltradas.length === 0 ? (
          <div className="noticias-estudante__empty">
            <h3>
              {busca
                ? 'Nenhum comunicado encontrado'
                : 'Nenhum comunicado disponível'}
            </h3>
            <p>
              {busca
                ? `Nenhum comunicado corresponde ao termo "${busca}". Tente outros termos.`
                : 'Não há comunicados ou notícias oficiais vigentes no momento.'}
            </p>
            {(busca || activeTab !== 'todas') &&
              noticiasVigentes.length > 0 && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setBusca('')
                    setActiveTab('todas')
                  }}
                  className="noticias-estudante__reset-btn"
                >
                  Limpar filtros
                </Button>
              )}
          </div>
        ) : (
          <div className="noticias-estudante__list">
            {noticiasFiltradas.map((item) => (
              <NewsCard
                key={item.id}
                news={item}
                onVisualizar={setNoticiaSelecionada}
              />
            ))}
          </div>
        )}
      </section>

      {/* Modal Padronizada de Visualização */}
      <ModalDetalhesComunicado
        comunicado={noticiaSelecionada}
        isOpen={Boolean(noticiaSelecionada)}
        onClose={() => setNoticiaSelecionada(null)}
        ehAdmin={false}
      />
    </div>
  )
}

export default NoticiasEstudante
