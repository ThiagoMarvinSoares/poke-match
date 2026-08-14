import { match } from '@/lib/match/engine'
import { getPool } from '@/lib/match/pool'
import { isComplete, type Answers } from '@/lib/match/quiz'

/**
 * Calcula o Pokémon inicial.
 *
 * O cálculo mora no servidor porque depende do dataset inteiro (~700 KB) já
 * projetado no espaço de traços — mandar isso para o browser só para rodar uma
 * distância euclidiana seria desperdício. O cliente manda as respostas e recebe
 * de volta o parceiro com o detalhamento.
 */
export async function POST(request: Request) {
  let body: { answers?: Answers; name?: string; region?: number | null }

  try {
    body = await request.json()
  } catch {
    return Response.json({ error: 'JSON inválido.' }, { status: 400 })
  }

  const answers = body.answers
  if (!answers || typeof answers !== 'object' || !isComplete(answers)) {
    return Response.json(
      { error: 'Responda todas as perguntas antes de continuar.' },
      { status: 400 },
    )
  }

  const name = typeof body.name === 'string' ? body.name.slice(0, 40) : ''
  const region =
    typeof body.region === 'number' && body.region >= 1 && body.region <= 9
      ? body.region
      : null

  const result = match(getPool(), answers, { name, region })

  return Response.json(result)
}
