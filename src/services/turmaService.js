import { ErroApi, baixarArquivo, requisitar } from './apiClient'
import { obterDisciplina } from './disciplinaService'

const METRICAS_PADRAO = { average: 0, attendance: 0 }
const PADRAO_LINK = /^(https?:\/\/|www\.)/i

const TIPO_MATERIAL = {
  video: 'video',
  link: 'link',
  arquivo: 'file',
}

const SITUACAO_ATIVIDADE = {
  concluida: 'completed',
  pendente: 'pending',
  vencida: 'pending',
}

function formatarData(data) {
  return new Date(`${data}T00:00:00`).toLocaleDateString('pt-BR')
}

function mapearAviso(aviso) {
  return {
    id: aviso.id,
    author: aviso.autor,
    date: formatarData(aviso.data),
    title: aviso.titulo,
    message: aviso.mensagem,
  }
}

function mapearDocumento(documento, indice) {
  const link = PADRAO_LINK.test(documento)
  return {
    id: `documento-${indice}`,
    title: documento,
    description: link ? 'Link da turma' : 'Documento da turma',
    type: link ? 'link' : 'document',
  }
}

function nomeDoProfessor(professor) {
  if (!professor) {
    return ''
  }
  return professor.nome || `Matrícula ${professor.matricula_id}`
}

function disciplinaDaTurma(id, turmaApi) {
  const professor = turmaApi.professor
  return {
    id,
    code: turmaApi.codigo ?? '',
    name: turmaApi.materia,
    turma: turmaApi.periodo_letivo ? `Turma ${turmaApi.periodo_letivo}` : '',
    semester: turmaApi.periodo_letivo ?? '',
    professor: nomeDoProfessor(professor),
    department: turmaApi.departamento ?? '',
    campus: '',
    location: '',
    scheduleDays: '',
    scheduleHours: '',
    schedule: '',
    room: '',
    status: 'em-andamento',
    route: 'turma-virtual',
  }
}

function mapearMaterial(material) {
  return {
    id: material.id,
    title: material.titulo,
    description: material.descricao,
    type: TIPO_MATERIAL[material.tipo] || 'file',
  }
}

function mapearModulo(modulo) {
  const materiais = [...(modulo.materiais || [])].sort(
    (a, b) => (a.ordem ?? 0) - (b.ordem ?? 0)
  )
  return {
    id: modulo.id,
    title: modulo.titulo,
    ordem: modulo.ordem ?? 0,
    status: modulo.status ?? 'pending',
    items: materiais.map(mapearMaterial),
  }
}

function mapearAtividade(atividade) {
  return {
    id: atividade.id,
    type: atividade.tipo,
    category: atividade.categoria,
    points: atividade.pontos ?? null,
    title: atividade.titulo,
    dueAt: atividade.prazo,
    details: atividade.descricao || null,
    status: SITUACAO_ATIVIDADE[atividade.situacao] || 'pending',
    action: 'Abrir',
  }
}

function mapearMetricas(desempenho) {
  if (!desempenho) {
    return METRICAS_PADRAO
  }
  return {
    average: Number(desempenho.media ?? 0),
    attendance: Math.round(Number(desempenho.frequencia ?? 0)),
  }
}

async function obterModulos(id) {
  try {
    const resposta = await requisitar('turma', `/turmas/${id}/modulos`)
    const modulos = [...(resposta.modulos || [])].sort(
      (a, b) => (a.ordem ?? 0) - (b.ordem ?? 0)
    )
    return modulos.map(mapearModulo)
  } catch (err) {
    if (err instanceof ErroApi && err.status === 404) {
      return []
    }
    throw err
  }
}

async function obterAtividades(id) {
  try {
    const resposta = await requisitar('turma', `/turmas/${id}/atividades`)
    return (resposta.atividades || []).map(mapearAtividade)
  } catch (err) {
    if (err instanceof ErroApi && err.status === 404) {
      return []
    }
    throw err
  }
}

async function obterDesempenho(id) {
  try {
    return await requisitar('turma', `/alunos/me/turmas/${id}/desempenho`)
  } catch (err) {
    if (err instanceof ErroApi && err.status === 404) {
      return null
    }
    throw err
  }
}

export async function obterTurma(id, { ehDocente = false } = {}) {
  if (!id) return null
  let turmaApi
  try {
    turmaApi = await requisitar('turma', `/turmas/${id}`)
  } catch (err) {
    if (err instanceof ErroApi && err.status === 404) {
      return null
    }
    throw err
  }

  const [discipline, modules, activities, desempenho] = await Promise.all([
    ehDocente ? Promise.resolve(null) : obterDisciplina(id),
    obterModulos(id),
    obterAtividades(id),
    ehDocente ? Promise.resolve(null) : obterDesempenho(id),
  ])

  return {
    id,
    discipline: discipline || disciplinaDaTurma(id, turmaApi),
    metrics: mapearMetricas(desempenho),
    modules,
    activities,
    notices: (turmaApi.avisos || []).map(mapearAviso),
    resources: (turmaApi.documentos || []).map(mapearDocumento),
  }
}

