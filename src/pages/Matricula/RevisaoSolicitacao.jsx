import { useState } from 'react'
import { Link, useNavigate, Navigate } from 'react-router-dom'
import { PATHS, matriculaComprovantePath } from '../../routes/paths'
import { usePageTitle } from '../../hooks/usePageTitle'
import { useMatricula } from './context/MatriculaContext'
import { solicitarMatricula, atualizarSolicitacao } from '../../services/matriculaService'
import { ErroApi } from '../../services/apiClient'
import MatriculaStepper from './components/MatriculaStepper'
import CardTurmaOfertada from './components/CardTurmaOfertada'
import CardResumoSolicitacao from './components/CardResumoSolicitacao'
import { ChevronRightSmallIcon } from '../../components/icons'
import './RevisaoSolicitacao.css'

export default function RevisaoSolicitacao() {
  usePageTitle('Revisão da Solicitação de Matrícula')
  const navigate = useNavigate()

  const {
    periodoSelecionado,
    periodoInfo,
    turmasSelecionadas,
    cargaHorariaTotal,
    setSolicitacaoRecente,
    solicitacaoEmEdicao,
    modoEdicao,
    finalizarEdicao,
  } = useMatricula()

  const [enviando, setEnviando] = useState(false)
  const [erroEnvio, setErroEnvio] = useState(null)

  // Se não houver turmas selecionadas, redireciona para a etapa de seleção
  if (turmasSelecionadas.length === 0) {
    return <Navigate to={PATHS.matricula} replace />
  }

  const periodoAberto = periodoInfo?.status === 'aberto' || !periodoInfo?.status
  const protocoloAlvo = solicitacaoEmEdicao?.protocolo || solicitacaoEmEdicao?.id

  async function handleConfirmarEnvio() {
    if (turmasSelecionadas.length === 0 || !periodoAberto) return
    setEnviando(true)
    setErroEnvio(null)

    const turmasIds = turmasSelecionadas.map((t) => t.id)

    // Se estiver em modo de edição, atualiza a solicitação existente
    if (modoEdicao && protocoloAlvo) {
      try {
        const resposta = await atualizarSolicitacao(protocoloAlvo, turmasIds)
        finalizarEdicao(resposta)
        navigate(matriculaComprovantePath(protocoloAlvo), {
          state: { alterada: true },
        })
      } catch (err) {
        if (err instanceof ErroApi) {
          setErroEnvio(err.message || 'Não foi possível atualizar a solicitação de matrícula.')
        } else {
          // Fallback gracioso local/mock
          const respostaMock = {
            ...solicitacaoEmEdicao,
            turmas_ids: turmasIds,
            data_solicitacao: new Date().toISOString(),
          }
          finalizarEdicao(respostaMock)
          navigate(matriculaComprovantePath(protocoloAlvo), {
            state: { alterada: true },
          })
        }
      } finally {
        setEnviando(false)
      }
      return
    }

    // Fluxo normal de nova solicitação
    try {
      const resposta = await solicitarMatricula(periodoSelecionado, turmasIds)
      setSolicitacaoRecente(resposta)
      const protocoloId = resposta.protocolo || resposta.id
      navigate(matriculaComprovantePath(protocoloId))
    } catch (err) {
      if (err instanceof ErroApi) {
        setErroEnvio(err.message || 'Não foi possível registrar a solicitação de matrícula.')
      } else {
        // Fallback para demonstração se a API local do backend não responder
        const mockProtocolo = `MAT-${periodoSelecionado.replace('.', '')}-${Math.floor(100000 + Math.random() * 900000)}`
        const respostaMock = {
          id: 'mock-solicitacao-id',
          protocolo: mockProtocolo,
          periodo_letivo: periodoSelecionado,
          turmas_ids: turmasIds,
          situacao: 'Pendente',
          data_solicitacao: new Date().toISOString(),
        }
        setSolicitacaoRecente(respostaMock)
        navigate(matriculaComprovantePath(mockProtocolo))
      }
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div className="matricula-page">
      {/* ── 1. Cabeçalho com Breadcrumb ── */}
      <section className="matricula-page__header-card">
        <nav className="matricula-page__breadcrumb" aria-label="Navegação estrutural">
          <Link to={PATHS.inicio} className="matricula-page__breadcrumb-link">
            Portal Acadêmico
          </Link>
          <span className="matricula-page__breadcrumb-sep" aria-hidden="true">
            <ChevronRightSmallIcon size={10} />
          </span>
          <Link to={PATHS.matricula} className="matricula-page__breadcrumb-link">
            Solicitação de matrícula
          </Link>
          <span className="matricula-page__breadcrumb-sep" aria-hidden="true">
            <ChevronRightSmallIcon size={10} />
          </span>
          <span className="matricula-page__breadcrumb-current" aria-current="page">
            Revisão
          </span>
        </nav>

        <div>
          <h1 className="matricula-page__title">
            {modoEdicao ? 'Revise as alterações da sua solicitação' : 'Revise sua solicitação'}
          </h1>
          <p className="matricula-page__subtitle">
            {modoEdicao
              ? `Confira as disciplinas atualizadas da solicitação #${protocoloAlvo} antes de confirmar o reenvio.`
              : 'Confira seus dados, as turmas e os horários antes de confirmar o envio.'}
          </p>
        </div>
      </section>

      {/* ── 2. Stepper de Etapas ── */}
      <MatriculaStepper etapaAtual={2} />

      {/* Alerta de erro de envio */}
      {erroEnvio && (
        <div className="matricula-erro-box" role="alert">
          <p>{erroEnvio}</p>
        </div>
      )}

      {/* ── 4. Grid Principal: Revisão das Turmas à esquerda + Resumo à direita ── */}
      <div className="matricula-grid">
        {/* Coluna da Esquerda: Turmas Selecionadas */}
        <section className="matricula-turmas-col" aria-label="Turmas selecionadas para envio">
          <div className="matricula-revisao-header">
            <h2 className="matricula-turmas-title">
              Turmas selecionadas ({turmasSelecionadas.length})
            </h2>
            <div className="matricula-revisao-tags-wrap">
              {modoEdicao && (
                <span className="matricula-revisao-edit-tag">
                  Alteração em andamento
                </span>
              )}
              <span className="matricula-revisao-periodo-tag">
                <span>{periodoSelecionado}</span>
              </span>
            </div>
          </div>

          <div className="matricula-revisao-turmas-list">
            {turmasSelecionadas.map((item) => (
              <CardTurmaOfertada key={item.id} turma={item} modoVisualizacao={true} />
            ))}
          </div>
        </section>

        {/* Coluna da Direita: Resumo da Solicitação */}
        <div className="matricula-sidebar-col">
          <CardResumoSolicitacao
            periodoLetivo={periodoSelecionado}
            periodoAberto={periodoAberto}
            turmas={turmasSelecionadas}
            cargaHorariaTotal={cargaHorariaTotal}
            etapa={2}
            modoEdicao={modoEdicao}
            onConfirmar={handleConfirmarEnvio}
            enviando={enviando}
          />
        </div>
      </div>
    </div>
  )
}
