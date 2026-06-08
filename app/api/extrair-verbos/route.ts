import { generateObject } from 'ai'
import { z } from 'zod'
import { db } from '@/lib/db'
import { llmConfig } from '@/lib/db/schema'
import { eq } from 'drizzle-orm'

const DEFAULT_SYSTEM_PROMPT = `Você é um especialista em análise linguística modal e em avaliação de serviços comunitários da GPBRV.

Sua tarefa é analisar a descrição de um serviço e mapear TODAS as AÇÕES e VERBOS relevantes, classificando cada um segundo a teoria da modalidade:

1. DEÔNTICO (obrigação, permissão, dever): ações que impõem, obrigam, autorizam ou permitem.
   - Forte: dever, obrigar, exigir, impor, determinar, ordenar, garantir, assegurar.
   - Fraco: poder, permitir, autorizar, facultar, deixar, consentir.

2. EPISTÊMICO (conhecimento, crença, avaliação): ações ligadas a saber, compreender, avaliar, ensinar conhecimento.
   - Forte: saber, conhecer, compreender, ensinar, capacitar, formar, demonstrar.
   - Fraco: acreditar, supor, imaginar, estimar, introduzir, apresentar, sensibilizar.

3. DINÂMICO (capacidade, ação concreta): ações de realização, produção, execução prática.
   - Forte: realizar, executar, implementar, construir, criar, produzir, oferecer, desenvolver.
   - Fraco: tentar, buscar, procurar, apoiar, auxiliar, participar, colaborar.

REGRAS IMPORTANTES:
- Extraia verbos EXPLÍCITOS (já presentes no texto) E IMPLÍCITOS (a ação descrita, mesmo que escrita como substantivo). Ex.: "10 sessões de capacitação" → "capacitar"; "introdução a IA" → "introduzir"; "conteúdo sobre ferramentas digitais" → "ensinar".
- Sempre converta para o infinitivo, em minúsculas.
- Não repita verbos.
- Mapeie o máximo de ações relevantes possível (idealmente 4 a {NUM_VERBOS} verbos), pois a análise depende de uma amostra rica.
- Classifique o tipo e a força conforme o SENTIDO da ação no contexto do serviço.`

const DEFAULT_NUM_VERBOS = 12

const verbSchema = z.object({
  verbos: z.array(
    z.object({
      infinitivo: z.string().describe('O verbo no infinitivo, em minúsculas'),
      tipo: z
        .enum(['deontico', 'epistemico', 'dinamico'])
        .describe(
          'deontico = obrigação/permissão/dever; epistemico = conhecimento/crença/avaliação; dinamico = capacidade/ação concreta'
        ),
      forca: z
        .enum(['forte', 'fraco'])
        .describe('forte = modalidade impositiva/categórica; fraco = modalidade facultativa/tentativa'),
    })
  ),
})

// Semantic analysis schema (backend-only, for admin review)
const analiseSemanticaSchema = z.object({
  verbosExplicitos: z.array(
    z.object({
      infinitivo: z.string(),
      tipo: z.enum(['deontico', 'epistemico', 'dinamico']),
      forca: z.enum(['forte', 'fraco']),
      categoria: z.enum(['provisao', 'suporte', 'cultura', 'regulacao']),
      explicito: z.literal(true),
      objeto: z.string().optional(),
      resultado: z.string().optional(),
      evidencia: z.string().optional(),
    })
  ),
  verbosImplicitos: z.array(
    z.object({
      infinitivo: z.string(),
      tipo: z.enum(['deontico', 'epistemico', 'dinamico']),
      forca: z.enum(['forte', 'fraco']),
      categoria: z.enum(['provisao', 'suporte', 'cultura', 'regulacao']),
      explicito: z.literal(false),
      objeto: z.string().optional(),
      resultado: z.string().optional(),
      evidencia: z.string().optional(),
    })
  ),
  categoriasIdentificadas: z.object({
    provisao: z.object({ verbos: z.array(z.string()), confianca: z.number() }).optional(),
    suporte: z.object({ verbos: z.array(z.string()), confianca: z.number() }).optional(),
    cultura: z.object({ verbos: z.array(z.string()), confianca: z.number() }).optional(),
    regulacao: z.object({ verbos: z.array(z.string()), confianca: z.number() }).optional(),
  }),
  ambiguidadeDetectada: z.boolean(),
  observacoes: z.string().optional(),
})

