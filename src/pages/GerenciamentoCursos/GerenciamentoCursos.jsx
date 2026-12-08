import { useState, useCallback, useMemo, useEffect, useRef } from 'react'
import Breadcrumb from '../../components/Breadcrumb/Breadcrumb'
import Button from '../../components/Button/Button'
import Input from '../../components/Input/Input'
import Modal from '../../components/Modal/Modal'
import Toast from '../../components/Toast/Toast'
import { EditIcon, SearchIcon, TrashIcon } from '../../components/icons'
import { PATHS } from '../../routes/paths'
import { usePageTitle } from '../../hooks/usePageTitle'
import { useAsyncData } from '../../hooks/useAsyncData'
import { useToast } from '../../hooks/useToast'
import { ErroApi } from '../../services/apiClient'
import {
  listarCursos,
  criarCurso,
  atualizarCurso,
  excluirCurso,
} from '../../services/gerenciamentoAlunoService'
import './GerenciamentoCursos.css'

const FORM_INICIAL = {
  nome: '',
  codigo: '',
  carga_horaria_total: '3200',
  duracao: '8',
  tipo_formacao: 'Bacharelado',
  modalidade: 'Presencial',
  nivel_academico: 'Graduação',
  campus: 'Campus Universitário',
  ativo: true,
}

