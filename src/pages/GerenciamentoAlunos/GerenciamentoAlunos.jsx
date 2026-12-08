import { useState, useCallback, useMemo, useEffect, useRef } from 'react'
import Breadcrumb from '../../components/Breadcrumb/Breadcrumb'
import Badge from '../../components/Badge/Badge'
import Button from '../../components/Button/Button'
import Input from '../../components/Input/Input'
import Modal from '../../components/Modal/Modal'
import Toast from '../../components/Toast/Toast'
import { EditIcon, SearchIcon, TrashIcon } from '../../components/icons'
import { PATHS } from '../../routes/paths'
import { usePageTitle } from '../../hooks/usePageTitle'
import { useToast } from '../../hooks/useToast'
import { useAsyncData } from '../../hooks/useAsyncData'
import { ErroApi } from '../../services/apiClient'
import {
  listarAlunos,
  enriquecerNomesAlunos,
  criarAluno,
  atualizarAluno,
  excluirAluno,
  listarCursos,
} from '../../services/gerenciamentoAlunoService'
import './GerenciamentoAlunos.css'

function iniciais(nome, matricula) {
  const base = String(nome || matricula || 'A').trim()
  const partes = base.split(/\s+/)
  if (partes.length >= 2) {
    return `${partes[0][0]}${partes[partes.length - 1][0]}`.toUpperCase()
  }
  return base.slice(0, 2).toUpperCase()
}

function traduzirErroAluno(err, fallback) {
  if (!(err instanceof ErroApi)) {
    return 'Não foi possível conectar ao servidor.'
  }
  if (err.status === 503) {
    return 'Serviço acadêmico indisponível no momento para validar o curso. Tente novamente em instantes.'
  }
  if (err.status === 409) {
    return err.message || 'Este usuário já possui um cadastro de aluno.'
  }
  if (err.status === 403) {
    return err.message || 'Você não tem permissão para realizar esta ação.'
  }
  if (err.status === 404) {
    return err.message || 'Registro não encontrado.'
  }
  if (err.status === 422) {
    return (
      err.message ||
      'Dados inválidos. Verifique a matrícula informada e se o curso está ativo.'
    )
  }
  return err.message || fallback
}

