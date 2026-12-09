// Clara + Google Agenda + aviso no WhatsApp
// Cole este arquivo inteiro em https://script.google.com (Novo projeto), preencha as duas linhas abaixo,
// rode a função "configurar" uma vez e publique como App da Web. Passo a passo em integracao/COMO-LIGAR.md.

// Seu WhatsApp com DDI e DDD, só números (ex.: 5516999999999). Recebe os avisos de agendamento.
const MEU_WHATSAPP = ''
// Chave que o CallMeBot manda no seu WhatsApp quando você ativa o serviço. Sem ela, não há aviso no WhatsApp
// (a consulta entra na agenda do mesmo jeito e você recebe um e-mail).
const CALLMEBOT_APIKEY = ''

// Opcional: código de acesso combinado com o Vercel (AGENDA_TOKEN). Vazio = configurar() gera um.
const TOKEN_FIXO = ''

const NOME_AGENDA = 'Clínica Sorriso Claro (demo)'
const FUSO = 'America/Sao_Paulo'

// ---------- rode uma vez pelo editor ----------
function configurar() {
  const p = PropertiesService.getScriptProperties()
  let agenda = p.getProperty('AGENDA_ID') ? CalendarApp.getCalendarById(p.getProperty('AGENDA_ID')) : null
  if (!agenda) {
    agenda = CalendarApp.getCalendarsByName(NOME_AGENDA)[0] || CalendarApp.createCalendar(NOME_AGENDA, { color: CalendarApp.Color.TEAL })
    p.setProperty('AGENDA_ID', agenda.getId())
  }
  if (TOKEN_FIXO) p.setProperty('TOKEN', TOKEN_FIXO)
  else if (!p.getProperty('TOKEN')) p.setProperty('TOKEN', Utilities.getUuid().replace(/-/g, ''))
  const whats = avisar('✅ Clara ligada ao WhatsApp. Os agendamentos vão chegar aqui.')
  console.log('Agenda: ' + NOME_AGENDA)
  console.log('WhatsApp: ' + (whats ? 'mensagem de teste enviada' : 'não configurado (preencha MEU_WHATSAPP e CALLMEBOT_APIKEY)'))
  console.log('AGENDA_TOKEN (copie para o Vercel): ' + p.getProperty('TOKEN'))
}

// ---------- chamado pelo servidor da Clara ----------
function doPost(e) {
  const p = PropertiesService.getScriptProperties()
  let b
  try {
    b = JSON.parse(e.postData.contents)
  } catch (_) {
    return saida({ ok: false, erro: 'json' })
  }
  if (!b || !p.getProperty('TOKEN') || b.token !== p.getProperty('TOKEN')) return saida({ ok: false, erro: 'token' })
  const agenda = CalendarApp.getCalendarById(p.getProperty('AGENDA_ID'))
  if (!agenda) return saida({ ok: false, erro: 'rode configurar() de novo' })

  if (b.acao === 'ocupados') {
    const ini = new Date()
    const fim = new Date(ini.getTime() + 11 * 864e5)
    const lista = []
    agenda.getEvents(ini, fim).forEach(function (ev) {
      if (ev.isAllDayEvent()) return
      let t = new Date(ev.getStartTime().getTime())
      t.setMinutes(0, 0, 0)
      while (t < ev.getEndTime()) {
        lista.push(Utilities.formatDate(t, FUSO, 'yyyy-MM-dd HH:mm'))
        t = new Date(t.getTime() + 36e5)
      }
    })
    return saida({ ok: true, ocupados: lista })
  }

  if (b.acao === 'agendar') {
    const trava = LockService.getScriptLock()
    trava.waitLock(10000)
    try {
      const ini = Utilities.parseDate(b.data + ' ' + b.hora, FUSO, 'yyyy-MM-dd HH:mm')
      const fim = new Date(ini.getTime() + (Number(b.duracao) || 60) * 6e4)
      if (agenda.getEvents(ini, fim).some(function (ev) { return !ev.isAllDayEvent() })) return saida({ ok: false, erro: 'ocupado' })
      const contato = b.contato ? '\nWhatsApp: +' + b.contato : ''
      const desc = 'Marcado pela Clara (' + (b.canal === 'whatsapp' ? 'WhatsApp' : 'chat do site') + ')\nPaciente: ' + b.nome + contato + '\nProtocolo: ' + b.protocolo
      const ev = agenda.createEvent(b.servico + ' · ' + b.nome, ini, fim, { description: desc })
      ev.addPopupReminder(60)
      const quando = Utilities.formatDate(ini, FUSO, 'dd/MM') + ' às ' + b.hora
      const texto = '📅 *Novo agendamento pela Clara*\n' + b.servico + '\n' + quando + '\nPaciente: ' + b.nome + contato + '\nProtocolo: ' + b.protocolo
      if (!avisar(texto)) emailParaMim('Novo agendamento: ' + b.nome + ', ' + quando, texto)
      return saida({ ok: true })
    } finally {
      trava.releaseLock()
    }
  }

  if (b.acao === 'transferencia') {
    const contato = b.contato ? '\nWhatsApp: +' + b.contato : ''
    const texto = '🙋 *Paciente pediu a recepção*\nMotivo: ' + b.motivo + '\nResumo: ' + b.resumo + contato
    if (!avisar(texto)) emailParaMim('Paciente pediu a recepção', texto)
    return saida({ ok: true })
  }

  return saida({ ok: false, erro: 'acao' })
}

function avisar(texto) {
  const numero = String(MEU_WHATSAPP).replace(/\D/g, '')
  if (!numero || !CALLMEBOT_APIKEY) return false
  const url = 'https://api.callmebot.com/whatsapp.php?phone=' + numero + '&text=' + encodeURIComponent(texto) + '&apikey=' + encodeURIComponent(CALLMEBOT_APIKEY)
  const r = UrlFetchApp.fetch(url, { muteHttpExceptions: true })
  return r.getResponseCode() < 300
}

function emailParaMim(assunto, texto) {
  MailApp.sendEmail(Session.getEffectiveUser().getEmail(), assunto, texto.replace(/\*/g, ''))
}

function saida(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON)
}
