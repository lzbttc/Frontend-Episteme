import { useState, useCallback, useMemo, useEffect, useRef } from 'react'
import Breadcrumb from '../../components/Breadcrumb/Breadcrumb'
import Button from '../../components/Button/Button'
import Input from '../../components/Input/Input'
import Modal from '../../components/Modal/Modal'
import Toast from '../../components/Toast/Toast'
import { EditIcon, SearchIcon, TrashIcon } from '../../components/icons'
import { usePageTitle } from '../../hooks/usePageTitle'
import { useAsyncData } from '../../hooks/useAsyncData'
import { useToast } from '../../hooks/useToast'
import { PATHS } from '../../routes/paths'
import { ErroApi } from '../../services/apiClient'
import {
  listarProfessores,
  enriquecerNomesProfessores,
  criarProfessor,
  atualizarProfessor,
  excluirProfessor,
} from '../../services/turmaService'
import './GerenciamentoProfessores.css'

function iniciais(nome, matricula) {
  const base = String(nome || matricula || 'P').trim()
  const partes = base.split(/\s+/)
  if (partes.length >= 2) {
    return `${partes[0][0]}${partes[partes.length - 1][0]}`.toUpperCase()
  }
  return base.slice(0, 2).toUpperCase()
}

function GerenciamentoProfessores({
  embedded = false,
  onDadosAlterados,
  abrirNovoSignal = 0,
}) {
  usePageTitle(
    embedded ? 'Painel da Coordenação' : 'Cadastro de Professores'
  )
  const { toast, showToast, clearToast } = useToast()
  const [filtroStatus, setFiltroStatus] = useState('todos')
  const [modalAberto, setModalAberto] = useState(false)
  const [profEditando, setProfEditando] = useState(null)
  const [form, setForm] = useState({
    matricula_id: '',
    nome: '',
    ativo: true,
  })
  const [erroModal, setErroModal] = useState('')
  const [salvando, setSalvando] = useState(false)
  const [busca, setBusca] = useState('')

  const [profExcluindo, setProfExcluindo] = useState(null)
  const [excluindo, setExcluindo] = useState(false)

  const carregar = useCallback(async () => {
    const lista = await listarProfessores(0, 100)
    return enriquecerNomesProfessores(lista)
  }, [])

  const { data: professoresBase, loading, error, execute } =
    useAsyncData(carregar)

  const abrirModalNovo = useCallback(() => {
    setProfEditando(null)
    setForm({ matricula_id: '', nome: '', ativo: true })
    setErroModal('')
    setModalAberto(true)
  }, [])

  const ultimoSignalRef = useRef(abrirNovoSignal)
  useEffect(() => {
    if (abrirNovoSignal > 0 && abrirNovoSignal !== ultimoSignalRef.current) {
      ultimoSignalRef.current = abrirNovoSignal
      Promise.resolve().then(() => abrirModalNovo())
    }
  }, [abrirNovoSignal, abrirModalNovo])

  const professores = useMemo(
    () => (Array.isArray(professoresBase) ? professoresBase : []),
    [professoresBase]
  )

  const contadores = useMemo(
    () => ({
      todos: professores.length,
      ativos: professores.filter((p) => p.ativo !== false).length,
      inativos: professores.filter((p) => p.ativo === false).length,
    }),
    [professores]
  )

  const filtrados = useMemo(() => {
    let base = professores
    if (filtroStatus === 'ativos') {
      base = base.filter((p) => p.ativo !== false)
    } else if (filtroStatus === 'inativos') {
      base = base.filter((p) => p.ativo === false)
    }
    const q = busca.trim().toLowerCase()
    if (!q) return base
    return base.filter(
      (p) =>
        String(p.nome || '').toLowerCase().includes(q) ||
        String(p.matricula_id || '').toLowerCase().includes(q)
    )
  }, [professores, filtroStatus, busca])

  function abrirModalEditar(prof) {
    setProfEditando(prof)
    setForm({
      matricula_id: prof.matricula_id || '',
      nome: prof.nome || '',
      ativo: prof.ativo !== false,
    })
    setErroModal('')
    setModalAberto(true)
  }

  function fecharModal() {
    if (salvando) return
    setModalAberto(false)
  }

  async function handleSalvar(e) {
    e.preventDefault()
    if (!form.nome.trim()) {
      setErroModal('Preencha o nome completo do professor.')
      return
    }
    setSalvando(true)
    setErroModal('')
    try {
      if (profEditando) {
        await atualizarProfessor(profEditando.id, {
          matricula_id: profEditando.matricula_id,
          nome: form.nome.trim(),
          ativo: Boolean(form.ativo),
        })
        showToast('Professor atualizado com sucesso.', 'success')
      } else {
        const criado = await criarProfessor({
          nome: form.nome.trim(),
          ativo: Boolean(form.ativo),
        })
        const matGerada = criado?.matricula_id
        showToast(
          matGerada
            ? `Professor cadastrado com sucesso! Matrícula gerada: ${matGerada}.`
            : 'Professor cadastrado com sucesso.',
          'success'
        )
      }
      setModalAberto(false)
      setForm({ matricula_id: '', nome: '', ativo: true })
      await execute()
      onDadosAlterados?.()
    } catch (err) {
      setErroModal(
        err instanceof ErroApi
          ? err.message
          : 'Não foi possível salvar o cadastro do professor.'
      )
    } finally {
      setSalvando(false)
    }
  }

  async function handleAlternarStatus(prof) {
    try {
      await atualizarProfessor(prof.id, {
        matricula_id: prof.matricula_id,
        nome: prof.nome || undefined,
        ativo: prof.ativo === false,
      })
      showToast(
        prof.ativo === false
          ? 'Professor ativado com sucesso.'
          : 'Professor inativado com sucesso.',
        'success'
      )
      await execute()
      onDadosAlterados?.()
    } catch (err) {
      showToast(
        err instanceof ErroApi
          ? err.message
          : 'Não foi possível alterar o status do professor.',
        'error'
      )
    }
  }

  async function handleConfirmarExclusao() {
    if (!profExcluindo) return
    setExcluindo(true)
    try {
      await excluirProfessor(profExcluindo.id)
      setProfExcluindo(null)
      showToast('Professor removido com sucesso.', 'success')
      await execute()
      onDadosAlterados?.()
    } catch (err) {
      showToast(
        err instanceof ErroApi
          ? err.message
          : 'Não foi possível remover o professor.',
        'error'
      )
    } finally {
      setExcluindo(false)
    }
  }

  return (
    <div
      className={`professores-page${embedded ? ' professores-page--embedded' : ''}`}
    >
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={clearToast}
        />
      )}

      {!embedded && (
        <header className="professores-page__header-card">
          <div>
            <Breadcrumb
              items={[
                { label: 'Portal Acadêmico', to: PATHS.inicio },
                { label: 'Painel da Coordenação', to: PATHS.inicio },
                { label: 'Professores' },
              ]}
            />
            <h1 className="professores-page__title">Professores</h1>
            <p className="professores-page__subtitle">
              Gerencie os docentes vinculados às turmas da instituição.
            </p>
          </div>

          <Button variant="primary" size="md" onClick={abrirModalNovo}>
            + Novo professor
          </Button>
        </header>
      )}

      <div className="professores-page__toolbar">
        <div
          className="professores-page__pills"
          role="tablist"
          aria-label="Filtrar professores por status"
        >
          {[
            { id: 'todos', label: `Todos (${contadores.todos})` },
            { id: 'ativos', label: `Ativos (${contadores.ativos})` },
            { id: 'inativos', label: `Inativos (${contadores.inativos})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={filtroStatus === tab.id}
              className={`professores-page__pill ${
                filtroStatus === tab.id ? 'professores-page__pill--active' : ''
              }`}
              onClick={() => setFiltroStatus(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="professores-page__search">
          <span className="professores-page__search-icon" aria-hidden="true">
            <SearchIcon size={16} />
          </span>
          <input
            type="search"
            className="professores-page__search-input"
            placeholder="Buscar por nome ou matrícula..."
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            aria-label="Buscar professor"
          />
        </div>
      </div>

      <section className="professores-card">
        {loading ? (
          <p className="professores-empty">Carregando professores...</p>
        ) : error ? (
          <div className="professores-state" role="alert">
            <p className="professores-empty">
              Não foi possível carregar a lista de professores.
            </p>
            <Button variant="primary" size="sm" onClick={execute}>
              Tentar novamente
            </Button>
          </div>
        ) : filtrados.length === 0 ? (
          <p className="professores-empty">
            Nenhum professor encontrado até o momento.
          </p>
        ) : (
          <div className="professores-table-wrap">
            <table className="professores-table">
              <thead>
                <tr>
                  <th>Professor</th>
                  <th>Matrícula</th>
                  <th>Status</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                {filtrados.map((prof) => (
                  <tr key={prof.id}>
                    <td>
                      <div className="professores-user">
                        <span className="professores-avatar" aria-hidden="true">
                          {iniciais(prof.nome, prof.matricula_id)}
                        </span>
                        <strong>{prof.nome || 'Docente sem nome'}</strong>
                      </div>
                    </td>
                    <td>{prof.matricula_id || '—'}</td>
                    <td>
                      <span
                        className={`professores-badge ${
                          prof.ativo !== false
                            ? 'professores-badge--ativo'
                            : 'professores-badge--inativo'
                        }`}
                      >
                        {prof.ativo !== false ? 'Ativo' : 'Inativo'}
                      </span>
                    </td>
                    <td>
                      <div className="professores-row-actions">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => abrirModalEditar(prof)}
                        >
                          <EditIcon size={13} />
                          Editar
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleAlternarStatus(prof)}
                        >
                          {prof.ativo !== false ? 'Inativar' : 'Ativar'}
                        </Button>
                        <button
                          type="button"
                          className="professores-btn-danger-outline"
                          onClick={() => setProfExcluindo(prof)}
                          aria-label={`Remover professor ${prof.nome || prof.matricula_id}`}
                          title="Remover professor"
                        >
                          <TrashIcon size={14} />
                          <span>Remover</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <Modal
        isOpen={modalAberto}
        onClose={fecharModal}
        title={profEditando ? 'Editar professor' : 'Cadastrar Professor'}
      >
        <form className="professores-form" onSubmit={handleSalvar}>
          {erroModal && (
            <p className="professores-alert-error" role="alert">
              {erroModal}
            </p>
          )}

          {profEditando ? (
            <Input
              id="prof-matricula"
              label="Matrícula"
              value={form.matricula_id}
              disabled
            />
          ) : (
            <p className="professores-form__hint">
              A matrícula será gerada automaticamente ao cadastrar.
            </p>
          )}

          <Input
            id="prof-nome"
            label="Nome completo"
            value={form.nome}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, nome: e.target.value }))
            }
            placeholder="Ex.: Rafael Oliveira"
            required
          />

          <label className="professores-checkbox-row">
            <input
              type="checkbox"
              checked={form.ativo}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, ativo: e.target.checked }))
              }
            />
            <span>Cadastro ativo</span>
          </label>

          <div className="professores-modal-actions">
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
                : profEditando
                  ? 'Salvar alterações'
                  : 'Cadastrar'}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(profExcluindo)}
        onClose={() => !excluindo && setProfExcluindo(null)}
        title="Remover professor?"
      >
        <div className="professores-form">
          <p className="professores-confirm-text">
            Tem certeza que deseja remover o professor{' '}
            <strong>
              {profExcluindo?.nome || profExcluindo?.matricula_id}
            </strong>
            ? Esta ação não pode ser desfeita.
          </p>
          <div className="professores-modal-actions">
            <Button
              type="button"
              variant="ghost"
              size="md"
              onClick={() => setProfExcluindo(null)}
              disabled={excluindo}
            >
              Cancelar
            </Button>
            <button
              type="button"
              className="professores-btn-danger-solid"
              onClick={handleConfirmarExclusao}
              disabled={excluindo}
            >
              {excluindo ? 'Removendo...' : 'Remover'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  )
}

export default GerenciamentoProfessores
