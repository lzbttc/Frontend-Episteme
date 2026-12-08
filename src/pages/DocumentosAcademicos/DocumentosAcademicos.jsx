import { useState, useCallback } from 'react'
import Breadcrumb from '../../components/Breadcrumb/Breadcrumb'
import Button from '../../components/Button/Button'
import SectionHeading from '../../components/SectionHeading/SectionHeading'
import Toast from '../../components/Toast/Toast'
import { usePageTitle } from '../../hooks/usePageTitle'
import { useAsyncData } from '../../hooks/useAsyncData'
import { useToast } from '../../hooks/useToast'
import { PATHS } from '../../routes/paths'
import { ErroApi } from '../../services/apiClient'
import {
  listarCatalogoDocumentos,
  listarSolicitacoesDocumentos,
  criarSolicitacaoDocumento,
  baixarDocumentoProtocolo,
} from '../../services/documentoService'
import './DocumentosAcademicos.css'

const CATALOGO_LABELS = {
  DECLARACAO_MATRICULA: 'Declaração de Matrícula',
  HISTORICO_ESCOLAR: 'Histórico Escolar',
  ATESTADO_FREQUENCIA: 'Atestado de Frequência',
  DECLARACAO_VINCULO: 'Declaração de Vínculo',
}

function classeStatusDocumento(status) {
  const s = String(status || '').toUpperCase()
  if (s === 'DISPONIVEL' || s === 'EMITIDO' || s === 'CONCLUIDO') {
    return 'documentos-status documentos-status--disponivel'
  }
  if (s === 'INDEFERIDO' || s === 'RECUSADO' || s === 'CANCELADO') {
    return 'documentos-status documentos-status--indeferido'
  }
  return 'documentos-status'
}

function DocumentosAcademicos() {
  usePageTitle('Documentos Acadêmicos')
  const { toast, showToast, clearToast } = useToast()
  const [tipoDocumento, setTipoDocumento] = useState('DECLARACAO_MATRICULA')
  const [observacao, setObservacao] = useState('')
  const [enviando, setEnviando] = useState(false)

  const carregar = useCallback(async () => {
    const [catalogo, solicitacoes] = await Promise.all([
      listarCatalogoDocumentos().catch(() =>
        Object.entries(CATALOGO_LABELS).map(([codigo, nome]) => ({
          codigo,
          nome,
        }))
      ),
      listarSolicitacoesDocumentos(),
    ])
    return { catalogo, solicitacoes }
  }, [])

  const { data, loading, error, execute } = useAsyncData(carregar)
  const catalogo = data?.catalogo || []
  const solicitacoes = data?.solicitacoes || []

  async function handleSolicitar(e) {
    e.preventDefault()
    setEnviando(true)
    try {
      await criarSolicitacaoDocumento({
        tipo_documento: tipoDocumento,
        observacao,
      })
      setObservacao('')
      showToast('Solicitação de documento registrada com sucesso.', 'success')
      execute()
    } catch (err) {
      showToast(
        err instanceof ErroApi
          ? err.message
          : 'Não foi possível registrar a solicitação.',
        'error'
      )
    } finally {
      setEnviando(false)
    }
  }

  async function handleBaixar(protocolo) {
    try {
      const blob = await baixarDocumentoProtocolo(protocolo)
      const url = URL.createObjectURL(blob)
      window.open(url, '_blank', 'noopener,noreferrer')
      setTimeout(() => URL.revokeObjectURL(url), 60000)
    } catch (err) {
      showToast(
        err instanceof ErroApi
          ? err.message
          : 'Não foi possível baixar o documento.',
        'error'
      )
    }
  }

  return (
    <div className="documentos-page">
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={clearToast}
        />
      )}

      <header className="documentos-page__header-card">
        <Breadcrumb
          items={[
            { label: 'Portal Acadêmico', to: PATHS.inicio },
            { label: 'Documentos Acadêmicos' },
          ]}
        />
        <h1 className="documentos-page__title">Documentos Acadêmicos</h1>
        <p className="documentos-page__subtitle">
          Solicite declarações oficiais e acompanhe o protocolo e a emissão dos
          seus documentos.
        </p>
      </header>

      <div className="documentos-page__layout">
        <section className="documentos-card">
          <div className="documentos-card__head">
            <SectionHeading
              title="Solicitar Documento"
              subtitle="Escolha o tipo de declaração"
            />
          </div>

          <form className="documentos-form" onSubmit={handleSolicitar}>
            <div>
              <label htmlFor="doc-tipo" className="documentos-form__label">
                Tipo de documento
              </label>
              <select
                id="doc-tipo"
                className="documentos-form__select"
                value={tipoDocumento}
                onChange={(e) => setTipoDocumento(e.target.value)}
              >
                {(catalogo.length > 0
                  ? catalogo
                  : Object.entries(CATALOGO_LABELS).map(([codigo, nome]) => ({
                      codigo,
                      nome,
                    }))
                ).map((item) => {
                  const codigo = item.codigo || item.tipo || item
                  const nome =
                    item.nome ||
                    item.titulo ||
                    CATALOGO_LABELS[codigo] ||
                    codigo
                  return (
                    <option key={codigo} value={codigo}>
                      {nome}
                    </option>
                  )
                })}
              </select>
            </div>

            <div>
              <label htmlFor="doc-obs" className="documentos-form__label">
                Observação (opcional)
              </label>
              <textarea
                id="doc-obs"
                rows={3}
                className="documentos-form__textarea"
                value={observacao}
                onChange={(e) => setObservacao(e.target.value)}
                placeholder="Informe finalidade ou detalhes adicionais, se necessário."
              />
            </div>

            <Button
              type="submit"
              variant="primary"
              size="md"
              className="documentos-form__submit"
              disabled={enviando}
            >
              {enviando ? 'Enviando...' : 'Solicitar documento'}
            </Button>
          </form>
        </section>

        <section className="documentos-card">
          <div className="documentos-card__head">
            <SectionHeading
              title={`Minhas Solicitações (${solicitacoes.length})`}
              subtitle="Acompanhe protocolos e downloads disponíveis"
            />
          </div>

          {loading ? (
            <p className="documentos-empty">Carregando solicitações...</p>
          ) : error ? (
            <div role="alert">
              <p className="documentos-empty">
                Não foi possível carregar suas solicitações de documentos.
              </p>
              <Button variant="primary" size="sm" onClick={execute}>
                Tentar novamente
              </Button>
            </div>
          ) : solicitacoes.length === 0 ? (
            <p className="documentos-empty">
              Nenhuma solicitação de documento registrada até o momento.
            </p>
          ) : (
            <div className="documentos-table-wrap">
              <table className="documentos-table">
                <thead>
                  <tr>
                    <th>Protocolo</th>
                    <th>Documento</th>
                    <th>Status</th>
                    <th>Ação</th>
                  </tr>
                </thead>
                <tbody>
                  {solicitacoes.map((sol) => (
                    <tr key={sol.protocolo || sol.id}>
                      <td>{sol.protocolo || sol.id}</td>
                      <td>
                        {CATALOGO_LABELS[sol.tipo_documento] ||
                          sol.tipo_documento}
                      </td>
                      <td>
                        <span className={classeStatusDocumento(sol.status)}>
                          {sol.status}
                        </span>
                      </td>
                      <td>
                        {sol.status === 'DISPONIVEL' ? (
                          <Button
                            variant="primary"
                            size="sm"
                            onClick={() =>
                              handleBaixar(sol.protocolo || sol.id)
                            }
                          >
                            Baixar
                          </Button>
                        ) : (
                          '—'
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}

export default DocumentosAcademicos
