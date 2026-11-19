import { useState, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { PATHS } from '../../routes/paths'
import { usePageTitle } from '../../hooks/usePageTitle'
import { useNotificacoes } from '../../hooks/useNotificacoes'
import SectionHeading from '../../components/SectionHeading/SectionHeading'
import Button from '../../components/Button/Button'
import DateTile from '../../components/DateTile/DateTile'
import {
  BellIcon,
  CheckIcon,
  ChevronRightSmallIcon,
  SearchIcon,
  SearchSlashIcon,
} from '../../components/icons'
import './NotificacoesEstudante.css'

export default function NotificacoesEstudante() {
  usePageTitle('Notificações')

  const {
    notificacoes,
    lidas,
    loading,
    error,
    toggleMarcarComoLida,
    marcarTodasComoLidas,
    naoLidasCount,
    pendenciasCount,
    comunicadosCount,
  } = useNotificacoes()

  const [activeTab, setActiveTab] = useState('todas') // 'todas' | 'nao-lidas' | 'pendencias' | 'comunicados'
  const [searchTerm, setSearchTerm] = useState('')

  const formatarData = (dataStr) => {
    if (!dataStr) return ''
    const data = new Date(dataStr)
    const temHora = dataStr.includes('T')
    return temHora
      ? data.toLocaleString('pt-BR', {
          day: '2-digit',
          month: '2-digit',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        })
      : data.toLocaleDateString('pt-BR')
  }

  const filteredNotificacoes = useMemo(() => {
    const byTab =
      activeTab === 'nao-lidas'
        ? notificacoes.filter((n) => !lidas.includes(n.id))
        : activeTab === 'pendencias'
          ? notificacoes.filter((n) => n.isDisciplina)
          : activeTab === 'comunicados'
            ? notificacoes.filter((n) => !n.isDisciplina)
            : notificacoes

    if (!searchTerm.trim()) return byTab

    const query = searchTerm.toLowerCase().trim()
    return byTab.filter(
      (item) =>
        item.titulo.toLowerCase().includes(query) ||
        item.mensagem.toLowerCase().includes(query) ||
        item.origem.toLowerCase().includes(query)
    )
  }, [activeTab, searchTerm, notificacoes, lidas])

  if (loading) {
    return (
      <div className="notificacoes-estudante">
        <div className="notificacoes-estudante__state">
          <p>Carregando notificações...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="notificacoes-estudante">
        <div className="notificacoes-estudante__state notificacoes-estudante__state--error">
          <p>{error}</p>
        </div>
      </div>
    )
  }

  return (
    <div className="notificacoes-estudante">
      {/* 1. Header Card (Breadcrumb + Title + Subtitle + Actions — padrão MinhasDisciplinas) */}
      <header className="notificacoes-estudante__header-card">
        <div className="notificacoes-estudante__header-top">
          <div className="notificacoes-estudante__header-content">
            <nav
              className="notificacoes-estudante__breadcrumbs"
              aria-label="Navegação estrutural"
            >
              <Link
                to={PATHS.inicio}
                className="notificacoes-estudante__breadcrumb-link"
                title="Voltar para a Página Inicial"
              >
                Portal Acadêmico
              </Link>
              <span
                className="notificacoes-estudante__breadcrumb-separator"
                aria-hidden="true"
              >
                <ChevronRightSmallIcon />
              </span>
              <span
                className="notificacoes-estudante__breadcrumb-current"
                aria-current="page"
              >
                Notificações
              </span>
            </nav>

            <h1 className="notificacoes-estudante__title">
              Notificações e Alertas
            </h1>
            <p className="notificacoes-estudante__subtitle">
              Alertas de atividades vencidas ou próximas do prazo e comunicados
              recentes não lidos.
            </p>
          </div>

          <div className="notificacoes-estudante__header-actions">
            {naoLidasCount > 0 && (
              <Button
                variant="outline"
                size="sm"
                onClick={marcarTodasComoLidas}
                className="notificacoes-estudante__mark-all-btn"
              >
                <CheckIcon size={14} />
                <span>Marcar todas como lidas</span>
              </Button>
            )}
          </div>
        </div>
      </header>

      {/* 2. Filter & Switcher Bar (padrão MinhasDisciplinas) */}
      <div className="notificacoes-estudante__filter-bar">
        <div
          className="notificacoes-estudante__status-pills"
          role="tablist"
          aria-label="Filtro de notificações"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'todas'}
            className={`notificacoes-estudante__pill-btn ${
              activeTab === 'todas'
                ? 'notificacoes-estudante__pill-btn--active'
                : ''
            }`}
            onClick={() => setActiveTab('todas')}
          >
            <span>Todas ({notificacoes.length})</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'nao-lidas'}
            className={`notificacoes-estudante__pill-btn ${
              activeTab === 'nao-lidas'
                ? 'notificacoes-estudante__pill-btn--active'
                : ''
            }`}
            onClick={() => setActiveTab('nao-lidas')}
          >
            <span>Não lidas ({naoLidasCount})</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'pendencias'}
            className={`notificacoes-estudante__pill-btn ${
              activeTab === 'pendencias'
                ? 'notificacoes-estudante__pill-btn--active'
                : ''
            }`}
            onClick={() => setActiveTab('pendencias')}
          >
            <span>Prazos ({pendenciasCount})</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'comunicados'}
            className={`notificacoes-estudante__pill-btn ${
              activeTab === 'comunicados'
                ? 'notificacoes-estudante__pill-btn--active'
                : ''
            }`}
            onClick={() => setActiveTab('comunicados')}
          >
            <span>Comunicados ({comunicadosCount})</span>
          </button>
        </div>

        <div className="notificacoes-estudante__search-box">
          <SearchIcon className="notificacoes-estudante__search-icon" />
          <input
            type="text"
            className="notificacoes-estudante__search-input"
            placeholder="Filtrar por título ou disciplina..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            aria-label="Filtrar por título ou disciplina"
          />
          {searchTerm && (
            <button
              type="button"
              className="notificacoes-estudante__search-clear"
              onClick={() => setSearchTerm('')}
              title="Limpar busca"
              aria-label="Limpar busca"
            >
              ×
            </button>
          )}
        </div>
      </div>

      {/* 3. Card Principal de Notificações */}
      <section className="notificacoes-estudante__card">
        <SectionHeading
          title="Central de alertas"
          subtitle="Prazos próximos ou vencidos e avisos institucionais"
          className="notificacoes-estudante__section-header"
        />

        {filteredNotificacoes.length === 0 ? (
          <div className="notificacoes-estudante__empty">
            <div className="notificacoes-estudante__empty-icon">
              {notificacoes.length === 0 ? (
                <BellIcon size={28} />
              ) : (
                <SearchSlashIcon size={36} />
              )}
            </div>
            <h3>
              {notificacoes.length === 0
                ? 'Nenhuma notificação encontrada'
                : 'Nenhum resultado encontrado'}
            </h3>
            <p>
              {notificacoes.length === 0
                ? 'Você não possui pendências ou comunicados no momento.'
                : 'Tente ajustar o filtro ou limpar o termo de pesquisa.'}
            </p>
            {(searchTerm || activeTab !== 'todas') &&
              notificacoes.length > 0 && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setSearchTerm('')
                    setActiveTab('todas')
                  }}
                  className="notificacoes-estudante__reset-btn"
                >
                  Limpar filtros
                </Button>
              )}
          </div>
        ) : (
          <div className="notificacoes-estudante__list">
            {filteredNotificacoes.map((item) => {
              const isLida = lidas.includes(item.id)

              return (
                <article
                  key={item.id}
                  className={`notificacoes-estudante__item ${
                    isLida
                      ? 'notificacoes-estudante__item--read'
                      : 'notificacoes-estudante__item--unread'
                  }`}
                >
                  <DateTile
                    day={item.dateDay}
                    month={item.dateMonth}
                    variant="soft"
                    size="md"
                    className="notificacoes-estudante__item-tile"
                  />

                  <div className="notificacoes-estudante__item-content">
                    <div className="notificacoes-estudante__item-meta">
                      <span
                        className={`notificacoes-estudante__tag ${
                          item.isDisciplina
                            ? 'notificacoes-estudante__tag--disciplina'
                            : 'notificacoes-estudante__tag--institucional'
                        }`}
                      >
                        {item.origem}
                      </span>
                      {item.situacao && (
                        <span
                          className={`notificacoes-estudante__tag notificacoes-estudante__tag--${item.situacao}`}
                        >
                          {item.situacaoLabel ||
                            (item.situacao === 'vencida'
                              ? 'Vencida'
                              : 'Prazo próximo')}
                        </span>
                      )}
                      {!item.isDisciplina && item.temDataCriacaoApi && (
                        <span className="notificacoes-estudante__item-date">
                          {formatarData(item.data)}
                        </span>
                      )}
                    </div>

                    <h3 className="notificacoes-estudante__item-title">
                      {item.titulo}
                    </h3>
                    {item.mensagem && (
                      <p className="notificacoes-estudante__item-message">
                        {item.mensagem}
                      </p>
                    )}
                  </div>

                  <div className="notificacoes-estudante__item-action">
                    <Button
                      variant={isLida ? 'ghost' : 'outline'}
                      size="sm"
                      onClick={() => toggleMarcarComoLida(item.id)}
                      className="notificacoes-estudante__toggle-btn"
                    >
                      <CheckIcon size={14} />
                      <span>
                        {isLida ? 'Marcar como não lida' : 'Marcar como lida'}
                      </span>
                    </Button>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}
