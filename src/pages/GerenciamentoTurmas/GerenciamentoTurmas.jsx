import { useState, useCallback, useMemo, useEffect, useRef } from 'react'
import Breadcrumb from '../../components/Breadcrumb/Breadcrumb'
import Badge from '../../components/Badge/Badge'
import Button from '../../components/Button/Button'
import Input from '../../components/Input/Input'
import Modal from '../../components/Modal/Modal'
import Toast from '../../components/Toast/Toast'
import {
  EditIcon,
  TrashIcon,
  LockIcon,
} from '../../components/icons'
import { PATHS } from '../../routes/paths'
import { useAuth } from '../../hooks/useAuth'
import { usePageTitle } from '../../hooks/usePageTitle'
import { useToast } from '../../hooks/useToast'
import { useAsyncData } from '../../hooks/useAsyncData'
import { ErroApi, obterToken } from '../../services/apiClient'
import { lerUsuarioId } from '../../services/authService'
import {
  listarTurmas,
  obterTurmaDetalhe,
  criarTurma,
  atualizarTurma,
  excluirTurma,
  enriquecerNomesProfessores,
  enviarDocumentoArquivoTurma,
} from '../../services/turmaService'
import {
  listarCursos,
  listarAlunos,
  enriquecerNomesAlunos,
} from '../../services/gerenciamentoAlunoService'
import { listarProfessoresAdmin } from '../../services/horarioService'
import './GerenciamentoTurmas.css'

const PADRAO_PERIODO = /^\d{4}\.[12]$/
const PADRAO_DATA = /^\d{4}-\d{2}-\d{2}$/

function hojeIso() {
  return new Date().toISOString().slice(0, 10)
}

function formatarDataBr(valor) {
  if (!valor) return ''
  const texto = String(valor).trim()
  const matchIso = /^(\d{4})-(\d{2})-(\d{2})/.exec(texto)
  if (matchIso) {
    return `${matchIso[3]}/${matchIso[2]}/${matchIso[1]}`
  }
  const d = new Date(texto)
  if (Number.isNaN(d.getTime())) return texto
  return d.toLocaleDateString('pt-BR')
}

