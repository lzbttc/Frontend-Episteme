import { useState, useCallback, useMemo } from 'react'
import Breadcrumb from '../../components/Breadcrumb/Breadcrumb'
import Button from '../../components/Button/Button'
import { SearchIcon } from '../../components/icons'
import { usePageTitle } from '../../hooks/usePageTitle'
import { useAsyncData } from '../../hooks/useAsyncData'
import { PATHS, turmaPath } from '../../routes/paths'
import { obterDesempenhoPorDisciplina } from '../../services/desempenhoService'
import './DesempenhoAcademico.css'

const FILTROS = [
  { id: 'todas', label: 'Todas' },
  { id: 'em-andamento', label: 'Em andamento' },
  { id: 'concluidas', label: 'Concluídas' },
]

function DesempenhoAcademico() {
  usePageTitle('Desempenho Acadêmico')
  const [filtro, setFiltro] = useState('todas')
  const [busca, setBusca] = useState('')

  const carregar = useCallback(() => obterDesempenhoPorDisciplina(), [])
  const { data: disciplinas, loading, error, execute } = useAsyncData(carregar)

  const resumo = useMemo(() => {
    if (!Array.isArray(disciplinas) || disciplinas.length === 0) {
      return { mediaGeral: null, frequenciaMedia: null, total: 0 }
    }
    const comMedia = disciplinas.filter((d) => d.media != null)
    const comFreq = disciplinas.filter((d) => d.frequencia != null)
    const mediaGeral = comMedia.length
      ? comMedia.reduce((acc, d) => acc + d.media, 0) / comMedia.length
      : null
    const frequenciaMedia = comFreq.length
      ? Math.round(
          comFreq.reduce((acc, d) => acc + d.frequencia, 0) / comFreq.length
        )
      : null
    return { mediaGeral, frequenciaMedia, total: disciplinas.length }
  }, [disciplinas])

  const filtradas = useMemo(() => {
    if (!Array.isArray(disciplinas)) return []
    return disciplinas.filter((item) => {
      const sit = String(item.situacao || '').toLowerCase()
      if (filtro === 'em-andamento' && sit.includes('aprov')) return false
      if (filtro === 'concluidas' && !sit.includes('aprov')) return false
      if (busca.trim()) {
        const q = busca.trim().toLowerCase()
        return (
          String(item.nome || '').toLowerCase().includes(q) ||
          String(item.codigo || '').toLowerCase().includes(q)
        )
      }
      return true
    })
  }, [disciplinas, filtro, busca])

  return (
    <div className="desempenho-page">
      <header className="desempenho-page__header-card">
        <Breadcrumb
          items={[
            { label: 'Portal Acadêmico', to: PATHS.inicio },
            { label: 'Desempenho Acadêmico' },
          ]}
        />
        <h1 className="desempenho-page__title">Desempenho Acadêmico</h1>
        <p className="desempenho-page__subtitle">
          Acompanhe suas notas, avaliações e frequência por disciplina no
          semestre vigente.
        </p>
      </header>

      {!loading && !error && resumo.total > 0 && (
        <section
          className="desempenho-page__summary"
          aria-label="Resumo geral de desempenho"
        >
          <div className="desempenho-page__summary-tile">
            <span className="desempenho-page__summary-label">Média Geral</span>
            <span className="desempenho-page__summary-value">
              {resumo.mediaGeral != null
                ? resumo.mediaGeral.toLocaleString('pt-BR', {
                    minimumFractionDigits: 1,
                    maximumFractionDigits: 1,
                  })
                : '—'}
            </span>
          </div>
          <div className="desempenho-page__summary-tile">
            <span className="desempenho-page__summary-label">
              Frequência Média
            </span>
            <span className="desempenho-page__summary-value">
              {resumo.frequenciaMedia != null
                ? `${resumo.frequenciaMedia}%`
                : '—'}
            </span>
          </div>
          <div className="desempenho-page__summary-tile">
            <span className="desempenho-page__summary-label">Disciplinas</span>
            <span className="desempenho-page__summary-value">
              {resumo.total}
            </span>
          </div>
        </section>
      )}

      {!loading && !error && disciplinas && disciplinas.length > 0 && (
        <div className="desempenho-page__filters">
          <div
            className="desempenho-page__pills"
            role="tablist"
            aria-label="Filtrar disciplinas"
          >
            {FILTROS.map((f) => (
              <button
                key={f.id}
                type="button"
                role="tab"
                aria-selected={filtro === f.id}
                className={`desempenho-page__pill ${
                  filtro === f.id ? 'desempenho-page__pill--active' : ''
                }`}
                onClick={() => setFiltro(f.id)}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="desempenho-page__search">
            <span className="desempenho-page__search-icon" aria-hidden="true">
              <SearchIcon size={16} />
            </span>
            <input
              type="search"
              className="desempenho-page__search-input"
              placeholder="Buscar disciplina ou código..."
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              aria-label="Buscar disciplina"
            />
          </div>
        </div>
      )}

      {loading ? (
        <div className="desempenho-page__state">
          <p>Carregando desempenho acadêmico...</p>
        </div>
      ) : error ? (
        <div className="desempenho-page__state" role="alert">
          <p>Não foi possível carregar o seu desempenho acadêmico.</p>
          <Button variant="primary" size="sm" onClick={execute}>
            Tentar novamente
          </Button>
        </div>
      ) : filtradas.length === 0 ? (
        <div className="desempenho-page__state">
          <p>Nenhum registro de desempenho encontrado.</p>
        </div>
      ) : (
        <div className="desempenho-page__grid">
          {filtradas.map((item) => {
            const aprovado = String(item.situacao || '')
              .toLowerCase()
              .includes('aprov')
            return (
              <article key={item.id} className="desempenho-card">
                <div className="desempenho-card__header">
                  <div>
                    <div className="desempenho-card__badges">
                      {item.codigo && (
                        <span className="desempenho-card__code">
                          {item.codigo}
                        </span>
                      )}
                      <span
                        className={`desempenho-card__status ${
                          aprovado ? 'desempenho-card__status--aprovado' : ''
                        }`}
                      >
                        {item.situacao || 'Em andamento'}
                      </span>
                    </div>
                    <h2 className="desempenho-card__title">{item.nome}</h2>
                  </div>
                  <Button variant="outline" size="sm" to={turmaPath(item.id)}>
                    Abrir turma
                  </Button>
                </div>

                <div className="desempenho-card__metrics">
                  <div className="desempenho-card__metric">
                    <span className="desempenho-card__metric-label">Média</span>
                    <span className="desempenho-card__metric-value">
                      {item.media != null
                        ? item.media.toLocaleString('pt-BR', {
                            minimumFractionDigits: 1,
                          })
                        : '—'}
                    </span>
                  </div>
                  <div className="desempenho-card__metric">
                    <span className="desempenho-card__metric-label">
                      Frequência
                    </span>
                    <span className="desempenho-card__metric-value">
                      {item.frequencia != null ? `${item.frequencia}%` : '—'}
                    </span>
                  </div>
                </div>

                {item.avaliacoes.length > 0 && (
                  <ul className="desempenho-card__avaliacoes">
                    {item.avaliacoes.map((av, idx) => (
                      <li
                        key={av.id || idx}
                        className="desempenho-card__avaliacao"
                      >
                        <span>
                          {av.titulo || av.nome || `Avaliação ${idx + 1}`}
                        </span>
                        <strong>{av.nota != null ? av.nota : '—'}</strong>
                      </li>
                    ))}
                  </ul>
                )}
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default DesempenhoAcademico
