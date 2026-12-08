import { useState, useCallback, useMemo } from 'react'
import Breadcrumb from '../../components/Breadcrumb/Breadcrumb'
import Button from '../../components/Button/Button'
import DateTile from '../../components/DateTile/DateTile'
import SectionHeading from '../../components/SectionHeading/SectionHeading'
import { ArrowRightIcon, SearchIcon } from '../../components/icons'
import { PATHS, turmaPath } from '../../routes/paths'
import { usePageTitle } from '../../hooks/usePageTitle'
import { useAsyncData } from '../../hooks/useAsyncData'
import { listarCompromissos } from '../../services/alunoService'
import './ProximosCompromissos.css'

const OPCOES_LIMITE = [10, 20, 30, 50]

function ProximosCompromissos() {
  usePageTitle('Próximos Compromissos')
  const [limite, setLimite] = useState(10)
  const [filtroTipo, setFiltroTipo] = useState('todos')
  const [busca, setBusca] = useState('')

  const carregar = useCallback(() => listarCompromissos(limite), [limite])
  const { data, loading, error, execute } = useAsyncData(carregar, [carregar])

  const compromissos = useMemo(() => (Array.isArray(data) ? data : []), [data])

  const filtrados = useMemo(() => {
    const termo = busca.trim().toLowerCase()
    return compromissos.filter((item) => {
      if (filtroTipo === 'avaliacao' && item.tipo !== 'Avaliação') return false
      if (filtroTipo === 'entrega' && item.tipo !== 'Entrega') return false
      if (termo) {
        const emTitulo = (item.titulo || '').toLowerCase().includes(termo)
        const emDisc = (item.disciplina || '').toLowerCase().includes(termo)
        return emTitulo || emDisc
      }
      return true
    })
  }, [compromissos, filtroTipo, busca])

  return (
    <div className="proximos-compromissos">
      <header className="proximos-compromissos__header-card">
        <Breadcrumb
          items={[
            { label: 'Portal Acadêmico', to: PATHS.inicio },
            { label: 'Próximos Compromissos' },
          ]}
        />
        <div>
          <h1 className="proximos-compromissos__title">
            Próximos Compromissos
          </h1>
          <p className="proximos-compromissos__subtitle">
            Atividades avaliativas, entregas e prazos ordenados por data.
          </p>
        </div>
      </header>

      <div className="proximos-compromissos__toolbar">
        <div
          className="proximos-compromissos__pills"
          role="tablist"
          aria-label="Filtrar por tipo de compromisso"
        >
          <button
            type="button"
            role="tab"
            aria-selected={filtroTipo === 'todos'}
            className={`proximos-compromissos__pill ${
              filtroTipo === 'todos'
                ? 'proximos-compromissos__pill--active'
                : ''
            }`}
            onClick={() => setFiltroTipo('todos')}
          >
            Todos ({compromissos.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={filtroTipo === 'avaliacao'}
            className={`proximos-compromissos__pill ${
              filtroTipo === 'avaliacao'
                ? 'proximos-compromissos__pill--active'
                : ''
            }`}
            onClick={() => setFiltroTipo('avaliacao')}
          >
            Avaliações
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={filtroTipo === 'entrega'}
            className={`proximos-compromissos__pill ${
              filtroTipo === 'entrega'
                ? 'proximos-compromissos__pill--active'
                : ''
            }`}
            onClick={() => setFiltroTipo('entrega')}
          >
            Entregas
          </button>
        </div>

        <div className="proximos-compromissos__controls">
          <div className="proximos-compromissos__search-box">
            <SearchIcon
              className="proximos-compromissos__search-icon"
              size={16}
            />
            <input
              type="text"
              className="proximos-compromissos__search-input"
              placeholder="Buscar por título ou disciplina..."
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              aria-label="Buscar compromissos"
            />
            {busca && (
              <button
                type="button"
                className="proximos-compromissos__search-clear"
                onClick={() => setBusca('')}
                title="Limpar busca"
                aria-label="Limpar busca"
              >
                ×
              </button>
            )}
          </div>

          <label className="proximos-compromissos__limite-wrap">
            <span>Exibir até:</span>
            <select
              className="proximos-compromissos__select"
              value={limite}
              onChange={(e) => setLimite(Number(e.target.value))}
              aria-label="Limite de compromissos"
            >
              {OPCOES_LIMITE.map((valor) => (
                <option key={valor} value={valor}>
                  {valor}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      <section className="proximos-compromissos__card">
        <SectionHeading
          title="Agenda de compromissos"
          subtitle="Atividades avaliativas e entregas previstas"
          className="proximos-compromissos__section-header"
        />

        {loading ? (
          <div className="proximos-compromissos__list" aria-busy="true">
            {[0, 1, 2, 3].map((idx) => (
              <div key={idx} className="proximos-compromissos__skeleton" />
            ))}
          </div>
        ) : error ? (
          <div className="proximos-compromissos__state--error">
            <p className="proximos-compromissos__state-text">
              Não foi possível carregar os próximos compromissos.
            </p>
            <Button variant="outline" size="sm" onClick={() => execute()}>
              Tentar novamente
            </Button>
          </div>
        ) : filtrados.length === 0 ? (
          <div className="proximos-compromissos__empty">
            <h3 className="proximos-compromissos__empty-title">
              Nenhum compromisso agendado
            </h3>
            <p className="proximos-compromissos__empty-desc">
              {filtroTipo !== 'todos' || busca.trim()
                ? 'Nenhum compromisso corresponde aos filtros aplicados.'
                : 'Você não possui avaliações ou entregas próximas no momento.'}
            </p>
            {(filtroTipo !== 'todos' || busca.trim()) && (
              <Button
                variant="outline"
                size="sm"
                className="proximos-compromissos__empty-reset"
                onClick={() => {
                  setFiltroTipo('todos')
                  setBusca('')
                }}
              >
                Limpar filtros
              </Button>
            )}
          </div>
        ) : (
          <div className="proximos-compromissos__list">
            {filtrados.map((item) => {
              const ehAvaliacao = item.tipo === 'Avaliação'
              return (
                <article
                  key={`${item.tipo}-${item.id}`}
                  className={`proximos-compromissos__item ${
                    ehAvaliacao
                      ? 'proximos-compromissos__item--avaliacao'
                      : 'proximos-compromissos__item--entrega'
                  }`}
                >
                  <DateTile
                    day={item.dateDay}
                    month={item.dateMonth}
                    size="md"
                    tone={ehAvaliacao ? 'strong' : 'soft'}
                  />

                  <div className="proximos-compromissos__item-content">
                    <div className="proximos-compromissos__item-meta">
                      <span
                        className={`proximos-compromissos__badge ${
                          ehAvaliacao
                            ? 'proximos-compromissos__badge--avaliacao'
                            : 'proximos-compromissos__badge--entrega'
                        }`}
                      >
                        {item.tipo}
                      </span>
                      <span className="proximos-compromissos__disciplina">
                        {item.disciplina}
                      </span>
                    </div>

                    <h2 className="proximos-compromissos__item-title">
                      {item.titulo}
                    </h2>

                    <p className="proximos-compromissos__item-date">
                      {item.formattedDate}
                      {item.time ? ` • ${item.time}` : ''}
                    </p>
                  </div>

                  {item.turma_id && (
                    <div className="proximos-compromissos__item-action">
                      <Button
                        variant="outline"
                        size="sm"
                        to={turmaPath(item.turma_id)}
                      >
                        <span>Acessar turma</span>
                        <ArrowRightIcon size={12} />
                      </Button>
                    </div>
                  )}
                </article>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}

export default ProximosCompromissos
