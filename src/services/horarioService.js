import { ErroApi, requisitar } from './apiClient'

export async function obterCadastroAlunoPorUsuario(usuarioId) {
  if (!usuarioId) return null
  try {
    return await requisitar('turma', `/alunos/usuario_id/${usuarioId}`)
  } catch (err) {
    if (err instanceof ErroApi && err.status === 404) {
      return null
    }
    throw err
  }
}

export async function obterHorariosAluno(alunoId) {
  if (!alunoId) return []
  try {
    const resposta = await requisitar('turma', `/horarios/aluno/${alunoId}`)
    return resposta?.horarios || []
  } catch (err) {
    if (err instanceof ErroApi && err.status === 404) {
      return []
    }
    throw err
  }
}

export async function obterHorariosProfessor(professorId) {
  if (!professorId) return []
  try {
    const resposta = await requisitar(
      'turma',
      `/horarios/professor/${professorId}`
    )
    return resposta?.horarios || []
  } catch (err) {
    if (err instanceof ErroApi && err.status === 404) {
      return []
    }
    throw err
  }
}

export async function obterProximasAulas(limite = 5) {
  try {
    const resposta = await requisitar(
      'academico',
      `/alunos/me/proximas-aulas?limite=${limite}`
    )
    return resposta?.aulas || []
  } catch (err) {
    if (err instanceof ErroApi && err.status === 404) {
      return []
    }
    throw err
  }
}

/**
 * Descobre o vínculo de professor para usuários não-admin consultando as turmas públicas.
 */
export async function descobrirProfessorPorUsuario(usuarioId) {
  if (!usuarioId) return null
  try {
    const resposta = await requisitar('turma', '/turmas/?offset=0&limit=100')
    const turmas = resposta?.turmas || []
    const turmaComDocente = turmas.find(
      (t) => t.professor && t.professor.usuario_id === usuarioId
    )
    return turmaComDocente?.professor || null
  } catch (err) {
    if (err instanceof ErroApi && err.status === 404) {
      return null
    }
    throw err
  }
}

export async function listarProfessoresAdmin() {
  const resposta = await requisitar('turma', '/professores/?offset=0&limit=100')
  return resposta?.professores || []
}

export async function listarAlunosAdmin() {
  const resposta = await requisitar('turma', '/alunos/?offset=0&limit=100')
  return resposta?.alunos || []
}