function GerenciamentoCursos({
  embedded = false,
  onDadosAlterados,
  abrirNovoSignal = 0,
}) {
  usePageTitle(embedded ? 'Painel da Coordenação' : 'Gerenciamento de Cursos')
  const { toast, showToast, clearToast } = useToast()

  const [filtroStatus, setFiltroStatus] = useState('todos')
  const [busca, setBusca] = useState('')
  const [modalAberto, setModalAberto] = useState(false)
  const [cursoEditando, setCursoEditando] = useState(null)
  const [form, setForm] = useState(FORM_INICIAL)
  const [erroModal, setErroModal] = useState('')
  const [salvando, setSalvando] = useState(false)

  const [cursoExcluindo, setCursoExcluindo] = useState(null)
  const [excluindo, setExcluindo] = useState(false)

  const carregar = useCallback(() => listarCursos(0, 100), [])
  const { data: cursosBase, loading, error, execute } = useAsyncData(carregar)

  const abrirModalNovo = useCallback(() => {
    setCursoEditando(null)
    setForm(FORM_INICIAL)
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

  const listaCursos = useMemo(
    () => (Array.isArray(cursosBase) ? cursosBase : []),
    [cursosBase]
  )

  const contadores = useMemo(
    () => ({
      todos: listaCursos.length,
      ativos: listaCursos.filter((c) => c.ativo !== false).length,
      inativos: listaCursos.filter((c) => c.ativo === false).length,
    }),
    [listaCursos]
  )

  const filtrados = useMemo(() => {
    let base = listaCursos
    if (filtroStatus === 'ativos') {
      base = base.filter((c) => c.ativo !== false)
    } else if (filtroStatus === 'inativos') {
      base = base.filter((c) => c.ativo === false)
    }
    const q = busca.trim().toLowerCase()
    if (!q) return base
    return base.filter(
      (c) =>
        String(c.nome || '').toLowerCase().includes(q) ||
        String(c.codigo || '').toLowerCase().includes(q)
    )
  }, [listaCursos, filtroStatus, busca])

  function abrirModalEditar(curso) {
    setCursoEditando(curso)
    setForm({
      nome: curso.nome || '',
      codigo: curso.codigo || '',
      carga_horaria_total: String(curso.carga_horaria_total ?? 3200),
      duracao: curso.duracao != null ? String(curso.duracao) : '',
      tipo_formacao: curso.tipo_formacao || 'Bacharelado',
      modalidade: curso.modalidade || 'Presencial',
      nivel_academico: curso.nivel_academico || 'Graduação',
      campus: curso.campus || 'Campus Universitário',
      ativo: curso.ativo !== false,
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
      setErroModal('Preencha o nome do curso.')
      return
    }
    const carga = parseInt(form.carga_horaria_total, 10)
    if (Number.isNaN(carga) || carga <= 0) {
      setErroModal('Informe uma carga horária válida em horas.')
      return
    }
    const duracaoNum = form.duracao.trim()
      ? parseInt(form.duracao, 10)
      : null

    const payload = {
      nome: form.nome.trim(),
      ...(cursoEditando && form.codigo.trim()
        ? { codigo: form.codigo.trim().toUpperCase() }
        : {}),
      carga_horaria_total: carga,
      duracao:
        duracaoNum !== null && !Number.isNaN(duracaoNum) ? duracaoNum : null,
      tipo_formacao: form.tipo_formacao.trim() || 'Bacharelado',
      modalidade: form.modalidade.trim() || 'Presencial',
      nivel_academico: form.nivel_academico.trim() || 'Graduação',
      campus: form.campus.trim() || 'Campus Universitário',
      documentacao: cursoEditando?.documentacao ?? null,
      ativo: Boolean(form.ativo),
    }

    setSalvando(true)
    setErroModal('')
    try {
      if (cursoEditando) {
        await atualizarCurso(cursoEditando.id, payload)
        showToast('Curso atualizado com sucesso.', 'success')
      } else {
        const criado = await criarCurso(payload)
        const codGerado = criado?.codigo
        showToast(
          codGerado
            ? `Curso cadastrado com sucesso! Código gerado: ${codGerado}.`
            : 'Curso cadastrado com sucesso.',
          'success'
        )
      }
      setModalAberto(false)
      await execute()
      onDadosAlterados?.()
    } catch (err) {
      setErroModal(
        err instanceof ErroApi
          ? err.message
          : 'Não foi possível salvar o curso.'
      )
    } finally {
      setSalvando(false)
    }
  }

  async function handleAlternarStatus(curso) {
    try {
      await atualizarCurso(curso.id, {
        nome: curso.nome,
        codigo: curso.codigo,
        carga_horaria_total: Number(curso.carga_horaria_total) || 3200,
        duracao: curso.duracao ?? null,
        tipo_formacao: curso.tipo_formacao || 'Bacharelado',
        modalidade: curso.modalidade || 'Presencial',
        nivel_academico: curso.nivel_academico || 'Graduação',
        campus: curso.campus || 'Campus Universitário',
        documentacao: curso.documentacao ?? null,
        ativo: curso.ativo === false,
      })
      showToast(
        curso.ativo === false
          ? 'Curso ativado com sucesso.'
          : 'Curso inativado com sucesso.',
        'success'
      )
      await execute()
      onDadosAlterados?.()
    } catch (err) {
      showToast(
        err instanceof ErroApi
          ? err.message
          : 'Não foi possível alterar o status do curso.',
        'error'
      )
    }
  }

  async function handleConfirmarExclusao() {
    if (!cursoExcluindo) return
    setExcluindo(true)
    try {
      await excluirCurso(cursoExcluindo.id)
      setCursoExcluindo(null)
      showToast('Curso excluído com sucesso.', 'success')
      await execute()
      onDadosAlterados?.()
    } catch (err) {
      showToast(
        err instanceof ErroApi
          ? err.message
          : 'Não foi possível excluir o curso.',
        'error'
      )
    } finally {
      setExcluindo(false)
    }
  }

  return (
    <div
      className={`cursos-page${embedded ? ' cursos-page--embedded' : ''}`}
    >
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={clearToast}
        />
      )}

      {!embedded && (
        <header className="cursos-page__header-card">
          <div>
            <Breadcrumb
              items={[
                { label: 'Portal Acadêmico', to: PATHS.inicio },
                { label: 'Painel da Coordenação', to: PATHS.inicio },
                { label: 'Cursos' },
              ]}
            />
            <h1 className="cursos-page__title">Cursos</h1>
            <p className="cursos-page__subtitle">
              Gerencie os cursos, siglas, cargas horárias e status da
              instituição.
            </p>
          </div>
          <Button variant="primary" size="md" onClick={abrirModalNovo}>
            + Novo curso
          </Button>
        </header>
      )}

      <div className="cursos-page__toolbar">
        <div
          className="cursos-page__pills"
          role="tablist"
          aria-label="Filtrar cursos por status"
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
              className={`cursos-page__pill ${
                filtroStatus === tab.id ? 'cursos-page__pill--active' : ''
              }`}
              onClick={() => setFiltroStatus(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="cursos-page__search">
          <span className="cursos-page__search-icon" aria-hidden="true">
            <SearchIcon size={16} />
          </span>
          <input
            type="search"
            className="cursos-page__search-input"
            placeholder="Buscar por nome ou código..."
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            aria-label="Buscar curso por nome ou código"
          />
        </div>
      </div>

      <section className="cursos-card">
        {loading ? (
          <p className="cursos-empty">Carregando cursos...</p>
        ) : error ? (
          <div className="cursos-state" role="alert">
            <p className="cursos-empty">
              Não foi possível carregar a lista de cursos.
            </p>
            <Button variant="primary" size="sm" onClick={execute}>
              Tentar novamente
            </Button>
          </div>
        ) : filtrados.length === 0 ? (
          <p className="cursos-empty">
            Nenhum curso encontrado para os critérios selecionados.
          </p>
        ) : (
          <div className="cursos-table-wrap">
            <table className="cursos-table">
              <thead>
                <tr>
                  <th>Curso</th>
                  <th>Carga horária</th>
                  <th>Status</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                {filtrados.map((curso) => (
                  <tr key={curso.id}>
                    <td>
                      <div className="cursos-title-cell">
                        <strong>{curso.nome}</strong>
                        {curso.codigo && (
                          <span className="cursos-code-badge">
                            {curso.codigo}
                          </span>
                        )}
                      </div>
                    </td>
                    <td>
                      {curso.carga_horaria_total
                        ? `${curso.carga_horaria_total}h`
                        : '—'}
                      {curso.duracao ? ` • ${curso.duracao} sem.` : ''}
                    </td>
                    <td>
                      <span
                        className={`cursos-status-badge ${
                          curso.ativo !== false
                            ? 'cursos-status-badge--ativo'
                            : 'cursos-status-badge--inativo'
                        }`}
                      >
                        {curso.ativo !== false ? 'Ativo' : 'Inativo'}
                      </span>
                    </td>
                    <td>
                      <div className="cursos-row-actions">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => abrirModalEditar(curso)}
                        >
                          <EditIcon size={13} />
                          Editar
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleAlternarStatus(curso)}
                        >
                          {curso.ativo !== false ? 'Inativar' : 'Ativar'}
                        </Button>
                        <button
                          type="button"
                          className="cursos-btn-danger-outline"
                          onClick={() => setCursoExcluindo(curso)}
                          aria-label={`Excluir curso ${curso.nome}`}
                          title="Excluir curso"
                        >
                          <TrashIcon size={14} />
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
        title={cursoEditando ? 'Editar curso' : 'Novo curso'}
      >
        <form className="cursos-form" onSubmit={handleSalvar}>
          {erroModal && (
            <p className="cursos-alert-error" role="alert">
              {erroModal}
            </p>
          )}

          <Input
            label="Nome do curso"
            value={form.nome}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, nome: e.target.value }))
            }
            placeholder="Ex.: Engenharia de Software"
            required
          />

          {cursoEditando ? (
            <Input
              label="Código / Sigla"
              value={form.codigo}
              disabled
            />
          ) : (
            <p className="cursos-form__hint">
              O código do curso será gerado automaticamente ao cadastrar.
            </p>
          )}

          <div className="cursos-form__grid-2">
            <Input
              label="Carga horária (h)"
              type="number"
              min="1"
              value={form.carga_horaria_total}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  carga_horaria_total: e.target.value,
                }))
              }
              placeholder="Ex.: 3200"
              required
            />
            <Input
              label="Duração (semestres)"
              type="number"
              min="1"
              value={form.duracao}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, duracao: e.target.value }))
              }
              placeholder="Ex.: 8"
            />
          </div>

          <div className="cursos-form__grid-2">
            <div className="cursos-form__field">
              <label htmlFor="curso-formacao" className="cursos-form__label">
                Formação *
              </label>
              <select
                id="curso-formacao"
                className="cursos-form__select"
                value={form.tipo_formacao}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    tipo_formacao: e.target.value,
                  }))
                }
              >
                <option value="Bacharelado">Bacharelado</option>
                <option value="Licenciatura">Licenciatura</option>
                <option value="Tecnólogo">Tecnólogo</option>
              </select>
            </div>

            <div className="cursos-form__field">
              <label htmlFor="curso-modalidade" className="cursos-form__label">
                Modalidade *
              </label>
              <select
                id="curso-modalidade"
                className="cursos-form__select"
                value={form.modalidade}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, modalidade: e.target.value }))
                }
              >
                <option value="Presencial">Presencial</option>
                <option value="Híbrido">Híbrido</option>
                <option value="EAD">EAD</option>
              </select>
            </div>
          </div>

          <div className="cursos-form__grid-2">
            <div className="cursos-form__field">
              <label htmlFor="curso-nivel" className="cursos-form__label">
                Nível acadêmico *
              </label>
              <select
                id="curso-nivel"
                className="cursos-form__select"
                value={form.nivel_academico}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    nivel_academico: e.target.value,
                  }))
                }
              >
                <option value="Graduação">Graduação</option>
                <option value="Pós-Graduação">Pós-Graduação</option>
                <option value="Mestrado">Mestrado</option>
              </select>
            </div>

            <Input
              label="Campus"
              value={form.campus}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, campus: e.target.value }))
              }
              placeholder="Ex.: Campus Universitário"
              required
            />
          </div>

          <label className="cursos-checkbox-row">
            <input
              type="checkbox"
              checked={form.ativo}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, ativo: e.target.checked }))
              }
            />
            <span>Curso ativo</span>
          </label>

          <div className="cursos-modal-actions">
            <Button
              type="button"
              variant="ghost"
              size="md"
              onClick={fecharModal}
              disabled={salvando}
            >
              Cancelar
            </Button>
            <Button type="submit" variant="primary" size="md" disabled={salvando}>
              {salvando
                ? 'Salvando...'
                : cursoEditando
                  ? 'Salvar alterações'
                  : 'Criar curso'}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(cursoExcluindo)}
        onClose={() => !excluindo && setCursoExcluindo(null)}
        title="Excluir curso?"
      >
        <div className="cursos-form">
          <p className="cursos-confirm-text">
            Tem certeza que deseja excluir o curso{' '}
            <strong>{cursoExcluindo?.nome}</strong>? Esta ação não pode ser
            desfeita.
          </p>
          <div className="cursos-modal-actions">
            <Button
              type="button"
              variant="ghost"
              size="md"
              onClick={() => setCursoExcluindo(null)}
              disabled={excluindo}
            >
              Cancelar
            </Button>
            <button
              type="button"
              className="cursos-btn-danger-solid"
              onClick={handleConfirmarExclusao}
              disabled={excluindo}
            >
              {excluindo ? 'Excluindo...' : 'Excluir'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  )
}

export default GerenciamentoCursos
