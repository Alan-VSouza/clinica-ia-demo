# Como ligar a Clara ao Google Agenda (10 minutos)

Depois disso, cada consulta que a Clara marcar vira um evento numa agenda chamada
**"Clínica Sorriso Claro (demo)"** no seu Google Agenda, e você recebe um e-mail com nome, dia, hora e protocolo.
Os horários que você ocupar nessa agenda somem das opções da Clara.

## 1. Criar o script (no seu Chrome, logado na sua conta Google)

1. Abra https://script.google.com e clique em **Novo projeto**.
2. Apague o que estiver escrito e cole o conteúdo de `integracao/agenda-google.gs`.
3. Clique no disquete (**Salvar**).
4. No topo, ao lado de "Depurar", escolha a função **configurar** e clique em **Executar**.
5. O Google pede autorização: **Revisar permissões** → escolha sua conta → **Avançado** →
   **Acessar projeto (não seguro)** → **Permitir**. (O aviso aparece porque o script é seu e não passou por revisão do Google.)
6. Embaixo aparece o "Registro de execução". Copie o código que vem depois de **AGENDA_TOKEN**.

## 2. Publicar

1. Canto superior direito: **Implantar** → **Nova implantação**.
2. Na engrenagem, escolha **App da Web**.
3. Executar como: **Eu**. Quem pode acessar: **Qualquer pessoa**. (Só quem tem o token consegue usar.)
4. **Implantar** → copie o **URL do app da Web** (termina em `/exec`).

## 3. Colar no Vercel

1. https://vercel.com → projeto **clinica-ia-demo-alan** → **Settings** → **Environment Variables**.
2. Adicione duas variáveis (ambiente Production):
   - `AGENDA_URL` = o URL que termina em `/exec`
   - `AGENDA_TOKEN` = o código do passo 1
3. Salve e me avise: eu publico de novo o site para elas valerem.

## 4. Testar como dentista

1. No celular, abra https://clinica-ia-demo-alan.vercel.app e marque uma avaliação com a Clara.
2. Abra o app **Google Agenda**: a consulta aparece na agenda "Clínica Sorriso Claro (demo)".
3. Confira o e-mail "Novo agendamento: ...".
4. Crie você mesmo um evento nessa agenda (ex.: amanhã às 10h) e peça esse horário à Clara: ela diz que está ocupado.

## Aviso no WhatsApp (opcional, depois)

O script também manda o aviso no WhatsApp pelo CallMeBot (grátis, só para o seu próprio número).
Em 03/12/2026 o CallMeBot estava sem vagas para novos números. Quando abrir vaga:
mande "I allow callmebot to send me messages" para o número que aparecer em
https://www.callmebot.com/blog/free-api-whatsapp-messages/, preencha `MEU_WHATSAPP` e `CALLMEBOT_APIKEY`
no topo do script, salve e faça **Implantar → Gerenciar implantações → editar → Nova versão**.
Com o WhatsApp ligado, o e-mail deixa de ser enviado.

Para um cliente de verdade, o aviso no WhatsApp da recepção usa a API oficial da Meta (ver `WHATSAPP.md`).
