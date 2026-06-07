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

async function loadConfig() {
  try {
    const [row] = await db
      .select({ systemPrompt: llmConfig.systemPrompt, numVerbos: llmConfig.numVerbos })
      .from(llmConfig)
      .where(eq(llmConfig.id, 'default'))
      .limit(1)
    return {
      systemPrompt: row?.systemPrompt ?? DEFAULT_SYSTEM_PROMPT,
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
        { error: 'Descrição é obrigatória e deve ter ao menos 10 caracteres', verbos: [] },
        { status: 400 }
      )
    }

    const { systemPrompt, numVerbos } = await loadConfig()

    // Inject the actual verb count into the prompt template.
    const resolvedPrompt = systemPrompt.replace(/\{NUM_VERBOS\}/g, String(numVerbos))

    const { object } = await generateObject({
      model: 'openai/gpt-5-mini',
      schema: verbSchema,
      system: resolvedPrompt,
      prompt: `Analise a seguinte descrição de serviço comunitário e mapeie os verbos/ações relevantes com sua classificação modal:\n\n"${descricao}"`,
    })

    const verbos = (object.verbos || []).map((v) => ({
      verbo: v.infinitivo.toLowerCase().trim(),
      infinitivo: v.infinitivo.toLowerCase().trim(),
      tipo: v.tipo,
      forca: v.forca,
    }))

    return Response.json({ verbos, confianca: verbos.length > 0 ? 90 : 0 })
  } catch (error) {
    console.error('[v0] Erro na extração de verbos:', error)
    return Response.json(
      { error: 'Erro ao processar extração', verbos: [] },
      { status: 500 }
    )
  }
}