export async function registrarAcessoMaterial(id) {
  return requisitar('turma', `/materiais/${id}/acesso`, { metodo: 'POST' })
}

export async function baixarMaterial(id) {
  return baixarArquivo('turma', `/materiais/${id}/arquivo`)
}

export async function enviarEntregaAtividade(id, arquivo = null) {
  if (arquivo) {
    const formulario = new FormData()
    formulario.append('arquivo', arquivo)
    return requisitar('turma', `/atividades/${id}/entrega`, {
      metodo: 'POST',
      formulario,
    })
  }
  return requisitar('turma', `/atividades/${id}/entrega`, { metodo: 'POST' })
}

export async function criarAtividade(turmaId, payload) {
  return requisitar('turma', `/turmas/${turmaId}/atividades`, {
    metodo: 'POST',
    corpo: payload,
  })
}

export async function criarModulo(turmaId, payload) {
  return requisitar('turma', `/turmas/${turmaId}/modulos`, {
    metodo: 'POST',
    corpo: payload,
  })
}

export async function criarMaterial(moduloId, payload) {
  return requisitar('turma', `/modulos/${moduloId}/materiais`, {
    metodo: 'POST',
    corpo: payload,
  })
}

export async function criarAvisoTurma(turmaId, payload) {
  return requisitar('turma', `/turmas/${turmaId}/avisos`, {
    metodo: 'POST',
    corpo: payload,
  })
}

export async function listarAvaliacoesTurma(turmaId) {
  try {
    const res = await requisitar('turma', `/turmas/${turmaId}/avaliacoes`)
    return {
      avaliacoes: res?.avaliacoes || [],
      somaPesos: Number(res?.soma_pesos ?? 0),
    }
  } catch (err) {
    if (err instanceof ErroApi && err.status === 404) {
      return { avaliacoes: [], somaPesos: 0 }
    }
    throw err
  }
}

export async function criarAvaliacaoTurma(turmaId, payload) {
  return requisitar('turma', `/turmas/${turmaId}/avaliacoes`, {
    metodo: 'POST',
    corpo: payload,
  })
}

export async function lancarNotaAvaliacao(avaliacaoId, alunoId, valor) {
  return requisitar('turma', `/avaliacoes/${avaliacaoId}/notas/${alunoId}`, {
    metodo: 'PUT',
    corpo: { valor: Number(valor) },
  })
}

export async function registrarChamadaTurma(turmaId, { data, presencas }) {
  return requisitar('turma', `/turmas/${turmaId}/chamadas`, {
    metodo: 'POST',
    corpo: { data, presencas },
  })
}

export async function listarProfessores(offset = 0, limit = 100) {
  const res = await requisitar(
    'turma',
    `/professores/?offset=${offset}&limit=${limit}`
  )
  return res?.professores || []
}

export async function enriquecerNomesProfessores(professores) {
  if (!Array.isArray(professores) || professores.length === 0) return []
  const cache = new Map()
  return Promise.all(
    professores.map(async (prof) => {
      if (prof.nome || !prof.usuario_id) return prof
      if (!cache.has(prof.usuario_id)) {
        cache.set(
          prof.usuario_id,
          requisitar('identidade', `/usuarios/${prof.usuario_id}`).catch(
            () => null
          )
        )
      }
      const usuario = await cache.get(prof.usuario_id)
      return {
        ...prof,
        nome: usuario?.nome || prof.nome || null,
      }
    })
  )
}

export async function criarProfessor(payload) {
  return requisitar('turma', '/professores/', {
    metodo: 'POST',
    corpo: payload,
  })
}

export async function atualizarProfessor(professorId, payload) {
  return requisitar('turma', `/professores/${professorId}`, {
    metodo: 'PUT',
    corpo: payload,
  })
}

export async function excluirProfessor(professorId) {
  return requisitar('turma', `/professores/${professorId}`, {
    metodo: 'DELETE',
  })
}

export async function listarTurmas(offset = 0, limit = 100) {
  const resposta = await requisitar(
    'turma',
    `/turmas/?offset=${offset}&limit=${limit}`
  )
  return resposta?.turmas || []
}

export async function obterTurmaDetalhe(turmaId) {
  return requisitar('turma', `/turmas/${turmaId}`)
}

export async function listarAlunosDaTurma(turmaId) {
  const resposta = await requisitar('turma', `/turmas/${turmaId}/alunos`)
  return Array.isArray(resposta) ? resposta : resposta?.alunos || []
}

export async function criarTurma(payload) {
  return requisitar('turma', '/turmas/', {
    metodo: 'POST',
    corpo: payload,
  })
}

export async function atualizarTurma(turmaId, payload) {
  return requisitar('turma', `/turmas/${turmaId}`, {
    metodo: 'PUT',
    corpo: payload,
  })
}

export async function enviarDocumentoArquivoTurma(turmaId, arquivo) {
  const formData = new FormData()
  formData.append('arquivo', arquivo)
  return requisitar('turma', `/turmas/${turmaId}/documentos/arquivo`, {
    metodo: 'POST',
    formData,
  })
}

export async function excluirTurma(turmaId) {
  return requisitar('turma', `/turmas/${turmaId}`, {
    metodo: 'DELETE',
  })
}
