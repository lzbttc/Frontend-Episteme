import { useState, useCallback, useMemo } from 'react'
import Breadcrumb from '../../components/Breadcrumb/Breadcrumb'
import Button from '../../components/Button/Button'
import Input from '../../components/Input/Input'
import Modal from '../../components/Modal/Modal'
import Toast from '../../components/Toast/Toast'
import {
  CalendarIcon,
  EditIcon,
  SearchIcon,
  TrashIcon,
} from '../../components/icons'
import { useAuth } from '../../hooks/useAuth'
import { usePageTitle } from '../../hooks/usePageTitle'
import { useAsyncData } from '../../hooks/useAsyncData'
import { useToast } from '../../hooks/useToast'
import { PATHS } from '../../routes/paths'
import { ErroApi, requisitar } from '../../services/apiClient'
import { obterPeriodosMatricula } from '../../services/matriculaService'
import { listarComunicados } from '../../services/comunicadoService'
import './CalendarioAcademico.css'

const MESES = [
  'JAN',
  'FEV',
  'MAR',
  'ABR',
  'MAI',
  'JUN',
  'JUL',
  'AGO',
  'SET',
  'OUT',
  'NOV',
  'DEZ',
]

const FILTROS = [
  { id: 'todos', label: 'Todos' },
  { id: 'eventos', label: 'Eventos' },
  { id: 'matricula', label: 'Matrícula' },
  { id: 'comunicados', label: 'Comunicados' },
]

function parseDataLocal(valor) {
  if (!valor) return null
  const texto = String(valor).trim()
  const matchIso = /^(\d{4})-(\d{2})-(\d{2})/.exec(texto)
  if (matchIso) {
    return new Date(
      Number(matchIso[1]),
      Number(matchIso[2]) - 1,
      Number(matchIso[3])
    )
  }
  const d = new Date(texto)
  return Number.isNaN(d.getTime()) ? null : d
}

function formatarDataBr(valor) {
  if (!valor) return '—'
  const d = parseDataLocal(valor)
  if (!d) return String(valor)
  return d.toLocaleDateString('pt-BR')
}

function extrairDiaMes(valor) {
  const d = parseDataLocal(valor)
  if (!d) {
    return { dia: '—', mes: '---' }
  }
  return {
    dia: String(d.getDate()).padStart(2, '0'),
    mes: MESES[d.getMonth()],
  }
}

function paraInputDate(valor) {
  if (!valor) return ''
  const matchIso = /^(\d{4}-\d{2}-\d{2})/.exec(String(valor).trim())
  return matchIso ? matchIso[1] : ''
}

const FORM_EVENTO_INICIAL = {
  titulo: '',
  tipo: 'Acadêmico',
  data_inicio: '',
  data_fim: '',
  periodo_letivo: '2026.2',
  descricao: '',
}

