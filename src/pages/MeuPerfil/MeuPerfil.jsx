import { useState, useCallback, useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import Button from '../../components/Button/Button'
import Input from '../../components/Input/Input'
import Modal from '../../components/Modal/Modal'
import Toast from '../../components/Toast/Toast'
import {
  UserIcon,
  CameraIcon,
  EditIcon,
  ArrowRightIcon,
  ChevronRightSmallIcon,
} from '../../components/icons'
import { PATHS } from '../../routes/paths'
import { useAuth } from '../../hooks/useAuth'
import { usePageTitle } from '../../hooks/usePageTitle'
import { useToast } from '../../hooks/useToast'
import { useAsyncData } from '../../hooks/useAsyncData'
import { ErroApi, obterToken } from '../../services/apiClient'
import {
  obterUsuarioAtual,
  atualizarUsuario,
  obterDadosAluno,
  obterResumoAcademico,
  obterCurso,
  enviarFotoPerfil,
  obterFotoPerfilUrl,
  removerFotoPerfil,
} from '../../services/usuarioService'
import {
  listarDisciplinas,
  obterMapaCargaHorariaPorTurma,
} from '../../services/disciplinaService'
import { lerUsuarioId } from '../../services/authService'
import {
  mascaraCpf,
  mascaraTelefone,
  normalizarTelefone,
  validarCpf,
  validarTelefone,
} from '../../utils/mascaras'
import './MeuPerfil.css'

const TIPOS_FOTO_PERMITIDOS = ['image/jpeg', 'image/png', 'image/webp']
const TAMANHO_MAX_FOTO_BYTES = 2 * 1024 * 1024

// ─── Helpers ────────────────────────────────────────────────────────────────

function formatarDataNascimento(valor) {
  if (!valor) return '—'
  try {
    const [ano, mes, dia] = valor.split('-')
    return `${dia}/${mes}/${ano}`
  } catch {
    return valor
  }
}

function formatarTelefoneExibicao(valor) {
  if (!valor) return '—'
  return mascaraTelefone(valor) || '—'
}

// ─── Carregamento de dados ──────────────────────────────────────────────────

async function carregarPerfil(eAdmin, eProfessor) {
  const usuarioId = lerUsuarioId(obterToken())

  if (eAdmin || eProfessor) {
    const usuario = await obterUsuarioAtual()
    return {
      usuario,
      aluno: null,
      resumo: null,
      curso: null,
      concluidas: [],
      emAndamento: [],
      cargaHorariaPorTurma: {},
    }
  }

  const [
    usuario,
    aluno,
    resumo,
    concluidas,
    emAndamento,
    cargaHorariaPorTurma,
  ] = await Promise.all([
    obterUsuarioAtual(),
    obterDadosAluno(usuarioId),
    obterResumoAcademico(),
    listarDisciplinas('concluida').catch(() => []),
    listarDisciplinas('em-andamento').catch(() => []),
    obterMapaCargaHorariaPorTurma().catch(() => ({})),
  ])

  let curso = null
  if (aluno?.curso_id) {
    curso = await obterCurso(aluno.curso_id)
  }

  return {
    usuario,
    aluno,
    resumo,
    curso,
    concluidas: Array.isArray(concluidas) ? concluidas : [],
    emAndamento: Array.isArray(emAndamento) ? emAndamento : [],
    cargaHorariaPorTurma: cargaHorariaPorTurma || {},
  }
}

// ─── Componentes internos ───────────────────────────────────────────────────

function CampoInfo({ label, value, fullWidth = false, className = '' }) {
  return (
    <div
      className={`perfil__campo ${fullWidth ? 'perfil__campo--full' : ''} ${className}`.trim()}
    >
      <span className="perfil__campo-label">{label}</span>
      <span className="perfil__campo-valor">{value || '—'}</span>
    </div>
  )
}

// ─── Página Principal ───────────────────────────────────────────────────────

function MeuPerfil() {
  usePageTitle('Meu Perfil')
  const { eAdmin, eProfessor, atualizarSessaoUsuario } = useAuth()
  const { toast, showToast, clearToast } = useToast()

  const carregarDados = useCallback(
    () => carregarPerfil(eAdmin, eProfessor),
    [eAdmin, eProfessor]
  )
  const { data, loading, error, execute } = useAsyncData(carregarDados, [
    carregarDados,
  ])

  // Estado do modal de edição
  const [modalAberto, setModalAberto] = useState(false)
  const [salvando, setSalvando] = useState(false)
  const [erroModal, setErroModal] = useState('')

  // Estado do modal de foto de perfil
  const [modalFotoAberto, setModalFotoAberto] = useState(false)
  const [fotoUrl, setFotoUrl] = useState(null)
  const [previewFotoUrl, setPreviewFotoUrl] = useState(null)
  const [arquivoSelecionado, setArquivoSelecionado] = useState(null)
  const [salvandoFoto, setSalvandoFoto] = useState(false)
  const [erroFoto, setErroFoto] = useState('')
  const fileInputRef = useRef(null)
  const fotoUrlRef = useRef(null)
  const previewFotoUrlRef = useRef(null)

  // Campos do formulário de edição
  const [form, setForm] = useState({
    nome: '',
    email: '',
    cpf: '',
    telefone: '',
    senha: '',
    confirmarSenha: '',
  })
  const [erros, setErros] = useState({})

  // Dados locais (atualizados após salvar)
  const [usuarioLocal, setUsuarioLocal] = useState(null)

  const usuario = usuarioLocal ?? data?.usuario
  const aluno = data?.aluno
  const resumo = data?.resumo
  const curso = data?.curso
  const concluidas = data?.concluidas
  const emAndamento = data?.emAndamento
  const cargaHorariaPorTurma = data?.cargaHorariaPorTurma
  const concluidasCount = Array.isArray(concluidas) ? concluidas.length : 0
  const emAndamentoCount = Array.isArray(emAndamento) ? emAndamento.length : 0
  const fotoExibidaUrl = usuario?.tem_foto ? fotoUrl : null

  const atualizarFotoUrl = useCallback((novaUrl) => {
    if (fotoUrlRef.current && fotoUrlRef.current !== novaUrl) {
      URL.revokeObjectURL(fotoUrlRef.current)
    }
    fotoUrlRef.current = novaUrl
    setFotoUrl(novaUrl)
  }, [])

  const atualizarPreviewFotoUrl = useCallback((novaUrl) => {
    if (previewFotoUrlRef.current && previewFotoUrlRef.current !== novaUrl) {
      URL.revokeObjectURL(previewFotoUrlRef.current)
    }
    previewFotoUrlRef.current = novaUrl
    setPreviewFotoUrl(novaUrl)
  }, [])

  // Carrega foto do usuário quando tem_foto === true
  useEffect(() => {
    let ativo = true
    const usuarioId = usuario?.id || lerUsuarioId(obterToken())

    if (!usuario?.tem_foto || !usuarioId) {
      return undefined
    }

    obterFotoPerfilUrl(usuarioId)
      .then((url) => {
        if (!ativo) {
          if (url) URL.revokeObjectURL(url)
          return
        }
        atualizarFotoUrl(url)
      })
      .catch(() => {
        if (ativo) atualizarFotoUrl(null)
      })

    return () => {
      ativo = false
    }
  }, [usuario?.id, usuario?.tem_foto, atualizarFotoUrl])

  // Revoga ObjectURLs ao desmontar
  useEffect(() => {
    return () => {
      if (fotoUrlRef.current) {
        URL.revokeObjectURL(fotoUrlRef.current)
        fotoUrlRef.current = null
      }
      if (previewFotoUrlRef.current) {
        URL.revokeObjectURL(previewFotoUrlRef.current)
        previewFotoUrlRef.current = null
      }
    }
  }, [])

  // ── Dados derivados ──────────────────────────────────────────────────────

  const nomeExibicao = usuario?.nome || '—'
  const matriculaExibicao = aluno?.matricula_id || usuario?.matricula || '—'
  const cursoExibicao =
    curso?.nome ||
    (eAdmin ? 'Coordenação Acadêmica' : eProfessor ? 'Corpo Docente' : '—')
  const campusExibicao = curso?.campus || ''
  const modalidadeExibicao =
    curso?.modalidade && curso?.tipo_formacao
      ? `${curso.modalidade} · ${curso.tipo_formacao}`
      : curso?.modalidade || '—'

  const periodos = (
    emAndamento?.length ? emAndamento : [...(emAndamento || []), ...(concluidas || [])]
  )
    .map((d) => d.semester)
    .filter(Boolean)
    .sort()
  const periodoLetivoAtual =
    periodos.length > 0 ? periodos[periodos.length - 1] : '—'

  const mediaGeral = resumo?.media_geral != null
    ? Number(resumo.media_geral).toLocaleString('pt-BR', { minimumFractionDigits: 1 })
    : '—'

  const idsAprovadasVistas = new Set()
  const aprovadas = []
  for (const d of concluidas || []) {
    if (String(d.situacao || '').trim().toLowerCase() !== 'aprovado') continue
    if (idsAprovadasVistas.has(d.id)) continue
    idsAprovadasVistas.add(d.id)
    aprovadas.push(d)
  }

  let horasDisciplinas = 0
  let semCarga = false
  for (const d of aprovadas) {
    const ch = Number(cargaHorariaPorTurma?.[d.id]) || 0
    if (ch > 0) {
      horasDisciplinas += ch
    } else {
      semCarga = true
    }
  }

  const horasComplementares = Number(resumo?.horas_complementares || 0)
  const cargaIntegralizada = horasDisciplinas + horasComplementares
  const cargaTotal = Number(curso?.carga_horaria_total) || 0
  const integralizacaoIndisponivel =
    cargaTotal <= 0 || (aprovadas.length > 0 && semCarga && horasDisciplinas === 0)
  const percentualIntegralizacao =
    !integralizacaoIndisponivel && cargaTotal > 0
      ? Math.min(100, Math.round((cargaIntegralizada / cargaTotal) * 100))
      : 0

  // ── Modal ────────────────────────────────────────────────────────────────

  function abrirModal() {
    setForm({
      nome: usuario?.nome || '',
      email: usuario?.email || '',
      cpf: usuario?.cpf ? mascaraCpf(usuario.cpf) : '',
      telefone: usuario?.telefone ? mascaraTelefone(usuario.telefone) : '',
      senha: '',
      confirmarSenha: '',
    })
    setErros({})
    setErroModal('')
    setModalAberto(true)
  }

  function abrirModalFoto() {
    atualizarPreviewFotoUrl(null)
    setArquivoSelecionado(null)
    setErroFoto('')
    setModalFotoAberto(true)
  }

  function fecharModalFoto() {
    if (salvandoFoto) return
    atualizarPreviewFotoUrl(null)
    setArquivoSelecionado(null)
    setErroFoto('')
    setModalFotoAberto(false)
  }

  function handleSelecionarArquivo(event) {
    const arquivo = event.target.files?.[0]
    event.target.value = ''
    if (!arquivo) return

    if (!TIPOS_FOTO_PERMITIDOS.includes(arquivo.type)) {
      setErroFoto('Formato inválido. Selecione uma imagem JPG, PNG ou WebP.')
      return
    }

    if (arquivo.size === 0) {
      setErroFoto('O arquivo selecionado está vazio.')
      return
    }

    if (arquivo.size > TAMANHO_MAX_FOTO_BYTES) {
      setErroFoto('A imagem excede o limite máximo de 2 MB.')
      return
    }

    setErroFoto('')
    setArquivoSelecionado(arquivo)
    atualizarPreviewFotoUrl(URL.createObjectURL(arquivo))
  }

  async function handleSalvarFoto() {
    if (!arquivoSelecionado) return
    setSalvandoFoto(true)
    setErroFoto('')

    try {
      const usuarioId = usuario?.id || lerUsuarioId(obterToken())
      if (!usuarioId) {
        throw new Error('Identificador do usuário não encontrado na sessão.')
      }

      const usuarioAtualizado = await enviarFotoPerfil(
        usuarioId,
        arquivoSelecionado
      )
      const novaUrl = await obterFotoPerfilUrl(usuarioId)

      atualizarFotoUrl(novaUrl)
      atualizarPreviewFotoUrl(null)
      setArquivoSelecionado(null)
      setUsuarioLocal((prev) => ({
        ...(prev || usuario || {}),
        ...(typeof usuarioAtualizado === 'object' && usuarioAtualizado !== null
          ? usuarioAtualizado
          : {}),
        tem_foto: true,
      }))

      window.dispatchEvent(
        new CustomEvent('episteme:foto-perfil-atualizada', {
          detail: { temFoto: true },
        })
      )
      setModalFotoAberto(false)
      showToast('Foto de perfil atualizada com sucesso!', 'success')
    } catch (err) {
      if (err instanceof ErroApi) {
        setErroFoto(err.message || 'Não foi possível enviar a foto de perfil.')
      } else {
        setErroFoto('Não foi possível conectar ao servidor.')
      }
    } finally {
      setSalvandoFoto(false)
    }
  }

  async function handleRemoverFoto() {
    if (!fotoUrl) {
      atualizarPreviewFotoUrl(null)
      setArquivoSelecionado(null)
      setErroFoto('')
      return
    }

    setSalvandoFoto(true)
    setErroFoto('')

    try {
      const usuarioId = usuario?.id || lerUsuarioId(obterToken())
      if (!usuarioId) {
        throw new Error('Identificador do usuário não encontrado na sessão.')
      }

      const usuarioAtualizado = await removerFotoPerfil(usuarioId)

      atualizarFotoUrl(null)
      atualizarPreviewFotoUrl(null)
      setArquivoSelecionado(null)
      setUsuarioLocal((prev) => ({
        ...(prev || usuario || {}),
        ...(typeof usuarioAtualizado === 'object' && usuarioAtualizado !== null
          ? usuarioAtualizado
          : {}),
        tem_foto: false,
      }))

      window.dispatchEvent(
        new CustomEvent('episteme:foto-perfil-atualizada', {
          detail: { temFoto: false },
        })
      )
      setModalFotoAberto(false)
      showToast('Foto de perfil removida.', 'success')
    } catch (err) {
      if (err instanceof ErroApi) {
        setErroFoto(err.message || 'Não foi possível remover a foto de perfil.')
      } else {
        setErroFoto('Não foi possível conectar ao servidor.')
      }
    } finally {
      setSalvandoFoto(false)
    }
  }

  function fecharModal() {
    setModalAberto(false)
  }

  function handleChange(campo, valor) {
    let valorFinal = valor

    if (campo === 'cpf') valorFinal = mascaraCpf(valor)
    if (campo === 'telefone') valorFinal = mascaraTelefone(valor)

    setForm((prev) => ({ ...prev, [campo]: valorFinal }))
    setErros((prev) => ({ ...prev, [campo]: '' }))
    setErroModal('')
  }

  function validarForm() {
    const novosErros = {}

    if (!form.nome.trim()) {
      novosErros.nome = 'Nome é obrigatório.'
    }

    if (!form.email.trim() || !/\S+@\S+\.\S+/.test(form.email)) {
      novosErros.email = 'E-mail inválido.'
    }

    if (!form.cpf?.trim()) {
      novosErros.cpf = 'CPF é obrigatório.'
    } else if (!validarCpf(form.cpf)) {
      novosErros.cpf = 'CPF inválido.'
    }

    if (!form.telefone?.trim()) {
      novosErros.telefone = 'Telefone é obrigatório.'
    } else if (!validarTelefone(form.telefone)) {
      novosErros.telefone = 'Telefone inválido.'
    }

    if (!form.senha?.trim()) {
      novosErros.senha = 'Informe sua senha (mínimo 8 caracteres) para autorizar e salvar as alterações.'
    } else if (form.senha.length < 8) {
      novosErros.senha = 'A senha deve ter pelo menos 8 caracteres.'
    }

    if (form.senha && form.senha !== form.confirmarSenha) {
      novosErros.confirmarSenha = 'As senhas não coincidem.'
    }

    setErros(novosErros)
    return Object.keys(novosErros).length === 0
  }

  async function handleSalvar() {
    if (!validarForm()) return
    setSalvando(true)
    setErroModal('')

    try {
      const usuarioId = usuario?.id || lerUsuarioId(obterToken())
      if (!usuarioId) {
        throw new Error('Identificador do usuário não encontrado na sessão.')
      }

      const payload = {
        nome: form.nome.trim(),
        email: form.email.trim(),
        cpf: form.cpf.replace(/\D/g, ''),
        telefone: normalizarTelefone(form.telefone),
        e_admin: Boolean(usuario?.e_admin),
        senha: form.senha.trim(),
      }

      const respostaAtualizacao = await atualizarUsuario(usuarioId, payload)

      atualizarSessaoUsuario({ name: form.nome.trim() })
      await execute()

      setUsuarioLocal((prev) => ({
        ...(prev || usuario || {}),
        ...(typeof respostaAtualizacao === 'object' && respostaAtualizacao !== null
          ? respostaAtualizacao
          : {}),
        nome: form.nome.trim(),
        email: form.email.trim(),
        cpf: form.cpf ? form.cpf.replace(/\D/g, '') : prev?.cpf,
        telefone: form.telefone ? normalizarTelefone(form.telefone) : prev?.telefone,
      }))

      fecharModal()
      showToast('Dados atualizados com sucesso!', 'success')
    } catch (err) {
      if (err instanceof ErroApi) {
        if (err.status === 409)
          setErroModal(
            err.message && err.message !== 'Não foi possível concluir a operação.'
              ? err.message
              : 'E-mail ou CPF já cadastrado para outro usuário.'
          )
        else if (err.status === 403)
          setErroModal(
            err.message && err.message !== 'Não foi possível concluir a operação.'
              ? err.message
              : 'Você não tem permissão para editar estes dados.'
          )
        else
          setErroModal(err.message || 'Não foi possível salvar as alterações.')
      } else {
        setErroModal('Não foi possível conectar ao servidor.')
      }
    } finally {
      setSalvando(false)
    }
  }

  // ── Renderização ─────────────────────────────────────────────────────────

  if (loading) {
    return (
      <div className="meu-perfil">
        <p className="meu-perfil__loading">Carregando perfil...</p>
      </div>
    )
  }

  if (error || !data) {
    return (
      <div className="meu-perfil">
        <p className="meu-perfil__error">
          Não foi possível carregar os dados do perfil.
        </p>
      </div>
    )
  }

  return (
    <div className="meu-perfil">
      {/* ── Toast de feedback ── */}
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={clearToast}
        />
      )}

      {/* ── 1. Cabeçalho ── */}
      <section className="meu-perfil__header-card">
        <nav
          className="meu-perfil__breadcrumb"
          aria-label="Navegação estrutural"
        >
          <Link
            to={PATHS.inicio}
            className="meu-perfil__breadcrumb-link"
            title="Voltar para a Página Inicial"
          >
            Portal Acadêmico
          </Link>
          <span
            className="meu-perfil__breadcrumb-separator"
            aria-hidden="true"
          >
            <ChevronRightSmallIcon size={10} />
          </span>
          <span
            className="meu-perfil__breadcrumb-current"
            aria-current="page"
          >
            Meu Perfil
          </span>
        </nav>
        <div>
          <h1 className="meu-perfil__title">Meu Perfil</h1>
          <p className="meu-perfil__subtitle">
            {eAdmin || eProfessor
              ? 'Consulte e atualize suas informações pessoais.'
              : 'Consulte suas informações pessoais e acadêmicas.'}
          </p>
        </div>
      </section>

      {/* ── 2. Cartão de identificação ── */}
      <section className="meu-perfil__identity-card">
        <div className="meu-perfil__avatar-wrap">
          <div className="meu-perfil__avatar">
            {fotoExibidaUrl ? (
              <img
                src={fotoExibidaUrl}
                alt={`Foto de perfil de ${nomeExibicao}`}
                className="meu-perfil__avatar-img"
              />
            ) : (
              <UserIcon size={36} />
            )}
          </div>
          <button
            className="meu-perfil__avatar-camera"
            type="button"
            aria-label="Gerenciar foto de perfil"
            title="Gerenciar foto de perfil"
            onClick={abrirModalFoto}
          >
            <CameraIcon size={14} />
          </button>
        </div>

        <div className="meu-perfil__identity-info">
          <h2 className="meu-perfil__identity-name">{nomeExibicao}</h2>
          {eAdmin ? (
            <p className="meu-perfil__identity-curso">
              Coordenação Acadêmica · Perfil Administrativo
            </p>
          ) : eProfessor ? (
            <p className="meu-perfil__identity-curso">
              Corpo Docente · Perfil Docente
            </p>
          ) : (
            <>
              {(aluno?.matricula_id || usuario?.matricula) && (
                <p className="meu-perfil__identity-matricula">
                  Matrícula: <strong>{matriculaExibicao}</strong>
                </p>
              )}
              <p className="meu-perfil__identity-curso">
                {cursoExibicao}
                {campusExibicao && (
                  <>
                    <span className="meu-perfil__identity-sep"> · </span>
                    {campusExibicao}
                  </>
                )}
              </p>
            </>
          )}
        </div>
      </section>

      {/* ── 3. Dados Pessoais ── */}
      <section className="meu-perfil__section-card">
        <div className="meu-perfil__section-header">
          <div>
            <h2 className="meu-perfil__section-title">Dados Pessoais</h2>
            <p className="meu-perfil__section-subtitle">
              Informações pessoais e de contato do usuário.
            </p>
          </div>
          <Button
            variant="primary"
            size="sm"
            onClick={abrirModal}
            className="meu-perfil__btn-editar"
          >
            <EditIcon size={14} />
            Editar dados
          </Button>
        </div>

        <div
          className={`meu-perfil__campos-grid ${
            usuario?.data_nascimento
              ? 'meu-perfil__campos-grid--pessoais'
              : 'meu-perfil__campos-grid--pessoais-4'
          }`}
        >
          <CampoInfo
            label="NOME COMPLETO"
            value={usuario?.nome}
            className="perfil__campo--wide"
          />
          <CampoInfo
            label="E-MAIL"
            value={usuario?.email}
            className="perfil__campo--wide"
          />
          <CampoInfo
            label="CPF"
            value={usuario?.cpf ? mascaraCpf(usuario.cpf) : '—'}
            className="perfil__campo--compact"
          />
          {usuario?.data_nascimento && (
            <CampoInfo
              label="DATA DE NASCIMENTO"
              value={formatarDataNascimento(usuario.data_nascimento)}
              className="perfil__campo--compact"
            />
          )}
          <CampoInfo
            label="CELULAR / TELEFONE"
            value={formatarTelefoneExibicao(usuario?.telefone)}
            className="perfil__campo--compact"
          />
          {usuario?.endereco && (
            <CampoInfo
              label="ENDEREÇO COMPLETO"
              value={usuario.endereco}
              fullWidth
            />
          )}
        </div>
      </section>

      {/* ── 4. Dados Acadêmicos (apenas estudante com vínculo) ── */}
      {!eAdmin && !eProfessor && Boolean(aluno) && (
        <section className="meu-perfil__section-card">
          <div className="meu-perfil__section-header">
            <div>
              <h2 className="meu-perfil__section-title">Dados Acadêmicos</h2>
              <p className="meu-perfil__section-subtitle">
                Informações relacionadas à vida acadêmica do usuário.
              </p>
            </div>
          </div>

          <div className="meu-perfil__campos-grid">
            <CampoInfo label="MATRÍCULA" value={aluno.matricula_id} />
            <CampoInfo label="CURSO" value={curso?.nome || '—'} />
            <CampoInfo label="MODALIDADE" value={modalidadeExibicao} />
            <CampoInfo
              label="PERÍODO LETIVO ATUAL"
              value={periodoLetivoAtual}
            />
            <div className="perfil__campo">
              <span className="perfil__campo-label">SITUAÇÃO</span>
              <span
                className={`meu-perfil__situacao-badge ${
                  aluno.ativo !== false
                    ? 'meu-perfil__situacao-badge--ativo'
                    : 'meu-perfil__situacao-badge--inativo'
                }`}
              >
                {aluno.ativo !== false ? 'Ativo' : 'Inativo'}
              </span>
            </div>
            <CampoInfo label="IRA / MÉDIA GERAL" value={mediaGeral} />
          </div>

          {/* Barra de integralização real */}
          <div className="meu-perfil__integralizacao">
            <div className="meu-perfil__integralizacao-header">
              <span className="meu-perfil__integralizacao-label">
                Integralização Curricular / Carga Horária
              </span>
              {integralizacaoIndisponivel ? (
                <span className="meu-perfil__integralizacao-valores">
                  {cargaIntegralizada > 0
                    ? `${cargaIntegralizada.toLocaleString('pt-BR')}h apuradas`
                    : 'Indisponível'}
                </span>
              ) : (
                <span className="meu-perfil__integralizacao-valores">
                  <strong>{cargaIntegralizada.toLocaleString('pt-BR')}h</strong>
                  {' / '}
                  {cargaTotal.toLocaleString('pt-BR')}h{' '}
                  <span className="meu-perfil__integralizacao-pct">
                    ({percentualIntegralizacao}%)
                  </span>
                </span>
              )}
            </div>
            {integralizacaoIndisponivel ? (
              <p className="meu-perfil__integralizacao-indisponivel">
                Carga horária de integralização indisponível para o curso atual.
              </p>
            ) : (
              <div
                className="meu-perfil__progress-bar"
                role="progressbar"
                aria-valuenow={percentualIntegralizacao}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={`Integralização curricular: ${percentualIntegralizacao}%`}
              >
                <div
                  className="meu-perfil__progress-fill"
                  style={{ width: `${percentualIntegralizacao}%` }}
                />
              </div>
            )}
          </div>

          {/* Chips de disciplinas com contagens reais da API */}
          <div className="meu-perfil__disciplinas-row">
            <div className="meu-perfil__disciplinas-badges">
              <span className="meu-perfil__disciplina-chip meu-perfil__disciplina-chip--concluidas">
                Disciplinas concluídas ({concluidasCount})
              </span>
              <span className="meu-perfil__disciplina-chip meu-perfil__disciplina-chip--andamento">
                Em andamento ({emAndamentoCount})
              </span>
            </div>
            <Link
              to={PATHS.minhasDisciplinas}
              className="meu-perfil__ver-disciplinas"
            >
              <span>Ver minhas disciplinas</span>
              <ArrowRightIcon size={12} />
            </Link>
          </div>
        </section>
      )}

      {/* ── 5. Modal de edição ── */}
      <Modal
        isOpen={modalAberto}
        onClose={fecharModal}
        title="Editar dados pessoais"
        className="meu-perfil__modal"
        showCloseButton={false}
      >
        <div className="meu-perfil__form">
          {erroModal && (
            <p className="meu-perfil__form-erro" role="alert">
              {erroModal}
            </p>
          )}

          <div className="meu-perfil__form-row">
            <div className="meu-perfil__form-group">
              <label htmlFor="perfil-nome" className="meu-perfil__form-label">
                Nome completo
              </label>
              <Input
                id="perfil-nome"
                value={form.nome}
                onChange={(e) => handleChange('nome', e.target.value)}
                placeholder="Seu nome completo"
                error={erros.nome}
                autoComplete="name"
              />
              {erros.nome && (
                <span className="meu-perfil__form-campo-erro">{erros.nome}</span>
              )}
            </div>

            <div className="meu-perfil__form-group">
              <label htmlFor="perfil-email" className="meu-perfil__form-label">
                E-mail
              </label>
              <Input
                id="perfil-email"
                type="email"
                value={form.email}
                onChange={(e) => handleChange('email', e.target.value)}
                placeholder="seu@email.com"
                error={erros.email}
                autoComplete="email"
              />
              {erros.email && (
                <span className="meu-perfil__form-campo-erro">{erros.email}</span>
              )}
            </div>
          </div>

          <div className="meu-perfil__form-row">
            <div className="meu-perfil__form-group">
              <label htmlFor="perfil-cpf" className="meu-perfil__form-label">
                CPF
              </label>
              <Input
                id="perfil-cpf"
                value={form.cpf}
                onChange={(e) => handleChange('cpf', e.target.value)}
                placeholder="000.000.000-00"
                error={erros.cpf}
                autoComplete="off"
                inputMode="numeric"
              />
              {erros.cpf && (
                <span className="meu-perfil__form-campo-erro">{erros.cpf}</span>
              )}
            </div>

            <div className="meu-perfil__form-group">
              <label htmlFor="perfil-telefone" className="meu-perfil__form-label">
                Celular / Telefone
              </label>
              <Input
                id="perfil-telefone"
                value={form.telefone}
                onChange={(e) => handleChange('telefone', e.target.value)}
                placeholder="+55 (00) 00000-0000"
                error={erros.telefone}
                autoComplete="tel"
                inputMode="tel"
              />
              {erros.telefone && (
                <span className="meu-perfil__form-campo-erro">{erros.telefone}</span>
              )}
            </div>
          </div>

          <hr className="meu-perfil__form-divider" />
          <p className="meu-perfil__form-hint">
            Informe sua senha atual ou uma nova senha (mínimo de 8 caracteres) para autorizar e salvar as alterações.
          </p>

          <div className="meu-perfil__form-row">
            <div className="meu-perfil__form-group">
              <label htmlFor="perfil-senha" className="meu-perfil__form-label">
                Senha de acesso
              </label>
              <Input
                id="perfil-senha"
                type="password"
                value={form.senha}
                onChange={(e) => handleChange('senha', e.target.value)}
                placeholder="Mínimo 8 caracteres"
                error={erros.senha}
                autoComplete="current-password"
              />
              {erros.senha && (
                <span className="meu-perfil__form-campo-erro">{erros.senha}</span>
              )}
            </div>

            <div className="meu-perfil__form-group">
              <label htmlFor="perfil-confirmar-senha" className="meu-perfil__form-label">
                Confirmar senha
              </label>
              <Input
                id="perfil-confirmar-senha"
                type="password"
                value={form.confirmarSenha}
                onChange={(e) => handleChange('confirmarSenha', e.target.value)}
                placeholder="Repita a senha"
                error={erros.confirmarSenha}
                autoComplete="current-password"
              />
              {erros.confirmarSenha && (
                <span className="meu-perfil__form-campo-erro">{erros.confirmarSenha}</span>
              )}
            </div>
          </div>

          <div className="meu-perfil__form-actions">
            <Button
              variant="outline"
              size="md"
              onClick={fecharModal}
              disabled={salvando}
              className="meu-perfil__btn-cancelar"
            >
              Cancelar
            </Button>
            <Button
              variant="primary"
              size="md"
              onClick={handleSalvar}
              disabled={salvando}
            >
              {salvando ? 'Salvando...' : 'Salvar alterações'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* ── 6. Modal de foto de perfil ── */}
      <Modal
        isOpen={modalFotoAberto}
        onClose={fecharModalFoto}
        title="Foto de perfil"
        className="meu-perfil__modal"
      >
        <div className="meu-perfil__avatar-modal-body">
          <div
            className={`meu-perfil__avatar-preview${salvandoFoto ? ' meu-perfil__avatar-preview--loading' : ''}`}
            aria-busy={salvandoFoto}
          >
            {previewFotoUrl || fotoExibidaUrl ? (
              <img
                src={previewFotoUrl || fotoExibidaUrl}
                alt="Pré-visualização da foto de perfil"
                className="meu-perfil__avatar-img"
              />
            ) : (
              <UserIcon size={44} />
            )}
          </div>

          <p className="meu-perfil__avatar-hints">
            Formatos aceitos: JPG, PNG ou WebP. Tamanho máximo: 2 MB. Proporção
            1:1 recomendada.
          </p>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            hidden
            onChange={handleSelecionarArquivo}
          />

          <Button
            variant="outline"
            size="sm"
            onClick={() => fileInputRef.current?.click()}
            disabled={salvandoFoto}
          >
            Selecionar imagem
          </Button>

          {erroFoto && (
            <p className="meu-perfil__form-erro" role="alert">
              {erroFoto}
            </p>
          )}

          <div className="meu-perfil__avatar-modal-footer">
            {(fotoExibidaUrl || arquivoSelecionado) && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleRemoverFoto}
                disabled={salvandoFoto}
                className="meu-perfil__btn-remover-foto"
              >
                Remover foto
              </Button>
            )}

            <div className="meu-perfil__avatar-modal-actions">
              <Button
                variant="ghost"
                size="sm"
                onClick={fecharModalFoto}
                disabled={salvandoFoto}
              >
                Cancelar
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={handleSalvarFoto}
                disabled={!arquivoSelecionado || salvandoFoto}
              >
                {salvandoFoto ? 'Salvando...' : 'Salvar foto'}
              </Button>
            </div>
          </div>
        </div>
      </Modal>
    </div>
  )
}

export default MeuPerfil