function GerenciamentoAlunos({
  embedded = false,
  onDadosAlterados,
  abrirNovoSignal = 0,
  cursosRefreshKey = 0,
}) {
  usePageTitle(embedded ? 'Painel da Coordenação' : 'Gerenciamento de Alunos')
  const { toast, showToast, clearToast } = useToast()

  const [filtroStatus, setFiltroStatus] = useState('todos')
  const [termoBusca, setTermoBusca] = useState('')
  const [aviso503, setAviso503] = useState(false)

  // Modal de cadastro/edição
  const [modalAberto, setModalAberto] = useState(false)
  const [alunoEditando, setAlunoEditando] = useState(null)
  const [form, setForm] = useState({
    matricula_id: '',
    nome: '',
    curso_id: '',
    ativo: true,
  })
  const [errosForm, setErrosForm] = useState({})
  const [erroModal, setErroModal] = useState('')
  const [salvando, setSalvando] = useState(false)

  // Modal de exclusão
  const [alunoExcluindo, setAlunoExcluindo] = useState(null)
  const [excluindo, setExcluindo] = useState(false)

  const carregarDados = useCallback(async () => {
    setAviso503(false)
    const [alunosRaw, cursosRes] = await Promise.all([
      listarAlunos(0, 100),
      listarCursos(0, 100).catch((err) => {
        if (err instanceof ErroApi && err.status === 503) {
          setAviso503(true)
        }
        return []
      }),
    ])
    const alunos = await enriquecerNomesAlunos(alunosRaw)
    return { alunos, cursos: cursosRes }
  }, [])

  const { data, loading, error, execute } = useAsyncData(carregarDados, [
    carregarDados,
    cursosRefreshKey,
  ])

  const alunosBase = useMemo(
    () => (Array.isArray(data?.alunos) ? data.alunos : []),
    [data]
  )
  const cursos = useMemo(
    () => (Array.isArray(data?.cursos) ? data.cursos : []),
    [data]
  )

  const mapaCursos = useMemo(() => {
    const mapa = {}
    for (const c of cursos) {
      mapa[c.id] = c
    }
    return mapa
  }, [cursos])

  const abrirModalNovo = useCallback(() => {
    setAlunoEditando(null)
    setForm({
      matricula_id: '',
      nome: '',
      curso_id: cursos.find((c) => c.ativo !== false)?.id || '',
      ativo: true,
    })
    setErrosForm({})
    setErroModal('')
    setModalAberto(true)
  }, [cursos])

  const ultimoSignalRef = useRef(abrirNovoSignal)
  useEffect(() => {
    if (abrirNovoSignal > 0 && abrirNovoSignal !== ultimoSignalRef.current) {
      ultimoSignalRef.current = abrirNovoSignal
      Promise.resolve().then(() => abrirModalNovo())
    }
  }, [abrirNovoSignal, abrirModalNovo])

  const filtradosBusca = useMemo(() => {
    const q = termoBusca.trim().toLowerCase()
    if (!q) return alunosBase
    return alunosBase.filter((a) => {
      const cursoNome = mapaCursos[a.curso_id]?.nome || ''
      return (
        String(a.nome || '').toLowerCase().includes(q) ||
        String(a.matricula_id || '').toLowerCase().includes(q) ||
        String(cursoNome).toLowerCase().includes(q)
      )
    })
  }, [alunosBase, termoBusca, mapaCursos])

  const listaExibida = useMemo(() => {
    if (filtroStatus === 'ativos') return filtradosBusca.filter((a) => a.ativo)
    if (filtroStatus === 'inativos')
      return filtradosBusca.filter((a) => !a.ativo)
    return filtradosBusca
  }, [filtradosBusca, filtroStatus])

  const contadores = useMemo(
    () => ({
      todos: filtradosBusca.length,
      ativos: filtradosBusca.filter((a) => a.ativo).length,
      inativos: filtradosBusca.filter((a) => !a.ativo).length,
    }),
    [filtradosBusca]
  )

  function abrirModalEditar(aluno) {
    setAlunoEditando(aluno)
    setForm({
      matricula_id: aluno.matricula_id || '',
      nome: aluno.nome || '',
      curso_id: aluno.curso_id || '',
      ativo: Boolean(aluno.ativo),
    })
    setErrosForm({})
    setErroModal('')
    setModalAberto(true)
  }

  function fecharModal() {
    if (salvando) return
    setModalAberto(false)
  }

  function validarForm() {
    const novos = {}
    if (!form.curso_id.trim()) {
      novos.curso_id = 'Selecione o curso do aluno.'
    }
    setErrosForm(novos)
    return Object.keys(novos).length === 0
  }

  async function handleSalvar(e) {
    e.preventDefault()
    if (!validarForm()) return
    setSalvando(true)
    setErroModal('')

    try {
      if (alunoEditando) {
        await atualizarAluno(alunoEditando.id, {
          matricula_id: alunoEditando.matricula_id,
          curso_id: form.curso_id,
          ativo: form.ativo,
        })
        showToast('Cadastro de aluno atualizado com sucesso!', 'success')
      } else {
        const criado = await criarAluno({
          nome: form.nome,
          curso_id: form.curso_id,
          ativo: form.ativo,
        })
        const matGerada = criado?.matricula_id
        showToast(
          matGerada
            ? `Aluno cadastrado com sucesso! Matrícula gerada: ${matGerada}.`
            : 'Aluno cadastrado com sucesso!',
          'success'
        )
      }
      setModalAberto(false)
      await execute()
      onDadosAlterados?.()
    } catch (err) {
      if (err instanceof ErroApi && err.status === 503) {
        setAviso503(true)
      }
      setErroModal(
        traduzirErroAluno(err, 'Não foi possível salvar o cadastro do aluno.')
      )
    } finally {
      setSalvando(false)
    }
  }

  async function handleAlternarStatus(aluno) {
    try {
      await atualizarAluno(aluno.id, {
        matricula_id: aluno.matricula_id,
        curso_id: aluno.curso_id,
        ativo: !aluno.ativo,
      })
      showToast(
        aluno.ativo
          ? 'Aluno inativado com sucesso.'
          : 'Aluno ativado com sucesso.',
        'success'
      )
      await execute()
      onDadosAlterados?.()
    } catch (err) {
      if (err instanceof ErroApi && err.status === 503) {
        setAviso503(true)
      }
      showToast(
        traduzirErroAluno(err, 'Não foi possível alterar o status do aluno.'),
        'error'
      )
    }
  }

  async function handleConfirmarExclusao() {
    if (!alunoExcluindo) return
    setExcluindo(true)
    try {
      await excluirAluno(alunoExcluindo.id)
      setAlunoExcluindo(null)
      showToast('Cadastro de aluno excluído com sucesso.', 'success')
      await execute()
      onDadosAlterados?.()
    } catch (err) {
      showToast(
        traduzirErroAluno(err, 'Não foi possível excluir o aluno.'),
        'error'
      )
    } finally {
      setExcluindo(false)
    }
  }

  return (
    <div
      className={`gerenciamento-alunos${embedded ? ' gerenciamento-alunos--embedded' : ''}`}
    >
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={clearToast}
        />
      )}

      {!embedded && (
        <header className="gerenciamento-alunos__header">
          <Breadcrumb
            items={[
              { label: 'Portal Acadêmico', to: PATHS.inicio },
              { label: 'Painel da Coordenação', to: PATHS.inicio },
              { label: 'Alunos' },
            ]}
          />
          <div className="gerenciamento-alunos__header-body">
            <div>
              <div className="gerenciamento-alunos__title-group">
                <h1 className="gerenciamento-alunos__title">Alunos</h1>
                <Badge variant="soft" size="md">
                  Coordenação
                </Badge>
              </div>
              <p className="gerenciamento-alunos__subtitle">
                Cadastre, consulte, ative ou inative vínculos de alunos e cursos.
              </p>
            </div>

            <Button variant="primary" size="md" onClick={abrirModalNovo}>
              + Novo aluno
            </Button>
          </div>
        </header>
      )}

      {aviso503 && (
        <div
          className="gerenciamento-alunos__banner-503"
          role="status"
          aria-live="polite"
        >
          <span>
            Serviço acadêmico temporariamente indisponível. Algumas informações
            de curso ou matrícula podem não carregar.
          </span>
          <Button variant="outline" size="sm" onClick={() => execute()}>
            Tentar novamente
          </Button>
        </div>
      )}

      <div className="gerenciamento-alunos__toolbar">
        <div
          className="gerenciamento-alunos__pills"
          role="tablist"
          aria-label="Filtrar por status"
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
              className={`gerenciamento-alunos__pill ${
                filtroStatus === tab.id
                  ? 'gerenciamento-alunos__pill--active'
                  : ''
              }`}
              onClick={() => setFiltroStatus(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="gerenciamento-alunos__search-box">
          <span
            className="gerenciamento-alunos__search-icon"
            aria-hidden="true"
          >
            <SearchIcon size={16} />
          </span>
          <input
            type="search"
            className="gerenciamento-alunos__search-field"
            value={termoBusca}
            onChange={(e) => setTermoBusca(e.target.value)}
            placeholder="Buscar por nome, matrícula ou curso..."
            aria-label="Buscar aluno por nome, matrícula ou curso"
          />
        </div>
      </div>

      {loading ? (
        <div className="gerenciamento-alunos__state">
          <p>Carregando alunos...</p>
        </div>
      ) : error ? (
        <div className="gerenciamento-alunos__state">
          <p>{traduzirErroAluno(error, 'Erro ao listar alunos.')}</p>
          <Button variant="outline" size="sm" onClick={() => execute()}>
            Tentar novamente
          </Button>
        </div>
      ) : listaExibida.length === 0 ? (
        <div className="gerenciamento-alunos__empty">
          <h2>Nenhum aluno encontrado</h2>
          <p>
            Cadastre um novo aluno ou ajuste os filtros e critérios de busca.
          </p>
        </div>
      ) : (
        <div className="gerenciamento-alunos__table-wrap">
          <table className="gerenciamento-alunos__table">
            <thead>
              <tr>
                <th>Aluno</th>
                <th>Matrícula</th>
                <th>Curso</th>
                <th>Status</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {listaExibida.map((aluno) => {
                const cursoObj = mapaCursos[aluno.curso_id]
                const cursoNome = cursoObj ? cursoObj.nome : 'Curso não informado'
                const nomeExibicao = aluno.nome || 'Estudante sem nome'
                return (
                  <tr key={aluno.id}>
                    <td data-label="Aluno">
                      <div className="gerenciamento-alunos__user">
                        <span
                          className="gerenciamento-alunos__avatar"
                          aria-hidden="true"
                        >
                          {iniciais(aluno.nome, aluno.matricula_id)}
                        </span>
                        <strong>{nomeExibicao}</strong>
                      </div>
                    </td>
                    <td data-label="Matrícula">{aluno.matricula_id || '—'}</td>
                    <td data-label="Curso">{cursoNome}</td>
                    <td data-label="Status">
                      <span
                        className={`gerenciamento-alunos__status-badge ${
                          aluno.ativo
                            ? 'gerenciamento-alunos__status-badge--ativo'
                            : 'gerenciamento-alunos__status-badge--inativo'
                        }`}
                      >
                        {aluno.ativo ? 'Ativo' : 'Inativo'}
                      </span>
                    </td>
                    <td data-label="Ações">
                      <div className="gerenciamento-alunos__row-actions">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => abrirModalEditar(aluno)}
                        >
                          <EditIcon size={13} />
                          Editar
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleAlternarStatus(aluno)}
                        >
                          {aluno.ativo ? 'Inativar' : 'Ativar'}
                        </Button>
                        <button
                          type="button"
                          className="gerenciamento-alunos__btn-delete"
                          onClick={() => setAlunoExcluindo(aluno)}
                          aria-label={`Excluir aluno ${aluno.nome || aluno.matricula_id}`}
                          title="Excluir aluno"
                        >
                          <TrashIcon size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal Cadastro / Edição */}
      <Modal
        isOpen={modalAberto}
        onClose={fecharModal}
        title={alunoEditando ? 'Editar aluno' : 'Novo aluno'}
      >
        <form className="gerenciamento-alunos__form" onSubmit={handleSalvar}>
          {erroModal && (
            <p className="gerenciamento-alunos__alert-error" role="alert">
              {erroModal}
            </p>
          )}

          {alunoEditando ? (
            <div className="gerenciamento-alunos__form-group">
              <label
                htmlFor="aluno-matricula"
                className="gerenciamento-alunos__form-label"
              >
                Matrícula
              </label>
              <Input
                id="aluno-matricula"
                value={form.matricula_id}
                disabled
              />
              <span className="gerenciamento-alunos__field-hint">
                A matrícula não pode ser alterada após o vínculo inicial.
              </span>
            </div>
          ) : (
            <>
              <div className="gerenciamento-alunos__form-group">
                <label
                  htmlFor="aluno-nome"
                  className="gerenciamento-alunos__form-label"
                >
                  Nome completo
                </label>
                <Input
                  id="aluno-nome"
                  value={form.nome}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, nome: e.target.value }))
                  }
                  placeholder="Ex.: Ana Paula Souza"
                />
              </div>
              <p className="gerenciamento-alunos__field-hint">
                A matrícula será gerada automaticamente ao cadastrar.
              </p>
            </>
          )}

          <div className="gerenciamento-alunos__form-group">
            <label
              htmlFor="aluno-curso"
              className="gerenciamento-alunos__form-label"
            >
              Curso *
            </label>
            <select
              id="aluno-curso"
              className="gerenciamento-alunos__select"
              value={form.curso_id}
              onChange={(e) => {
                setForm((prev) => ({ ...prev, curso_id: e.target.value }))
                setErrosForm((prev) => ({ ...prev, curso_id: '' }))
              }}
            >
              <option value="">
                {cursos.length > 0
                  ? 'Selecione um curso...'
                  : 'Nenhum curso disponível'}
              </option>
              {cursos.map((curso) => (
                <option key={curso.id} value={curso.id}>
                  {curso.nome}
                  {curso.ativo === false ? ' (Inativo)' : ''}
                </option>
              ))}
            </select>
            {errosForm.curso_id && (
              <span className="gerenciamento-alunos__field-error">
                {errosForm.curso_id}
              </span>
            )}
          </div>

          <label className="gerenciamento-alunos__checkbox-row">
            <input
              type="checkbox"
              checked={form.ativo}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, ativo: e.target.checked }))
              }
            />
            <span>Cadastro ativo</span>
          </label>

          <div className="gerenciamento-alunos__modal-actions">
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
              {salvando ? 'Salvando...' : 'Salvar'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal Confirmação de Exclusão */}
      <Modal
        isOpen={Boolean(alunoExcluindo)}
        onClose={() => !excluindo && setAlunoExcluindo(null)}
        title="Excluir cadastro de aluno?"
      >
        <div className="gerenciamento-alunos__form">
          <p className="gerenciamento-alunos__confirm-text">
            Tem certeza que deseja excluir o cadastro de{' '}
            <strong>
              {alunoExcluindo?.nome
                ? `${alunoExcluindo.nome} (${alunoExcluindo.matricula_id})`
                : `matrícula ${alunoExcluindo?.matricula_id}`}
            </strong>
            ? Esta ação não pode ser desfeita.
          </p>
          <div className="gerenciamento-alunos__modal-actions">
            <Button
              type="button"
              variant="ghost"
              size="md"
              onClick={() => setAlunoExcluindo(null)}
              disabled={excluindo}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              size="md"
              className="gerenciamento-alunos__btn-danger"
              onClick={handleConfirmarExclusao}
              disabled={excluindo}
            >
              {excluindo ? 'Excluindo...' : 'Excluir'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}

export default GerenciamentoAlunos
