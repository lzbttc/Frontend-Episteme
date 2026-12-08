import { baixarArquivo, requisitar } from './apiClient'

export async function listarCatalogoDocumentos() {
  const res = await requisitar('academico', '/documentos/catalogo')
  return Array.isArray(res) ? res : res?.catalogo || res?.itens || []
}

export async function listarSolicitacoesDocumentos() {
  const res = await requisitar('academico', '/documentos/solicitacoes')
  return Array.isArray(res) ? res : res?.solicitacoes || res?.itens || []
}

export async function criarSolicitacaoDocumento({ tipo_documento, observacao }) {
  return requisitar('academico', '/documentos/solicitacoes', {
    metodo: 'POST',
    corpo: {
      tipo_documento,
      observacao: observacao?.trim() || undefined,
    },
  })
}

export async function baixarDocumentoProtocolo(protocolo) {
  return baixarArquivo(
    'academico',
    `/documentos/solicitacoes/${encodeURIComponent(protocolo)}/arquivo`
  )
}
