import { ErroApi, requisitar } from './apiClient'
import { listarDisciplinas } from './disciplinaService'

/**
 * Carrega o desempenho acadêmico do aluno autenticado organizado por disciplina.
 * Consome os endpoints reais de desempenho/frequência/avaliações.
 */
export async function obterDesempenhoPorDisciplina() {
  const disciplinas = await listarDisciplinas()
  if (!Array.isArray(disciplinas) || disciplinas.length === 0) {
    return []
  }

  const resultados = await Promise.all(
    disciplinas.map(async (disc) => {
      try {
        const desempenho = await requisitar(
          'turma',
          `/alunos/me/turmas/${disc.id}/desempenho`
        )
        return {
          id: disc.id,
          codigo: disc.code || disc.codigo || '',
          nome: disc.name || disc.materia || 'Disciplina',
          media: Number(desempenho?.media ?? 0),
          frequencia: Math.round(Number(desempenho?.frequencia ?? 0)),
          avaliacoes: Array.isArray(desempenho?.avaliacoes)
            ? desempenho.avaliacoes
            : [],
          situacao: desempenho?.situacao || 'Em andamento',
        }
      } catch (err) {
        if (err instanceof ErroApi && err.status === 404) {
          return {
            id: disc.id,
            codigo: disc.code || disc.codigo || '',
            nome: disc.name || disc.materia || 'Disciplina',
            media: null,
            frequencia: null,
            avaliacoes: [],
            situacao: 'Sem registros',
          }
        }
        throw err
      }
    })
  )

  return resultados
}