async function loadConfig() {
  try {
    const [row] = await db
      .select({
        systemPrompt: llmConfig.systemPrompt,
        numVerbos: llmConfig.numVerbos,
        docCanonica: llmConfig.docCanonica,
      })
      .from(llmConfig)
      .where(eq(llmConfig.id, 'default'))
      .limit(1)

    let resolvedBase = row?.systemPrompt ?? DEFAULT_SYSTEM_PROMPT

    // Append canonical documentation as a clearly delimited reference section
    // so the model uses it to improve classification accuracy
    if (row?.docCanonica?.trim()) {
      resolvedBase += `\n\n---\n# DOCUMENTAÇÃO CANÔNICA DE REFERÊNCIA\n\nUse o conteúdo abaixo como referência autoritativa para classificar tipos, forças e categorias funcionais dos verbos. Em caso de dúvida, priorize as definições desta documentação sobre inferências próprias.\n\n${row.docCanonica.trim()}\n---`
    }

    return {
      systemPrompt: resolvedBase,
      numVerbos: row?.numVerbos ?? DEFAULT_NUM_VERBOS,
    }
  } catch {
    return { systemPrompt: DEFAULT_SYSTEM_PROMPT, numVerbos: DEFAULT_NUM_VERBOS }
  }
}

export async function POST(req: Request) {
  try {
    const { descricao } = await req.json()

    if (!descricao || typeof descricao !== 'string' || descricao.trim().length < 10) {
      return Response.json(
        { error: 'Descrição é obrigatória e deve ter ao menos 10 caracteres', verbos: [], analiseSemantica: null, ambiguidadeNivel: 'low', requiresHumanReview: false },
        { status: 400 }
      )
    }

    const { systemPrompt, numVerbos } = await loadConfig()

    // Inject the actual verb count into the prompt template.
    const resolvedPrompt = systemPrompt.replace(/\{NUM_VERBOS\}/g, String(numVerbos))

    // Run both calls in parallel — semantic failure must never block verb extraction
    const [modalResult, semanticResult] = await Promise.allSettled([
      generateObject({
        model: 'openai/gpt-4o-mini',
        schema: verbSchema,
        system: resolvedPrompt,
        prompt: `Analise a seguinte descrição de serviço comunitário e mapeie os verbos/ações relevantes com sua classificação modal:\n\n"${descricao}"`,
      }),
      generateObject({
        model: 'openai/gpt-4o-mini',
        schema: analiseSemanticaSchema,
        system: `Você é um especialista em análise semântica e interpretação de verbos em contextos de políticas públicas.

Analise a descrição do serviço e identifique:
1. Verbos EXPLÍCITOS: ações literalmente mencionadas no texto.
2. Verbos IMPLÍCITOS: ações inferidas a partir de substantivos ou contexto (ex: "capacitação" → "capacitar").
3. Para cada verbo, determine a categoria funcional (provisão/suporte/cultura/regulação).
4. Extraia objeto (o quê), resultado (para quê) e evidência (trecho do texto).
5. Detecte se há ambiguidade (múltiplas categorias viáveis com scores próximos).`,
        prompt: `Descrição do serviço:\n\n"${descricao}"`,
      }),
    ])

    // Verb extraction is the critical path — surface error if it failed
    if (modalResult.status === 'rejected') {
      console.error('[v0] Falha na extração de verbos:', modalResult.reason)
      return Response.json(
        { error: 'Erro ao extrair verbos', verbos: [], analiseSemantica: null, ambiguidadeNivel: 'low', requiresHumanReview: false },
        { status: 500 }
      )
    }

    const verbos = (modalResult.value.object.verbos || []).map((v) => ({
      verbo: v.infinitivo.toLowerCase().trim(),
      infinitivo: v.infinitivo.toLowerCase().trim(),
      tipo: v.tipo,
      forca: v.forca,
    }))

    // Semantic analysis is optional — degrade gracefully if it failed
    let analiseSemantica = null
    let ambiguidadeNivel: 'low' | 'medium' | 'high' = 'low'
    let requiresHumanReview = false

    if (semanticResult.status === 'fulfilled') {
      const semanticObject = semanticResult.value.object
      const hasMultipleCategories =
        Object.values(semanticObject.categoriasIdentificadas || {}).filter(Boolean).length > 1
      ambiguidadeNivel = semanticObject.ambiguidadeDetectada
        ? hasMultipleCategories
          ? 'high'
          : 'medium'
        : 'low'
      requiresHumanReview = semanticObject.ambiguidadeDetectada || ambiguidadeNivel === 'high'
      analiseSemantica = semanticObject
    } else {
      console.error('[v0] Falha na análise semântica (degradando graciosamente):', semanticResult.reason)
    }

    return Response.json({
      verbos,
      confianca: verbos.length > 0 ? 90 : 0,
      analiseSemantica,
      ambiguidadeNivel,
      requiresHumanReview,
    })
  } catch (error) {
    console.error('[v0] Erro na extração de verbos:', error)
    return Response.json(
      { error: 'Erro ao processar extração', verbos: [], analiseSemantica: null, ambiguidadeNivel: 'low', requiresHumanReview: false },
      { status: 500 }
    )
  }
}
