// GPBRV Service Evaluator Types

export interface User {
  id: string
  nome: string
  email: string
  organizacao?: string
  createdAt: string
}

export interface ServiceProposal {
  id: string
  userId: string
  nome: string
  descricao: string
  publicoAlvo: string
  createdAt: string
}

export interface VerbAnalysis {
  verbo: string
  infinitivo: string
  tipo: 'deontico' | 'epistemico' | 'dinamico'
  forca: 'forte' | 'fraco'
}

// Semantic analysis (backend-only, invisible to users)
export interface VerbSemantico {
  infinitivo: string
  tipo: 'deontico' | 'epistemico' | 'dinamico'
  forca: 'forte' | 'fraco'
  categoria: 'provisao' | 'suporte' | 'cultura' | 'regulacao'
  // Semantic details
  explicito: boolean // true if verb appears literally in text
  objeto?: string // what the verb acts upon
  resultado?: string // expected outcome
  evidencia?: string // text snippet supporting classification
}

export interface AnaliseSemantica {
  verbosExplicitos: VerbSemantico[]
  verbosImplicitos: VerbSemantico[]
  categoriasIdentificadas: {
    provisao?: { verbos: string[]; confianca: number }
    suporte?: { verbos: string[]; confianca: number }
    cultura?: { verbos: string[]; confianca: number }
    regulacao?: { verbos: string[]; confianca: number }
  }
  ambiguidadeDetectada: boolean
  observacoes?: string
}

export interface ModalSignature {
  deontico: { forte: number; fraco: number }
  epistemico: { forte: number; fraco: number }
  dinamico: { forte: number; fraco: number }
}

export interface CategoryScores {
  provisao: number
  suporte: number
  cultura: number
  regulacao: number
  hibrido: string[] // Categories with confidence < 10
}

export interface EvaluationResult {
  id: string
  proposalId: string
  verbos: VerbAnalysis[]
  assinaturaModal: ModalSignature
  scores: CategoryScores
  categoriaPrincipal: string
  alertaGovernanca: string | null
  createdAt: string
}

// Modal verb dictionaries
export const VERBOS_DEONTICOS_FORTES = [
  'dever', 'obrigar', 'exigir', 'impor', 'determinar', 'ordenar', 'mandar'
]

export const VERBOS_DEONTICOS_FRACOS = [
  'poder', 'permitir', 'autorizar', 'facultar', 'deixar', 'consentir'
]

export const VERBOS_EPISTEMICOS_FORTES = [
  'saber', 'conhecer', 'compreender', 'entender', 'reconhecer', 'constatar'
]

export const VERBOS_EPISTEMICOS_FRACOS = [
  'acreditar', 'supor', 'imaginar', 'presumir', 'estimar', 'julgar', 'pensar'
]

export const VERBOS_DINAMICOS_FORTES = [
  'realizar', 'executar', 'implementar', 'construir', 'criar', 'produzir', 'fazer'
]

export const VERBOS_DINAMICOS_FRACOS = [
  'tentar', 'buscar', 'procurar', 'esperar', 'desejar', 'querer', 'pretender'
]

// Category calculation formulas
export function calcularScores(assinatura: ModalSignature): CategoryScores {
  const { deontico, epistemico, dinamico } = assinatura
  
  // Provisão = (Din_forte × 3) + (Din_fraco × 1) − (Deo_forte × 0.5)
  const provisao = (dinamico.forte * 3) + (dinamico.fraco * 1) - (deontico.forte * 0.5)
  
  // Suporte = (Epi_forte × 2) + (Epi_fraco × 1) + (Din_fraco × 0.5)
  const suporte = (epistemico.forte * 2) + (epistemico.fraco * 1) + (dinamico.fraco * 0.5)
  
  // Cultura = (Epi_forte × 2) + (Epi_fraco × 1.5) + (Deo_fraco × 0.5)
  const cultura = (epistemico.forte * 2) + (epistemico.fraco * 1.5) + (deontico.fraco * 0.5)
  
  // Regulação = (Deo_forte × 3) + (Deo_fraco × 1) + (Epi_forte × 0.5)
  const regulacao = (deontico.forte * 3) + (deontico.fraco * 1) + (epistemico.forte * 0.5)

  // Identify hybrid categories (confidence < 10 points difference from max)
  const scores = { provisao, suporte, cultura, regulacao }
  const maxScore = Math.max(provisao, suporte, cultura, regulacao)
  const hibrido: string[] = []
  
  Object.entries(scores).forEach(([key, value]) => {
    if (maxScore - value < 10 && value !== maxScore) {
      hibrido.push(key)
    }
  })

  return {
    provisao: Math.round(provisao * 10) / 10,
    suporte: Math.round(suporte * 10) / 10,
    cultura: Math.round(cultura * 10) / 10,
    regulacao: Math.round(regulacao * 10) / 10,
    hibrido
  }
}

export function identificarCategoriaPrincipal(scores: CategoryScores): string {
  const { provisao, suporte, cultura, regulacao } = scores
  const max = Math.max(provisao, suporte, cultura, regulacao)
  
  if (provisao === max) return 'Provisão'
  if (suporte === max) return 'Suporte'
  if (cultura === max) return 'Cultura'
  return 'Regulação'
}

export function gerarAlertaGovernanca(scores: CategoryScores): string | null {
  const { hibrido } = scores
  if (hibrido.length > 0) {
    return `Atenção: Esta proposta apresenta características híbridas com ${hibrido.join(', ')}. Recomenda-se análise adicional de governança antes da implementação.`
  }
  return null
}