function GerenciadorDocumentos({ turmaId, documentos, onChange }) {
  const [modo, setModo] = useState('arquivo')
  const [novoDoc, setNovoDoc] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [erroDoc, setErroDoc] = useState('')
  const fileInputRef = useRef(null)

  function handleAdicionarLink() {
    const texto = novoDoc.trim()
    if (!texto) {
      setErroDoc('Informe o título ou link do documento.')
      return
    }
    onChange([...documentos, texto])
    setNovoDoc('')
    setErroDoc('')
  }

  async function handleArquivoSelecionado(e) {
    const arquivo = e.target.files?.[0]
    if (!arquivo) return
    if (!turmaId) {
      onChange([...documentos, arquivo.name])
      e.target.value = ''
      return
    }
    setEnviando(true)
    setErroDoc('')
    try {
      const res = await enviarDocumentoArquivoTurma(turmaId, arquivo)
      if (Array.isArray(res?.documentos)) {
        onChange(res.documentos)
      } else {
        onChange([...documentos, res?.url || res?.nome || arquivo.name])
      }
    } catch (err) {
      setErroDoc(
        err instanceof ErroApi
          ? err.message
          : 'Não foi possível enviar o arquivo.'
      )
    } finally {
      setEnviando(false)
      e.target.value = ''
    }
  }

  function handleRemover(indice) {
    onChange(documentos.filter((_, idx) => idx !== indice))
  }

  return (
    <div className="gerenciamento-turmas__subblock">
      <div className="gerenciamento-turmas__subblock-head">
        <h3 className="gerenciamento-turmas__subblock-title">
          Documentos da turma ({documentos.length})
        </h3>
        <div
          className="gerenciamento-turmas__mode-pills"
          role="tablist"
          aria-label="Modo de anexo"
        >
          <button
            type="button"
            role="tab"
            aria-selected={modo === 'arquivo'}
            className={`gerenciamento-turmas__mode-pill ${
              modo === 'arquivo' ? 'gerenciamento-turmas__mode-pill--active' : ''
            }`}
            onClick={() => setModo('arquivo')}
          >
            Enviar arquivo
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={modo === 'link'}
            className={`gerenciamento-turmas__mode-pill ${
              modo === 'link' ? 'gerenciamento-turmas__mode-pill--active' : ''
            }`}
            onClick={() => setModo('link')}
          >
            Adicionar link
          </button>
        </div>
      </div>

      {modo === 'arquivo' ? (
        <div className="gerenciamento-turmas__file-upload">
          <input
            ref={fileInputRef}
            id="turma-doc-file"
            type="file"
            className="gerenciamento-turmas__file-input"
            onChange={handleArquivoSelecionado}
            disabled={enviando}
          />
          <label
            htmlFor="turma-doc-file"
            className="gerenciamento-turmas__file-picker"
          >
            <span>
              {enviando
                ? 'Enviando arquivo...'
                : 'Selecionar arquivo do computador'}
            </span>
            <span className="gerenciamento-turmas__file-hint">
              PDF, DOCX, slides ou ZIP (até 25 MB)
            </span>
          </label>
        </div>
      ) : (
        <div className="gerenciamento-turmas__inline-add">
          <Input
            value={novoDoc}
            onChange={(e) => {
              setNovoDoc(e.target.value)
              setErroDoc('')
            }}
            placeholder="Título ou URL do documento (ex.: https://...)"
            aria-label="Novo documento ou link"
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleAdicionarLink}
          >
            + Adicionar link
          </Button>
        </div>
      )}
      {erroDoc && (
        <span className="gerenciamento-turmas__field-error">{erroDoc}</span>
      )}

      {documentos.length === 0 ? (
        <p className="gerenciamento-turmas__empty-sub">
          Nenhum documento cadastrado nesta turma.
        </p>
      ) : (
        <ul className="gerenciamento-turmas__sublist">
          {documentos.map((doc, idx) => (
            <li key={`${doc}-${idx}`} className="gerenciamento-turmas__subitem">
              <span className="gerenciamento-turmas__subitem-text">{doc}</span>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="gerenciamento-turmas__btn-delete"
                onClick={() => handleRemover(idx)}
                aria-label={`Remover documento ${doc}`}
              >
                <TrashIcon size={14} />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function GerenciadorAvisos({ avisos, onChange }) {
  const [novoAviso, setNovoAviso] = useState({
    autor: '',
    data: hojeIso(),
    titulo: '',
    mensagem: '',
  })
  const [erroAviso, setErroAviso] = useState('')

  function handleAdicionar() {
    const autor = novoAviso.autor.trim()
    const titulo = novoAviso.titulo.trim()
    const mensagem = novoAviso.mensagem.trim()
    const data = novoAviso.data.trim()

    if (!autor || !titulo || !mensagem || !PADRAO_DATA.test(data)) {
      setErroAviso('Preencha título, autor, data e mensagem do aviso.')
      return
    }

    onChange([
      ...avisos,
      {
        autor,
        data,
        titulo,
        mensagem,
      },
    ])
    setNovoAviso({
      autor: '',
      data: hojeIso(),
      titulo: '',
      mensagem: '',
    })
    setErroAviso('')
  }

  function handleRemover(indice) {
    onChange(avisos.filter((_, idx) => idx !== indice))
  }

  return (
    <div className="gerenciamento-turmas__subblock">
      <h3 className="gerenciamento-turmas__subblock-title">
        Avisos da turma ({avisos.length})
      </h3>

      <div className="gerenciamento-turmas__aviso-form">
        <div className="gerenciamento-turmas__form-row">
          <Input
            id="aviso-titulo"
            label="Título do aviso"
            value={novoAviso.titulo}
            onChange={(e) => {
              setNovoAviso((p) => ({ ...p, titulo: e.target.value }))
              setErroAviso('')
            }}
            placeholder="Ex.: Material de apoio disponível"
            required
          />
          <Input
            id="aviso-autor"
            label="Autor"
            value={novoAviso.autor}
            onChange={(e) => {
              setNovoAviso((p) => ({ ...p, autor: e.target.value }))
              setErroAviso('')
            }}
            placeholder="Ex.: Prof. Rafael Oliveira"
            required
          />
          <Input
            id="aviso-data"
            label="Data"
            type="date"
            value={novoAviso.data}
            onChange={(e) => {
              setNovoAviso((p) => ({ ...p, data: e.target.value }))
              setErroAviso('')
            }}
            required
          />
        </div>
        <div className="gerenciamento-turmas__form-group">
          <label
            htmlFor="aviso-mensagem"
            className="gerenciamento-turmas__form-label"
          >
            Mensagem do aviso *
          </label>
          <textarea
            id="aviso-mensagem"
            className="gerenciamento-turmas__textarea"
            rows={2}
            value={novoAviso.mensagem}
            onChange={(e) => {
              setNovoAviso((p) => ({ ...p, mensagem: e.target.value }))
              setErroAviso('')
            }}
            placeholder="Escreva a orientação para os estudantes da turma..."
          />
        </div>
        {erroAviso && (
          <span className="gerenciamento-turmas__field-error">{erroAviso}</span>
        )}
        <div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleAdicionar}
          >
            + Novo aviso
          </Button>
        </div>
      </div>

      {avisos.length === 0 ? (
        <p className="gerenciamento-turmas__empty-sub">
          Nenhum aviso publicado nesta turma.
        </p>
      ) : (
        <ul className="gerenciamento-turmas__sublist">
          {avisos.map((aviso, idx) => (
            <li
              key={aviso.id || `${aviso.titulo}-${idx}`}
              className="gerenciamento-turmas__subitem"
            >
              <div className="gerenciamento-turmas__aviso-info">
                <strong>{aviso.titulo}</strong>
                <span className="gerenciamento-turmas__aviso-meta">
                  {aviso.autor} • {formatarDataBr(aviso.data)}
                </span>
                <p className="gerenciamento-turmas__aviso-msg">
                  {aviso.mensagem}
                </p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="gerenciamento-turmas__btn-delete"
                onClick={() => handleRemover(idx)}
                aria-label={`Remover aviso ${aviso.titulo}`}
              >
                <TrashIcon size={14} />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function GerenciamentoTurmas({
  embedded = false,
  onDadosAlterados,
  abrirNovoSignal = 0,
  cursosRefreshKey = 0,
}) {
  usePageTitle(embedded ? 'Painel da Coordenação' : 'Gerenciamento de Turmas')
  const { eAdmin, eProfessor } = useAuth()
  const { toast, showToast, clearToast } = useToast()

  const usuarioId = lerUsuarioId(obterToken())

  const [busca, setBusca] = useState('')
  const [modalAberto, setModalAberto] = useState(false)
  const [abaAtiva, setAbaAtiva] = useState('dados')
  const [turmaOriginal, setTurmaOriginal] = useState(null)
  const [alterarVinculos, setAlterarVinculos] = useState(false)
  const [form, setForm] = useState({
    nome: '',
    codigo: '',
    materia: '',
    curso_id: '',
    periodo_letivo: '2026.2',
    capacidade: 40,
    professor_id: '',
    aluno_ids: [],
    documentos: [],
    avisos: [],
  })
  const [alunosDetalhe, setAlunosDetalhe] = useState([])
  const [errosForm, setErrosForm] = useState({})
  const [erroModal, setErroModal] = useState('')
  const [salvando, setSalvando] = useState(false)
  const [carregandoDetalhe, setCarregandoDetalhe] = useState(false)

  const [turmaExcluindo, setTurmaExcluindo] = useState(null)
  const [excluindo, setExcluindo] = useState(false)

  const carregarDados = useCallback(async () => {
    const [turmas, cursos, professoresRaw, alunosRaw] = await Promise.all([
      listarTurmas(0, 100),
      listarCursos(0, 100).catch(() => []),
      eAdmin ? listarProfessoresAdmin().catch(() => []) : Promise.resolve([]),
      eAdmin ? listarAlunos(0, 100).catch(() => []) : Promise.resolve([]),
    ])
    const [professores, alunos] = await Promise.all([
      enriquecerNomesProfessores(professoresRaw),
      enriquecerNomesAlunos(alunosRaw),
    ])
    return { turmas, cursos, professores, alunos }
  }, [eAdmin])

  const { data, loading, error, execute } = useAsyncData(carregarDados, [
    carregarDados,
    cursosRefreshKey,
  ])

  const turmas = useMemo(
    () => (Array.isArray(data?.turmas) ? data.turmas : []),
    [data]
  )
  const cursos = useMemo(
    () => (Array.isArray(data?.cursos) ? data.cursos : []),
    [data]
  )
  const professores = useMemo(
    () => (Array.isArray(data?.professores) ? data.professores : []),
    [data]
  )
  const todosAlunos = useMemo(
    () => (Array.isArray(data?.alunos) ? data.alunos : []),
    [data]
  )

  const turmasPermitidas = useMemo(() => {
    if (eAdmin) return turmas
    return turmas.filter((t) => t.professor?.usuario_id === usuarioId)
  }, [turmas, eAdmin, usuarioId])

  const turmasFiltradas = useMemo(() => {
    const q = busca.trim().toLowerCase()
    if (!q) return turmasPermitidas
    return turmasPermitidas.filter(
      (t) =>
        (t.nome || '').toLowerCase().includes(q) ||
        (t.codigo || '').toLowerCase().includes(q) ||
        (t.materia || '').toLowerCase().includes(q)
    )
  }, [turmasPermitidas, busca])

  const mapaCursos = useMemo(() => {
    const mapa = {}
    for (const c of cursos) {
      mapa[c.id] = c
    }
    return mapa
  }, [cursos])

  const abrirModalNova = useCallback(() => {
    setTurmaOriginal(null)
    setAlterarVinculos(true)
    setAlunosDetalhe([])
    setAbaAtiva('dados')
    setForm({
      nome: '',
      codigo: '',
      materia: '',
      curso_id: cursos.find((c) => c.ativo !== false)?.id || '',
      periodo_letivo: '2026.2',
      capacidade: 40,
      professor_id: '',
      aluno_ids: [],
      documentos: [],
      avisos: [],
    })
    setErrosForm({})
    setErroModal('')
    setModalAberto(true)
  }, [cursos])

  const ultimoSignalRef = useRef(abrirNovoSignal)
  useEffect(() => {
    if (abrirNovoSignal > 0 && abrirNovoSignal !== ultimoSignalRef.current) {
      ultimoSignalRef.current = abrirNovoSignal
      Promise.resolve().then(() => abrirModalNova())
    }
  }, [abrirNovoSignal, abrirModalNova])

  async function abrirModalEditar(turma) {
    setAbaAtiva('dados')
    setAlterarVinculos(false)
    setErrosForm({})
    setErroModal('')
    setModalAberto(true)
    setCarregandoDetalhe(true)

    try {
      const detalhe = await obterTurmaDetalhe(turma.id)
      const alunosEnriquecidos = await enriquecerNomesAlunos(
        detalhe.alunos || []
      )
      setTurmaOriginal(detalhe)
      setAlunosDetalhe(alunosEnriquecidos)
      setForm({
        nome: detalhe.nome || '',
        codigo: detalhe.codigo || '',
        materia: detalhe.materia || '',
        curso_id: detalhe.curso_id || '',
        periodo_letivo: detalhe.periodo_letivo || '',
        capacidade: detalhe.capacidade ?? 40,
        professor_id: detalhe.professor?.id || '',
        aluno_ids: (detalhe.alunos || []).map((a) => a.id),
        documentos: Array.isArray(detalhe.documentos)
          ? [...detalhe.documentos]
          : [],
        avisos: Array.isArray(detalhe.avisos)
          ? detalhe.avisos.map((av) => ({
              ...(av.id ? { id: av.id } : {}),
              autor: av.autor || '',
              data: av.data || hojeIso(),
              titulo: av.titulo || '',
              mensagem: av.mensagem || '',
            }))
          : [],
      })
    } catch {
      setErroModal('Não foi possível carregar os detalhes da turma.')
    } finally {
      setCarregandoDetalhe(false)
    }
  }

  function fecharModal() {
    if (salvando) return
    setModalAberto(false)
  }

  function validarForm() {
    const novos = {}
    if (!form.nome.trim()) novos.nome = 'Nome da turma é obrigatório.'
    if (!form.materia.trim()) novos.materia = 'Matéria é obrigatória.'
    if (eAdmin) {
      if (turmaOriginal && !form.codigo.trim()) {
        novos.codigo = 'Código é obrigatório.'
      }
      if (!form.curso_id.trim()) novos.curso_id = 'Curso é obrigatório.'
      if (!PADRAO_PERIODO.test(form.periodo_letivo.trim())) {
        novos.periodo_letivo = 'Use o formato AAAA.1 ou AAAA.2.'
      }
      if (!Number(form.capacidade) || Number(form.capacidade) <= 0) {
        novos.capacidade = 'Capacidade deve ser maior que zero.'
      }
    }
    setErrosForm(novos)
    return Object.keys(novos).length === 0
  }

  async function handleSalvar(e) {
    e.preventDefault()
    if (!validarForm()) {
      setAbaAtiva('dados')
      return
    }
    setSalvando(true)
    setErroModal('')

    try {
      const avisosLimpos = (form.avisos || []).map((av) => ({
        ...(av.id ? { id: av.id } : {}),
        autor: av.autor.trim(),
        data: av.data.trim(),
        titulo: av.titulo.trim(),
        mensagem: av.mensagem.trim(),
      }))

      if (turmaOriginal) {
        const payload = eAdmin
          ? {
              nome: form.nome.trim(),
              codigo: form.codigo.trim(),
              materia: form.materia.trim(),
              curso_id: form.curso_id.trim(),
              periodo_letivo: form.periodo_letivo.trim(),
              capacidade: Number(form.capacidade),
              professor_id: form.professor_id.trim() || null,
              documentos: form.documentos,
              avisos: avisosLimpos,
              ...(alterarVinculos ? { aluno_ids: form.aluno_ids } : {}),
            }
          : {
              // Professor responsável: reenvia campos institucionais originais intactos e omite aluno_ids
              nome: form.nome.trim(),
              codigo: turmaOriginal.codigo,
              materia: form.materia.trim(),
              curso_id: turmaOriginal.curso_id,
              periodo_letivo: turmaOriginal.periodo_letivo,
              capacidade: turmaOriginal.capacidade,
              professor_id: turmaOriginal.professor?.id || null,
              documentos: form.documentos,
              avisos: avisosLimpos,
            }

        await atualizarTurma(turmaOriginal.id, payload)
        showToast('Turma atualizada com sucesso!', 'success')
      } else {
        const payload = {
          nome: form.nome.trim(),
          materia: form.materia.trim(),
          curso_id: form.curso_id.trim(),
          periodo_letivo: form.periodo_letivo.trim(),
          capacidade: Number(form.capacidade),
          professor_id: form.professor_id.trim() || null,
          aluno_ids: form.aluno_ids,
          documentos: form.documentos,
          avisos: avisosLimpos,
        }
        const criada = await criarTurma(payload)
        const codGerado = criada?.codigo
        showToast(
          codGerado
            ? `Turma criada com sucesso! Código gerado: ${codGerado}.`
            : 'Turma criada com sucesso!',
          'success'
        )
      }

      setModalAberto(false)
      await execute()
      onDadosAlterados?.()
    } catch (err) {
      if (err instanceof ErroApi) {
        setErroModal(err.message || 'Não foi possível salvar a turma.')
      } else {
        setErroModal('Não foi possível conectar ao servidor.')
      }
    } finally {
      setSalvando(false)
    }
  }

  async function handleConfirmarExclusao() {
    if (!turmaExcluindo) return
    setExcluindo(true)
    try {
      await excluirTurma(turmaExcluindo.id)
      setTurmaExcluindo(null)
      showToast('Turma excluída com sucesso.', 'success')
      await execute()
      onDadosAlterados?.()
    } catch (err) {
      showToast(
        err instanceof ErroApi
          ? err.message
          : 'Não foi possível excluir a turma.',
        'error'
      )
    } finally {
      setExcluindo(false)
    }
  }

  if (!loading && !error && !eAdmin && !eProfessor && turmasPermitidas.length === 0) {
    return (
      <div className="gerenciamento-turmas">
        <div
          className="gerenciamento-turmas__denied"
          role="alert"
          aria-live="assertive"
        >
          <LockIcon size={32} />
          <span className="gerenciamento-turmas__denied-badge">
            Erro 403 &bull; Proibido
          </span>
          <h1>Acesso Restrito</h1>
          <p>
            Apenas administradores ou professores responsáveis por turmas podem
            gerenciar turmas.
          </p>
          <Button variant="primary" size="md" to={PATHS.inicio}>
            Voltar para o Início
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div
      className={`gerenciamento-turmas${embedded ? ' gerenciamento-turmas--embedded' : ''}`}
    >
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={clearToast}
        />
      )}

      {!embedded && (
        <header className="gerenciamento-turmas__header">
          <Breadcrumb
            items={[
              { label: 'Portal Acadêmico', to: PATHS.inicio },
              { label: eAdmin ? 'Painel da Coordenação' : 'Minhas Turmas', to: PATHS.inicio },
              ...(eAdmin ? [{ label: 'Turmas' }] : []),
            ]}
          />
          <div className="gerenciamento-turmas__header-body">
            <div>
              <div className="gerenciamento-turmas__title-group">
                <h1 className="gerenciamento-turmas__title">
                  {eAdmin ? 'Turmas' : 'Minhas Turmas'}
                </h1>
                <Badge variant="soft" size="md">
                  {eAdmin ? 'Coordenação' : 'Docente'}
                </Badge>
              </div>
              <p className="gerenciamento-turmas__subtitle">
                {eAdmin
                  ? 'Crie, edite, vincule alunos e publique documentos e avisos nas turmas.'
                  : 'Atualize informações, documentos e avisos das turmas sob sua responsabilidade.'}
              </p>
            </div>

            {eAdmin && (
              <Button variant="primary" size="md" onClick={abrirModalNova}>
                + Nova turma
              </Button>
            )}
          </div>
        </header>
      )}

      <div className="gerenciamento-turmas__toolbar">
        <Input
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder="Buscar por nome, código ou matéria..."
          aria-label="Buscar turmas"
        />
      </div>

      {loading ? (
        <div className="gerenciamento-turmas__state">
          <p>Carregando turmas...</p>
        </div>
      ) : error ? (
        <div className="gerenciamento-turmas__state">
          <p>Não foi possível carregar as turmas.</p>
          <Button variant="outline" size="sm" onClick={() => execute()}>
            Tentar novamente
          </Button>
        </div>
      ) : turmasFiltradas.length === 0 ? (
        <div className="gerenciamento-turmas__empty">
          <h2>Nenhuma turma encontrada</h2>
          <p>Nenhuma turma corresponde aos critérios atuais.</p>
        </div>
      ) : (
        <div className="gerenciamento-turmas__grid">
          {turmasFiltradas.map((turma) => (
            <article key={turma.id} className="gerenciamento-turmas__card">
              <div className="gerenciamento-turmas__card-top">
                <span className="gerenciamento-turmas__codigo">
                  {turma.codigo}
                </span>
                <span className="gerenciamento-turmas__periodo">
                  {turma.periodo_letivo}
                </span>
              </div>

              <h2 className="gerenciamento-turmas__card-title">
                {turma.materia}
              </h2>
              <p className="gerenciamento-turmas__card-sub">
                {mapaCursos[turma.curso_id]?.nome ||
                  (turma.nome &&
                  !turma.nome.includes(turma.codigo || '')
                    ? turma.nome
                    : `Capacidade: ${turma.capacidade} vagas`)}
              </p>

              <div className="gerenciamento-turmas__card-meta">
                <span>Capacidade: {turma.capacidade} vagas</span>
                {turma.professor?.nome && (
                  <span>Prof. {turma.professor.nome}</span>
                )}
              </div>

              <div className="gerenciamento-turmas__card-actions">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => abrirModalEditar(turma)}
                >
                  <EditIcon size={13} />
                  Gerenciar
                </Button>
                {eAdmin && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="gerenciamento-turmas__btn-delete"
                    onClick={() => setTurmaExcluindo(turma)}
                    aria-label={`Excluir turma ${turma.codigo}`}
                  >
                    <TrashIcon size={14} />
                    Excluir
                  </Button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Modal Criar / Editar Turma */}
      <Modal
        isOpen={modalAberto}
        onClose={fecharModal}
        title={
          turmaOriginal
            ? `Gerenciar Turma • ${turmaOriginal.codigo}`
            : 'Nova Turma'
        }
        className="gerenciamento-turmas__modal"
      >
        {carregandoDetalhe ? (
          <p className="gerenciamento-turmas__loading-modal">
            Carregando detalhes da turma...
          </p>
        ) : (
          <form className="gerenciamento-turmas__form" onSubmit={handleSalvar}>
            {erroModal && (
              <p className="gerenciamento-turmas__alert-error" role="alert">
                {erroModal}
              </p>
            )}

            <div className="gerenciamento-turmas__tabs" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={abaAtiva === 'dados'}
                className={`gerenciamento-turmas__tab ${
                  abaAtiva === 'dados'
                    ? 'gerenciamento-turmas__tab--active'
                    : ''
                }`}
                onClick={() => setAbaAtiva('dados')}
              >
                Dados da Turma
              </button>
              {turmaOriginal && (
                <button
                  type="button"
                  role="tab"
                  aria-selected={abaAtiva === 'conteudo'}
                  className={`gerenciamento-turmas__tab ${
                    abaAtiva === 'conteudo'
                      ? 'gerenciamento-turmas__tab--active'
                      : ''
                  }`}
                  onClick={() => setAbaAtiva('conteudo')}
                >
                  Documentos & Avisos
                </button>
              )}
              {turmaOriginal && (
                <button
                  type="button"
                  role="tab"
                  aria-selected={abaAtiva === 'alunos'}
                  className={`gerenciamento-turmas__tab ${
                    abaAtiva === 'alunos'
                      ? 'gerenciamento-turmas__tab--active'
                      : ''
                  }`}
                  onClick={() => setAbaAtiva('alunos')}
                >
                  Alunos Matriculados ({alunosDetalhe.length})
                </button>
              )}
            </div>

            {abaAtiva === 'dados' && (
              <div className="gerenciamento-turmas__tab-panel">
                <div className="gerenciamento-turmas__form-row">
                  <div className="gerenciamento-turmas__form-group">
                    <label
                      htmlFor="turma-nome"
                      className="gerenciamento-turmas__form-label"
                    >
                      Nome da turma *
                    </label>
                    <Input
                      id="turma-nome"
                      value={form.nome}
                      placeholder="Ex.: Banco de Dados II — Turma A"
                      onChange={(e) => {
                        setForm((p) => ({ ...p, nome: e.target.value }))
                        setErrosForm((p) => ({ ...p, nome: '' }))
                      }}
                      error={errosForm.nome}
                    />
                    {errosForm.nome && (
                      <span className="gerenciamento-turmas__field-error">
                        {errosForm.nome}
                      </span>
                    )}
                  </div>

                  <div className="gerenciamento-turmas__form-group">
                    <label
                      htmlFor="turma-materia"
                      className="gerenciamento-turmas__form-label"
                    >
                      Matéria / Disciplina *
                    </label>
                    <Input
                      id="turma-materia"
                      value={form.materia}
                      placeholder="Ex.: Banco de Dados II"
                      onChange={(e) => {
                        setForm((p) => ({ ...p, materia: e.target.value }))
                        setErrosForm((p) => ({ ...p, materia: '' }))
                      }}
                      error={errosForm.materia}
                    />
                    {errosForm.materia && (
                      <span className="gerenciamento-turmas__field-error">
                        {errosForm.materia}
                      </span>
                    )}
                  </div>
                </div>

                <div className="gerenciamento-turmas__locked-box">
                  {!eAdmin && (
                    <span className="gerenciamento-turmas__locked-badge">
                      <LockIcon size={13} aria-hidden="true" />
                      Somente Coordenação
                    </span>
                  )}

                  <div className="gerenciamento-turmas__form-row">
                    {turmaOriginal && (
                      <div className="gerenciamento-turmas__form-group">
                        <label
                          htmlFor="turma-codigo"
                          className="gerenciamento-turmas__form-label"
                        >
                          Código
                        </label>
                        <Input
                          id="turma-codigo"
                          value={form.codigo}
                          disabled
                        />
                      </div>
                    )}

                    <div className="gerenciamento-turmas__form-group">
                      <label
                        htmlFor="turma-periodo"
                        className="gerenciamento-turmas__form-label"
                      >
                        Período letivo *
                      </label>
                      <Input
                        id="turma-periodo"
                        value={form.periodo_letivo}
                        disabled={!eAdmin}
                        placeholder="Ex.: 2026.2"
                        onChange={(e) => {
                          setForm((p) => ({
                            ...p,
                            periodo_letivo: e.target.value,
                          }))
                          setErrosForm((p) => ({ ...p, periodo_letivo: '' }))
                        }}
                        error={errosForm.periodo_letivo}
                      />
                      {errosForm.periodo_letivo && (
                        <span className="gerenciamento-turmas__field-error">
                          {errosForm.periodo_letivo}
                        </span>
                      )}
                    </div>

                    <div className="gerenciamento-turmas__form-group">
                      <label
                        htmlFor="turma-capacidade"
                        className="gerenciamento-turmas__form-label"
                      >
                        Capacidade *
                      </label>
                      <Input
                        id="turma-capacidade"
                        type="number"
                        min={1}
                        value={form.capacidade}
                        disabled={!eAdmin}
                        placeholder="Ex.: 40"
                        onChange={(e) => {
                          setForm((p) => ({
                            ...p,
                            capacidade: e.target.value,
                          }))
                          setErrosForm((p) => ({ ...p, capacidade: '' }))
                        }}
                        error={errosForm.capacidade}
                      />
                      {errosForm.capacidade && (
                        <span className="gerenciamento-turmas__field-error">
                          {errosForm.capacidade}
                        </span>
                      )}
                    </div>
                  </div>

                  {!turmaOriginal && (
                    <p className="gerenciamento-turmas__enroll-hint">
                      O código da turma será gerado automaticamente ao cadastrar.
                    </p>
                  )}

                  <div className="gerenciamento-turmas__form-row">
                    <div className="gerenciamento-turmas__form-group">
                      <label
                        htmlFor="turma-curso"
                        className="gerenciamento-turmas__form-label"
                      >
                        Curso *
                      </label>
                      {cursos.length > 0 ? (
                        <select
                          id="turma-curso"
                          className="gerenciamento-turmas__select"
                          value={form.curso_id}
                          disabled={!eAdmin}
                          onChange={(e) => {
                            setForm((p) => ({
                              ...p,
                              curso_id: e.target.value,
                            }))
                            setErrosForm((p) => ({ ...p, curso_id: '' }))
                          }}
                        >
                          <option value="">Selecione um curso...</option>
                          {cursos.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.nome}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <Input
                          id="turma-curso"
                          value={form.curso_id}
                          disabled={!eAdmin}
                          onChange={(e) => {
                            setForm((p) => ({
                              ...p,
                              curso_id: e.target.value,
                            }))
                            setErrosForm((p) => ({ ...p, curso_id: '' }))
                          }}
                        />
                      )}
                      {errosForm.curso_id && (
                        <span className="gerenciamento-turmas__field-error">
                          {errosForm.curso_id}
                        </span>
                      )}
                    </div>

                    <div className="gerenciamento-turmas__form-group">
                      <label
                        htmlFor="turma-professor"
                        className="gerenciamento-turmas__form-label"
                      >
                        Professor responsável
                      </label>
                      {eAdmin && professores.length > 0 ? (
                        <select
                          id="turma-professor"
                          className="gerenciamento-turmas__select"
                          value={form.professor_id}
                          onChange={(e) =>
                            setForm((p) => ({
                              ...p,
                              professor_id: e.target.value,
                            }))
                          }
                        >
                          <option value="">Sem professor vinculado</option>
                          {professores.map((prof) => (
                            <option key={prof.id} value={prof.id}>
                              {prof.nome
                                ? `${prof.nome} (${prof.matricula_id})`
                                : prof.matricula_id}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <Input
                          id="turma-professor"
                          value={
                            turmaOriginal?.professor?.nome ||
                            form.professor_id ||
                            '—'
                          }
                          disabled
                        />
                      )}
                    </div>
                  </div>
                </div>

                {eAdmin && (
                  <div className="gerenciamento-turmas__enroll-guard">
                    {turmaOriginal ? (
                      <label className="gerenciamento-turmas__checkbox-row">
                        <input
                          type="checkbox"
                          checked={alterarVinculos}
                          onChange={(e) => setAlterarVinculos(e.target.checked)}
                        />
                        <span>Alterar vínculos de alunos matriculados</span>
                      </label>
                    ) : (
                      <span className="gerenciamento-turmas__form-label">
                        Matrículas iniciais da turma
                      </span>
                    )}

                    {turmaOriginal && !alterarVinculos ? (
                      <p className="gerenciamento-turmas__enroll-hint">
                        Vínculos atuais preservados ({alunosDetalhe.length}{' '}
                        {alunosDetalhe.length === 1 ? 'aluno' : 'alunos'}).
                      </p>
                    ) : (
                      <>
                        {turmaOriginal && (
                          <p className="gerenciamento-turmas__enroll-warn">
                            Atenção: salvar enviará a lista abaixo como o
                            conjunto completo de alunos da turma.
                          </p>
                        )}
                        <div className="gerenciamento-turmas__alunos-picker">
                          {todosAlunos.length === 0 ? (
                            <p className="gerenciamento-turmas__enroll-hint">
                              Nenhum aluno disponível para seleção.
                            </p>
                          ) : (
                            todosAlunos.map((al) => {
                              const marcado = form.aluno_ids.includes(al.id)
                              return (
                                <label
                                  key={al.id}
                                  className="gerenciamento-turmas__aluno-check"
                                >
                                  <input
                                    type="checkbox"
                                    checked={marcado}
                                    onChange={(e) => {
                                      const checked = e.target.checked
                                      setForm((p) => ({
                                        ...p,
                                        aluno_ids: checked
                                          ? [...p.aluno_ids, al.id]
                                          : p.aluno_ids.filter(
                                              (id) => id !== al.id
                                            ),
                                      }))
                                    }}
                                  />
                                  <span>
                                    {al.nome
                                      ? `${al.nome} — ${al.matricula_id}`
                                      : `Estudante — ${al.matricula_id}`}
                                  </span>
                                </label>
                              )
                            })
                          )}
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>
            )}

            {abaAtiva === 'conteudo' && turmaOriginal && (
              <div className="gerenciamento-turmas__tab-panel">
                <GerenciadorDocumentos
                  turmaId={turmaOriginal.id}
                  documentos={form.documentos}
                  onChange={(docs) =>
                    setForm((p) => ({ ...p, documentos: docs }))
                  }
                />
                <GerenciadorAvisos
                  avisos={form.avisos}
                  onChange={(avisos) => setForm((p) => ({ ...p, avisos }))}
                />
              </div>
            )}

            {abaAtiva === 'alunos' && turmaOriginal && (
              <div className="gerenciamento-turmas__tab-panel">
                {alunosDetalhe.length === 0 ? (
                  <p className="gerenciamento-turmas__empty-sub">
                    Nenhum aluno matriculado nesta turma.
                  </p>
                ) : (
                  <ul className="gerenciamento-turmas__sublist">
                    {alunosDetalhe.map((al) => (
                      <li key={al.id} className="gerenciamento-turmas__subitem">
                        <div>
                          <strong>{al.nome || 'Estudante sem nome'}</strong>
                          <span className="gerenciamento-turmas__aviso-meta">
                            Matrícula {al.matricula_id}
                          </span>
                        </div>
                        <span
                          className={`gerenciamento-turmas__status-badge ${
                            al.ativo !== false
                              ? 'gerenciamento-turmas__status-badge--ativo'
                              : 'gerenciamento-turmas__status-badge--inativo'
                          }`}
                        >
                          {al.ativo !== false ? 'Ativo' : 'Inativo'}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            <div className="gerenciamento-turmas__modal-actions">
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
                  : turmaOriginal
                    ? 'Salvar alterações'
                    : 'Criar turma'}
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Modal Confirmação Exclusão */}
      <Modal
        isOpen={Boolean(turmaExcluindo)}
        onClose={() => !excluindo && setTurmaExcluindo(null)}
        title="Excluir turma?"
      >
        <div className="gerenciamento-turmas__form">
          <p className="gerenciamento-turmas__confirm-text">
            Tem certeza que deseja excluir a turma{' '}
            <strong>
              {turmaExcluindo?.codigo} — {turmaExcluindo?.materia}
            </strong>
            ? Esta ação não pode ser desfeita.
          </p>
          <div className="gerenciamento-turmas__modal-actions">
            <Button
              type="button"
              variant="ghost"
              size="md"
              onClick={() => setTurmaExcluindo(null)}
              disabled={excluindo}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              size="md"
              className="gerenciamento-turmas__btn-danger"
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

export default GerenciamentoTurmas
