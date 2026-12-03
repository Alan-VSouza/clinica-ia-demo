// Ligação opcional com o Google Agenda (via Apps Script, ver integracao/agenda-google.gs).
// Com AGENDA_URL e AGENDA_TOKEN no Vercel: os horários ocupados vêm da agenda real, cada consulta
// vira um evento e o Apps Script avisa a recepção no WhatsApp. Sem elas, a demo funciona como antes.

export type Contexto = { canal: 'site' | 'whatsapp'; contato?: string }

const url = () => process.env.AGENDA_URL || ''
const token = () => process.env.AGENDA_TOKEN || ''
export const agendaLigada = () => !!url() && !!token()

async function chamar(corpo: Record<string, unknown>, ms = 8000): Promise<any | null> {
  if (!agendaLigada()) return null
  try {
    // text/plain evita a checagem extra do Google; o Apps Script responde com um redirect que o fetch segue
    const r = await fetch(url(), {
      method: 'POST',
      headers: { 'content-type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ token: token(), ...corpo }),
      redirect: 'follow',
      signal: AbortSignal.timeout(ms),
    })
    const dados = await r.json()
    if (!dados?.ok) console.log('AGENDA_RECUSOU ' + JSON.stringify(dados).slice(0, 200))
    return dados
  } catch (e) {
    console.log('AGENDA_FALHOU ' + String(e).slice(0, 200))
    return null
  }
}

// Guarda os ocupados por 30 s para não consultar a agenda a cada mensagem.
let cache: { ate: number; lista: string[] } | null = null
export async function ocupadosDaAgenda(): Promise<string[]> {
  if (!agendaLigada()) return []
  if (cache && cache.ate > Date.now()) return cache.lista
  const dados = await chamar({ acao: 'ocupados' })
  const lista = Array.isArray(dados?.ocupados) ? dados.ocupados.filter((s: unknown) => typeof s === 'string') : []
  if (dados?.ok) cache = { ate: Date.now() + 30_000, lista }
  return lista
}

// 'ok' = entrou na agenda; 'ocupado' = alguém marcou antes; 'falhou' = agenda fora do ar (a consulta segue registrada na demo)
export async function marcarNaAgenda(a: { protocolo: string; servico: string; data: string; hora: string; nome: string; duracao: number }, ctx: Contexto): Promise<'ok' | 'ocupado' | 'falhou'> {
  const dados = await chamar({ acao: 'agendar', ...a, canal: ctx.canal, contato: ctx.contato })
  if (dados?.ok) {
    cache?.lista.push(`${a.data} ${a.hora}`)
    return 'ok'
  }
  return dados?.erro === 'ocupado' ? 'ocupado' : 'falhou'
}

export async function avisarTransferencia(motivo: string, resumo: string, ctx: Contexto) {
  await chamar({ acao: 'transferencia', motivo, resumo, canal: ctx.canal, contato: ctx.contato })
}
