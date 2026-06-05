import { generateText } from 'ai'

export async function POST(req: Request) {
  try {
    const { descricao } = await req.json()

    if (!descricao || typeof descricao !== 'string') {
      return Response.json(
        { error: 'Descrição é obrigatória', verbos: [] },
        { status: 400 }
      )
    }

    const result = await generateText({
      model: 'openai/gpt-5-mini',
      system: `Você é um especialista em análise linguística e em avaliação de serviços públicos. 
Sua tarefa é extrair verbos da descrição de um serviço comunitário em português.

Retorne APENAS verbos no infinitivo (ex: "fazer", "oferecer", "auxiliar", "coordenar").
Se um verbo aparece em várias conjugações, retorne apenas uma vez no infinitivo.
Foque em verbos que indicam ações concretas relacionadas ao serviço descrito.

IMPORTANTE: Responda APENAS com um array JSON de strings, sem nenhum texto adicional.
Exemplo: ["oferecer", "capacitar", "gerar"]`,
      prompt: `Extraia os verbos da seguinte descrição de serviço e retorne APENAS um array JSON:

"${descricao}"`
    })

    // Parse the response - it should be a JSON array
    const text = result.text.trim()
    let verbos: string[] = []
    
    try {
      // Try to parse directly
      const parsed = JSON.parse(text)
      if (Array.isArray(parsed)) {
        verbos = parsed.filter((v): v is string => typeof v === 'string')
      } else if (parsed.verbos && Array.isArray(parsed.verbos)) {
        verbos = parsed.verbos.filter((v: unknown): v is string => typeof v === 'string')
      }
    } catch {
      // If JSON parsing fails, try to extract from text
      const match = text.match(/\[[\s\S]*?\]/)
      if (match) {
        try {
          verbos = JSON.parse(match[0])
        } catch {
          verbos = []
        }
      }
    }

    return Response.json({ verbos, confianca: verbos.length > 0 ? 85 : 0 })
  } catch (error) {
    console.error('Erro na extração de verbos:', error)
    return Response.json(
      { error: 'Erro ao processar extração', verbos: [] },
      { status: 500 }
    )
  }
}
