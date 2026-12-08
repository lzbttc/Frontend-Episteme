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

export async function criarAluno({
  matricula_id,
  nome,
  curso_id,
  ativo = true,
}) {
  const corpo = {
    curso_id: curso_id.trim(),
    ativo: Boolean(ativo),
  }
  if (matricula_id && matricula_id.trim()) {
    corpo.matricula_id = matricula_id.trim()
  }
  if (nome && nome.trim()) {
    corpo.nome = nome.trim()
  }
  return requisitar('turma', '/alunos/', {
    metodo: 'POST',
    corpo,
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

export async function enriquecerNomesAlunos(alunos) {
  if (!Array.isArray(alunos) || alunos.length === 0) return []
  const cache = new Map()
  return Promise.all(
    alunos.map(async (aluno) => {
      if (aluno.nome || !aluno.usuario_id) return aluno
      if (!cache.has(aluno.usuario_id)) {
        cache.set(
          aluno.usuario_id,
          requisitar('identidade', `/usuarios/${aluno.usuario_id}`).catch(
            () => null
          )
        )
      }
      const usuario = await cache.get(aluno.usuario_id)
      return {
        ...aluno,
        nome: usuario?.nome || aluno.nome || null,
        email: usuario?.email || aluno.email || null,
      }
    })
  )
}

export async function listarCursos(offset = 0, limit = 100) {
  const resposta = await requisitar(
    'academico',
    `/cursos/?offset=${offset}&limit=${limit}`
  )
  return resposta?.cursos || []
}

export async function criarCurso(payload) {
  return requisitar('academico', '/cursos/', {
    metodo: 'POST',
    corpo: payload,
  })
}

export async function atualizarCurso(cursoId, payload) {
  return requisitar('academico', `/cursos/${cursoId}`, {
    metodo: 'PUT',
    corpo: payload,
  })
}

export async function excluirCurso(cursoId) {
  return requisitar('academico', `/cursos/${cursoId}`, {
    metodo: 'DELETE',
  })
}
