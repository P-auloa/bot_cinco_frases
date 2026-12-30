import { gerarFrases } from "./ai";
import {
  enviarMensagemTelegram,
  formatarAjuda,
  formatarListaTemas,
  formatarMensagemFrases,
  interpretarComando,
  type TelegramUpdate,
} from "./telegram";
import { obterConfiguracaoDoDia, TEMAS } from "./temas";

export interface Env {
  TELEGRAM_BOT_TOKEN: string;
  TELEGRAM_CHAT_ID: string;
  GEMINI_API_KEY?: string;
  GROQ_API_KEY?: string;
}

const EXEMPLOS_TEMAS = TEMAS.slice(0, 8);

async function enviarTreino(
  env: Env,
  chatId: string | number,
  tema: string,
  foco: string,
  titulo?: string
): Promise<void> {
  const { frases, provedor } = await gerarFrases(env, tema, foco);
  const mensagem = formatarMensagemFrases({
    titulo,
    tema,
    foco,
    frases,
    provedor,
  });
  const enviado = await enviarMensagemTelegram(env, chatId, mensagem);
  console.log(`Treino processado (provedor: ${provedor}, enviado: ${enviado})`);
}

async function processarEnvioDiario(env: Env, data: Date): Promise<void> {
  try {
    const chatId = env.TELEGRAM_CHAT_ID?.trim();
    if (!chatId) {
      console.error("TELEGRAM_CHAT_ID não configurado para envio diário.");
      return;
    }

    const { tema, foco } = obterConfiguracaoDoDia(data);
    await enviarTreino(env, chatId, tema, foco);
  } catch (err) {
    const motivo = err instanceof Error ? err.name : "erro-desconhecido";
    console.error(`Erro no fluxo diário: ${motivo}`);
  }
}

async function processarComando(
  env: Env,
  chatId: string | number,
  texto?: string
): Promise<void> {
  try {
    const comando = interpretarComando(texto);
    console.log(`Processando comando: ${comando.tipo}`);
    const { tema, foco } = obterConfiguracaoDoDia(new Date());

    switch (comando.tipo) {
      case "hoje": {
        await enviarTreino(env, chatId, tema, foco);
        return;
      }
      case "tema": {
        await enviarTreino(
          env,
          chatId,
          comando.assunto,
          foco,
          "Treino de Manuscrita — Tema Personalizado"
        );
        return;
      }
      case "temas": {
        const mensagem = formatarListaTemas(tema, foco, EXEMPLOS_TEMAS);
        await enviarMensagemTelegram(env, chatId, mensagem);
        return;
      }
      case "ajuda": {
        await enviarMensagemTelegram(env, chatId, formatarAjuda());
        return;
      }
    }
  } catch (err) {
    const motivo = err instanceof Error ? err.name : "erro-desconhecido";
    console.error(`Erro ao processar comando: ${motivo}`);
  }
}

export default {
  async fetch(
    request: Request,
    env: Env,
    ctx: ExecutionContext
  ): Promise<Response> {
    if (request.method !== "POST") {
      return new Response("Bot ativo", { status: 200 });
    }

    let update: TelegramUpdate;
    try {
      update = (await request.json()) as TelegramUpdate;
    } catch {
      console.warn("Webhook ignorado: corpo JSON inválido.");
      return new Response("OK", { status: 200 });
    }

    const message = update?.message;
    if (message?.chat?.id === undefined || message?.chat?.id === null) {
      console.warn("Webhook ignorado: update sem message.chat.id.");
      return new Response("OK", { status: 200 });
    }

    const chatIdEsperado = env.TELEGRAM_CHAT_ID?.trim();
    if (!chatIdEsperado) {
      console.error("Webhook ignorado: TELEGRAM_CHAT_ID não configurado.");
      return new Response("OK", { status: 200 });
    }

    if (String(message.chat.id) !== chatIdEsperado) {
      console.warn(
        "Webhook ignorado: chat.id não corresponde ao TELEGRAM_CHAT_ID."
      );
      return new Response("OK", { status: 200 });
    }

    ctx.waitUntil(processarComando(env, message.chat.id, message.text));
    return new Response("OK", { status: 200 });
  },

  async scheduled(
    controller: ScheduledController,
    env: Env,
    ctx: ExecutionContext
  ): Promise<void> {
    const data = new Date(controller.scheduledTime || Date.now());
    ctx.waitUntil(processarEnvioDiario(env, data));
  },
} satisfies ExportedHandler<Env>;
