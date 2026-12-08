import { requisitar } from './apiClient'

export async function listarAlunos(offset = 0, limit = 100) {
  const resposta = await requisitar(
    'turma',
    `/alunos/?offset=${offset}&limit=${limit}`
  )
  return resposta?.alunos || []
}

export async function buscarAlunoPorId(alunoId) {
  return requisitar('turma', `/alunos/${encodeURIComponent(alunoId.trim())}`)
}

export async function buscarAlunoPorUsuarioId(usuarioId) {
  return requisitar(
    'turma',
    `/alunos/usuario_id/${encodeURIComponent(usuarioId.trim())}`
  )
}

export async function buscarAlunoPorMatricula(matriculaId) {
  return requisitar(
    'turma',
    `/alunos/matricula_id/${encodeURIComponent(matriculaId.trim())}`
  )
}

export async function criarAluno({ matricula_id, curso_id, ativo = true }) {
  return requisitar('turma', '/alunos/', {
    metodo: 'POST',
    corpo: {
      matricula_id: matricula_id.trim(),
      curso_id: curso_id.trim(),
      ativo: Boolean(ativo),
    },
  })
}

export async function atualizarAluno(
  alunoId,
  { matricula_id, curso_id, ativo }
) {
  return requisitar('turma', `/alunos/${alunoId}`, {
    metodo: 'PUT',
    corpo: {
      matricula_id: matricula_id.trim(),
      curso_id: curso_id.trim(),
      ativo: Boolean(ativo),
    },
  })
}

export async function excluirAluno(alunoId) {
  return requisitar('turma', `/alunos/${alunoId}`, {
    metodo: 'DELETE',
  })
}

export async function listarCursos(offset = 0, limit = 100) {
  const resposta = await requisitar(
    'academico',
    `/cursos/?offset=${offset}&limit=${limit}`
  )
  return resposta?.cursos || []
}
