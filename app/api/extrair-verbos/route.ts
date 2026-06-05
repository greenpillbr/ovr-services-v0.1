import { generateText, Output } from 'ai'
import { z } from 'zod'

export async function POST(req: Request) {
  const { descricao } = await req.json()

  if (!descricao || typeof descricao !== 'string') {
    return Response.json(
      { error: 'Descrição é obrigatória' },
      { status: 400 }
    )
  }

  const result = await generateText({
    model: 'openai/gpt-4o-mini',
    system: `Você é um especialista em análise linguística e em avaliação de serviços públicos. 
Sua tarefa é extrair verbos da descrição de um serviço comunitário em português.

Retorne APENAS verbos no infinitivo (ex: "fazer", "oferecer", "auxiliar", "coordenar").
Se um verbo aparece em várias conjugações, retorne apenas uma vez no infinitivo.
Foque em verbos que indicam ações concretas relacionadas ao serviço descrito.

Importante: retorne como um objeto JSON com a estrutura especificada.`,
    prompt: `Extraia os verbos da seguinte descrição de serviço:

"${descricao}"

Retorne APENAS os verbos relevantes em formato JSON.`,
    output: Output.object({
      schema: z.object({
        verbos: z.array(z.string()).describe('Lista de verbos extraídos em infinitivo'),
        confianca: z.number().describe('Confiança da extração de 0 a 100')
      })
    })
  })

  return Response.json(result.object)
}