function CalendarioAcademico() {
  usePageTitle('Calendário Acadêmico')
  const { eAdmin } = useAuth()
  const { toast, showToast, clearToast } = useToast()

  const [filtro, setFiltro] = useState('todos')
  const [busca, setBusca] = useState('')
  const [inicioHoje] = useState(() => {
    const h = new Date()
    return new Date(h.getFullYear(), h.getMonth(), h.getDate()).getTime()
  })

  // Gestão Admin de eventos
  const [modalAberto, setModalAberto] = useState(false)
  const [eventoEditando, setEventoEditando] = useState(null)
  const [form, setForm] = useState(FORM_EVENTO_INICIAL)
  const [erroModal, setErroModal] = useState('')
  const [salvando, setSalvando] = useState(false)

  const [eventoExcluindo, setEventoExcluindo] = useState(null)
  const [excluindo, setExcluindo] = useState(false)

  const carregar = useCallback(async () => {
    const [calendarioRes, periodosRes, comunicadosRes] =
      await Promise.allSettled([
        requisitar('academico', '/calendario/eventos'),
        obterPeriodosMatricula(),
        listarComunicados(),
      ])

    const eventos = []

    if (calendarioRes.status === 'fulfilled') {
      const listaCal = Array.isArray(calendarioRes.value)
        ? calendarioRes.value
        : calendarioRes.value?.eventos || []
      listaCal.forEach((ev) => {
        const intervalo = ev.data_fim
          ? `De ${formatarDataBr(ev.data_inicio)} até ${formatarDataBr(ev.data_fim)}`
          : formatarDataBr(ev.data_inicio)
        const detalhes = [
          intervalo,
          ev.periodo_letivo ? `Período ${ev.periodo_letivo}` : '',
          ev.descricao || '',
        ]
          .filter(Boolean)
          .join(' — ')

        eventos.push({
          id: `cal-${ev.id}`,
          rawId: ev.id,
          raw: ev,
          grupo: 'eventos',
          titulo: ev.titulo || 'Evento Acadêmico',
          descricao: detalhes,
          dataOrdenacao: ev.data_inicio || '',
          categoria: ev.tipo || 'Acadêmico',
        })
      })
    }

    if (periodosRes.status === 'fulfilled' && Array.isArray(periodosRes.value)) {
      periodosRes.value.forEach((p) => {
        eventos.push({
          id: `periodo-${p.periodo_letivo || p.id}`,
          grupo: 'matricula',
          titulo: `Período de Matrícula ${p.periodo_letivo || ''}`.trim(),
          descricao: `De ${formatarDataBr(p.data_inicial)} até ${formatarDataBr(p.data_final)}`,
          dataOrdenacao: p.data_inicial || '',
          categoria: p.status === 'aberto' ? 'Matrícula Aberta' : 'Matrícula',
        })
      })
    }

    if (comunicadosRes.status === 'fulfilled') {
      const lista = Array.isArray(comunicadosRes.value)
        ? comunicadosRes.value
        : comunicadosRes.value?.comunicados || []
      lista.forEach((c) => {
        const dataRef = c.inicio_em || c.publicado_em || c.data
        if (dataRef) {
          eventos.push({
            id: `comunicado-${c.id}`,
            grupo: 'comunicados',
            titulo: c.titulo || c.title || 'Evento Institucional',
            descricao: `${formatarDataBr(dataRef)} — ${c.resumo || c.summary || c.conteudo || ''}`,
            dataOrdenacao: dataRef,
            categoria: 'Comunicado',
          })
        }
      })
    }

    return eventos.sort((a, b) => {
      const da = parseDataLocal(a.dataOrdenacao)?.getTime() || 0
      const db = parseDataLocal(b.dataOrdenacao)?.getTime() || 0
      return da - db
    })
  }, [])

  const { data: eventos, loading, error, execute } = useAsyncData(carregar)

  const filtrados = useMemo(() => {
    if (!Array.isArray(eventos)) return []
    return eventos.filter((ev) => {
      if (filtro !== 'todos' && ev.grupo !== filtro) return false
      if (busca.trim()) {
        const q = busca.trim().toLowerCase()
        return (
          String(ev.titulo).toLowerCase().includes(q) ||
          String(ev.descricao).toLowerCase().includes(q)
        )
      }
      return true
    })
  }, [eventos, filtro, busca])

  // Apenas eventos futuros (data >= hoje), ordenados pelo mais próximo
  const proximoMarco = useMemo(() => {
    if (!Array.isArray(eventos) || eventos.length === 0) return null
    const futuros = eventos.filter((ev) => {
      const d = parseDataLocal(ev.dataOrdenacao)
      return d && d.getTime() >= inicioHoje
    })
    return futuros[0] || null
  }, [eventos, inicioHoje])

  function abrirModalNovo() {
    setEventoEditando(null)
    setForm(FORM_EVENTO_INICIAL)
    setErroModal('')
    setModalAberto(true)
  }

  function abrirModalEditar(ev) {
    const raw = ev.raw || {}
    setEventoEditando(ev)
    setForm({
      titulo: raw.titulo || ev.titulo || '',
      tipo: raw.tipo || ev.categoria || 'Acadêmico',
      data_inicio: paraInputDate(raw.data_inicio || ev.dataOrdenacao),
      data_fim: paraInputDate(raw.data_fim || raw.data_inicio || ev.dataOrdenacao),
      periodo_letivo: raw.periodo_letivo || '2026.2',
      descricao: raw.descricao || '',
    })
    setErroModal('')
    setModalAberto(true)
  }

  function fecharModal() {
    if (salvando) return
    setModalAberto(false)
  }

  async function handleSalvarEvento(e) {
    e.preventDefault()
    if (!form.titulo.trim() || !form.data_inicio || !form.periodo_letivo.trim()) {
      setErroModal('Preencha título, data de início e período letivo.')
      return
    }
    const dataFim = form.data_fim || form.data_inicio
    const payload = {
      titulo: form.titulo.trim(),
      tipo: form.tipo.trim() || 'Acadêmico',
      data_inicio: `${form.data_inicio}T00:00:00`,
      data_fim: `${dataFim}T23:59:59`,
      periodo_letivo: form.periodo_letivo.trim(),
      descricao: form.descricao.trim() || null,
      publico: true,
    }
    setSalvando(true)
    setErroModal('')
    try {
      if (eventoEditando?.rawId) {
        await requisitar(
          'academico',
          `/calendario/eventos/${eventoEditando.rawId}`,
          { metodo: 'PUT', corpo: payload }
        )
        showToast('Evento atualizado com sucesso.', 'success')
      } else {
        await requisitar('academico', '/calendario/eventos', {
          metodo: 'POST',
          corpo: payload,
        })
        showToast('Evento cadastrado com sucesso.', 'success')
      }
      setModalAberto(false)
      await execute()
    } catch (err) {
      setErroModal(
        err instanceof ErroApi
          ? err.message
          : 'Não foi possível salvar o evento.'
      )
    } finally {
      setSalvando(false)
    }
  }

  async function handleConfirmarExclusao() {
    if (!eventoExcluindo?.rawId) return
    setExcluindo(true)
    try {
      await requisitar(
        'academico',
        `/calendario/eventos/${eventoExcluindo.rawId}`,
        { metodo: 'DELETE' }
      )
      setEventoExcluindo(null)
      showToast('Evento excluído com sucesso.', 'success')
      await execute()
    } catch (err) {
      showToast(
        err instanceof ErroApi
          ? err.message
          : 'Não foi possível excluir o evento.',
        'error'
      )
    } finally {
      setExcluindo(false)
    }
  }

  return (
    <div className="calendario-page">
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={clearToast}
        />
      )}

      <header className="calendario-page__header-card">
        <div className="calendario-page__header-row">
          <div>
            <Breadcrumb
              items={[
                { label: 'Portal Acadêmico', to: PATHS.inicio },
                { label: 'Calendário Acadêmico' },
              ]}
            />
            <h1 className="calendario-page__title">Calendário Acadêmico</h1>
            <p className="calendario-page__subtitle">
              Datas oficiais de matrícula, prazos letivos e eventos
              institucionais.
            </p>
          </div>
          {eAdmin && (
            <Button variant="primary" size="md" onClick={abrirModalNovo}>
              + Novo evento
            </Button>
          )}
        </div>
      </header>

      <div className="calendario-page__filters">
        <div
          className="calendario-page__pills"
          role="tablist"
          aria-label="Filtrar eventos"
        >
          {FILTROS.map((f) => (
            <button
              key={f.id}
              type="button"
              role="tab"
              aria-selected={filtro === f.id}
              className={`calendario-page__pill ${
                filtro === f.id ? 'calendario-page__pill--active' : ''
              }`}
              onClick={() => setFiltro(f.id)}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="calendario-page__search">
          <span className="calendario-page__search-icon" aria-hidden="true">
            <SearchIcon size={16} />
          </span>
          <input
            type="search"
            className="calendario-page__search-input"
            placeholder="Buscar evento ou prazo..."
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            aria-label="Buscar evento"
          />
        </div>
      </div>

      <div className="calendario-page__grid">
        <div>
          {loading ? (
            <div className="calendario-page__state">
              <p>Carregando calendário acadêmico...</p>
            </div>
          ) : error ? (
            <div className="calendario-page__state" role="alert">
              <p>Não foi possível carregar o calendário acadêmico.</p>
              <Button variant="primary" size="sm" onClick={execute}>
                Tentar novamente
              </Button>
            </div>
          ) : filtrados.length === 0 ? (
            <div className="calendario-page__state">
              <p>Nenhum evento encontrado para o filtro selecionado.</p>
            </div>
          ) : (
            <div className="calendario-list">
              {filtrados.map((ev) => {
                const { dia, mes } = extrairDiaMes(ev.dataOrdenacao)
                return (
                  <article key={ev.id} className="calendario-item">
                    <div
                      className="calendario-item__date-tile"
                      aria-hidden="true"
                    >
                      <span className="calendario-item__day">{dia}</span>
                      <span className="calendario-item__month">{mes}</span>
                    </div>
                    <div className="calendario-item__body">
                      <h2 className="calendario-item__title">{ev.titulo}</h2>
                      <p className="calendario-item__desc">{ev.descricao}</p>
                    </div>
                    <div className="calendario-item__side">
                      <span className="calendario-item__badge">
                        {ev.categoria}
                      </span>
                      {eAdmin && ev.grupo === 'eventos' && ev.rawId && (
                        <div className="calendario-item__actions">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => abrirModalEditar(ev)}
                          >
                            <EditIcon size={13} />
                            Editar
                          </Button>
                          <button
                            type="button"
                            className="calendario-item__btn-delete"
                            onClick={() => setEventoExcluindo(ev)}
                            aria-label={`Excluir evento ${ev.titulo}`}
                            title="Excluir evento"
                          >
                            <TrashIcon size={14} />
                          </button>
                        </div>
                      )}
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </div>

        <aside className="calendario-highlight" aria-label="Próximo Marco">
          <div className="calendario-highlight__head">
            <span className="calendario-highlight__tile" aria-hidden="true">
              <CalendarIcon size={20} />
            </span>
            <div>
              <h2 className="calendario-highlight__title">Próximo Marco</h2>
              <p className="calendario-highlight__sub">
                Destaque do calendário vigente
              </p>
            </div>
          </div>

          {proximoMarco ? (
            <div className="calendario-highlight__card">
              <strong>{proximoMarco.titulo}</strong>
              <span>{proximoMarco.descricao}</span>
            </div>
          ) : (
            <p className="calendario-highlight__empty">
              Nenhum marco futuro agendado para este período.
            </p>
          )}
        </aside>
      </div>

      {eAdmin && (
        <>
          <Modal
            isOpen={modalAberto}
            onClose={fecharModal}
            title={eventoEditando ? 'Editar evento' : 'Novo evento'}
          >
            <form className="calendario-form" onSubmit={handleSalvarEvento}>
              {erroModal && (
                <p className="calendario-form__error" role="alert">
                  {erroModal}
                </p>
              )}

              <Input
                label="Título do evento"
                value={form.titulo}
                onChange={(e) =>
                  setForm((p) => ({ ...p, titulo: e.target.value }))
                }
                placeholder="Ex.: Início das aulas 2026.2"
                required
              />

              <div className="calendario-form__grid-2">
                <Input
                  label="Tipo"
                  value={form.tipo}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, tipo: e.target.value }))
                  }
                  placeholder="Ex.: Acadêmico"
                  required
                />
                <Input
                  label="Período letivo"
                  value={form.periodo_letivo}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, periodo_letivo: e.target.value }))
                  }
                  placeholder="Ex.: 2026.2"
                  required
                />
              </div>

              <div className="calendario-form__grid-2">
                <Input
                  label="Data inicial"
                  type="date"
                  value={form.data_inicio}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, data_inicio: e.target.value }))
                  }
                  required
                />
                <Input
                  label="Data final"
                  type="date"
                  value={form.data_fim}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, data_fim: e.target.value }))
                  }
                />
              </div>

              <div className="calendario-form__field">
                <label
                  htmlFor="evento-descricao"
                  className="calendario-form__label"
                >
                  Descrição
                </label>
                <textarea
                  id="evento-descricao"
                  className="calendario-form__textarea"
                  rows={3}
                  value={form.descricao}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, descricao: e.target.value }))
                  }
                  placeholder="Detalhes ou orientações do evento..."
                />
              </div>

              <div className="calendario-form__actions">
                <Button
                  type="button"
                  variant="ghost"
                  size="md"
                  onClick={fecharModal}
                  disabled={salvando}
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  disabled={salvando}
                >
                  {salvando
                    ? 'Salvando...'
                    : eventoEditando
                      ? 'Salvar alterações'
                      : 'Criar evento'}
                </Button>
              </div>
            </form>
          </Modal>

          <Modal
            isOpen={Boolean(eventoExcluindo)}
            onClose={() => !excluindo && setEventoExcluindo(null)}
            title="Excluir evento?"
          >
            <div className="calendario-form">
              <p className="calendario-form__confirm">
                Tem certeza que deseja excluir o evento{' '}
                <strong>{eventoExcluindo?.titulo}</strong>? Esta ação não pode
                ser desfeita.
              </p>
              <div className="calendario-form__actions">
                <Button
                  type="button"
                  variant="ghost"
                  size="md"
                  onClick={() => setEventoExcluindo(null)}
                  disabled={excluindo}
                >
                  Cancelar
                </Button>
                <button
                  type="button"
                  className="calendario-form__btn-danger"
                  onClick={handleConfirmarExclusao}
                  disabled={excluindo}
                >
                  {excluindo ? 'Excluindo...' : 'Excluir'}
                </button>
              </div>
            </div>
          </Modal>
        </>
      )}
    </div>
  )
}

export default CalendarioAcademico
