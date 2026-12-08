import { ErroApi, baixarArquivo, obterToken, requisitar } from './apiClient.js'
import { lerUsuarioId } from './authService.js'

/**
 * Busca os dados completos do usuário autenticado no serviço identidade.
 *
 * Campos retornados pela API (GET /usuarios/{id}):
 *   id, nome, email, e_admin, tem_foto
 *
 * @returns {Promise<Object>} dados do usuário
 */
export async function obterUsuarioAtual() {
  const usuarioId = lerUsuarioId(obterToken())
  return requisitar('identidade', `/usuarios/${usuarioId}`)
}

/**
 * Envia ou atualiza a foto de perfil opcional do usuário (campo `arquivo`).
 *
 * @param {string} usuarioId
 * @param {File} arquivo
 * @returns {Promise<Object>} UsuarioPublic com tem_foto: true
 */
export async function enviarFotoPerfil(usuarioId, arquivo) {
  const formData = new FormData()
  formData.append('arquivo', arquivo)
  return requisitar('identidade', `/usuarios/${usuarioId}/foto`, {
    metodo: 'PUT',
    formData,
  })
}

/**
 * Baixa a foto de perfil do usuário como Blob e retorna um ObjectURL.
 * Retorna null caso o usuário não possua foto (404).
 * Lembre-se de revogar o ObjectURL com URL.revokeObjectURL quando não for mais usado.
 *
 * @param {string} usuarioId
 * @returns {Promise<string|null>}
 */
export async function obterFotoPerfilUrl(usuarioId) {
  try {
    const blob = await baixarArquivo('identidade', `/usuarios/${usuarioId}/foto`)
    return URL.createObjectURL(blob)
  } catch (err) {
    if (err instanceof ErroApi && err.status === 404) {
      return null
    }
    throw err
  }
}

/**
 * Remove a foto de perfil do usuário.
 *
 * @param {string} usuarioId
 * @returns {Promise<Object>} UsuarioPublic com tem_foto: false
 */
export async function removerFotoPerfil(usuarioId) {
  return requisitar('identidade', `/usuarios/${usuarioId}/foto`, {
    metodo: 'DELETE',
  })
}

/**
 * Atualiza os dados editáveis do usuário autenticado.
 * Apenas campos permitidos ao perfil são enviados.
 *
 * Para usuários comuns: nome, email, cpf, telefone, senha (opcional).
 * Campos administrativos (matricula, e_admin) são somente leitura para não-admins.
 *
 * @param {string} usuarioId
 * @param {Object} dados - campos a atualizar
 * @returns {Promise<Object>} usuário atualizado
 */
export async function atualizarUsuario(usuarioId, dados) {
  return requisitar('identidade', `/usuarios/${usuarioId}`, {
    metodo: 'PUT',
    corpo: dados,
  })
}

/**
 * Busca dados acadêmicos do aluno no serviço turma.
 * Retorna null se não encontrado (usuário pode ser admin sem vínculo de aluno).
 *
 * @param {string} usuarioId
 * @returns {Promise<Object|null>}
 */
export async function obterDadosAluno(usuarioId) {
  try {
    return await requisitar('turma', `/alunos/usuario_id/${usuarioId}`)
  } catch (err) {
    if (err?.status === 404) return null
    throw err
  }
}

/**
 * Busca o resumo acadêmico do aluno (IRA, semestre, situação, etc.).
 * Retorna null se não disponível.
 *
 * @returns {Promise<Object|null>}
 */
export async function obterResumoAcademico() {
  try {
    return await requisitar('academico', '/alunos/me/resumo')
  } catch (err) {
    if (err?.status === 404) return null
    throw err
  }
}

/**
 * Busca dados do curso pelo id.
 * Retorna null se não encontrado.
 *
 * @param {string} cursoId
 * @returns {Promise<Object|null>}
 */
export async function obterCurso(cursoId) {
  try {
    return await requisitar('academico', `/cursos/${cursoId}`)
  } catch (err) {
    if (err?.status === 404) return null
    throw err
  }
}
