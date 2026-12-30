import type { ProvedorIA } from "./ai";

export interface EnvTelegram {
  TELEGRAM_BOT_TOKEN: string;
}

export interface TelegramChat {
  id: number | string;
}

export interface TelegramMessage {
  message_id?: number;
  chat: TelegramChat;
  text?: string;
}

export interface TelegramUpdate {
  update_id?: number;
  message?: TelegramMessage;
}

export type ComandoBot =
  | { tipo: "hoje" }
  | { tipo: "tema"; assunto: string }
  | { tipo: "temas" }
  | { tipo: "ajuda" };

export interface ParamsMensagemFrases {
  titulo?: string;
  tema: string;
  foco: string;
  frases: string[];
  provedor: ProvedorIA;
}

export function escaparHTML(texto: string): string {
  return texto
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function formatarRodapeProvedor(provedor: ProvedorIA): string {
  if (provedor === "groq") {
    return "\n\n<i>Gerado via fallback: Groq (GPT-OSS 120B)</i>";
  }
  if (provedor === "fallback-estatico") {
    return "\n\n<i>Aviso: APIs indisponíveis, usando frases de contingência</i>";
  }
  return "";
}

export function formatarMensagemFrases({
  titulo = "Treino de Manuscrita do Dia",
  tema,
  foco,
  frases,
  provedor,
}: ParamsMensagemFrases): string {
  const cabecalho = [
    `<b>${escaparHTML(titulo)}</b>`,
    `<b>Tema:</b> ${escaparHTML(tema)}`,
    `<b>Foco:</b> ${escaparHTML(foco)}`,
  ].join("\n");

  const listaFrases = frases
    .map((frase, index) => `${index + 1}. ${escaparHTML(frase)}`)
    .join("\n\n");

  return `${cabecalho}\n\n${listaFrases}${formatarRodapeProvedor(provedor)}`;
}

export function formatarListaTemas(
  temaDoDia: string,
  focoDoDia: string,
  exemplos: readonly string[]
): string {
  const listaExemplos = exemplos
    .map((item) => `• ${escaparHTML(item)}`)
    .join("\n");

  return [
    "<b>Tema sorteado hoje</b>",
    `<b>Tema:</b> ${escaparHTML(temaDoDia)}`,
    `<b>Foco:</b> ${escaparHTML(focoDoDia)}`,
    "",
    "<b>Alguns exemplos do rodízio:</b>",
    listaExemplos,
    "",
    "<i>Use /tema &lt;assunto&gt; para gerar frases sobre qualquer tema.</i>",
  ].join("\n");
}

export function formatarAjuda(): string {
  return [
    "<b>Comandos disponíveis</b>",
    "",
    "/hoje — envia as 5 frases com o tema e foco do dia",
    "/tema &lt;assunto&gt; — gera 5 frases sobre o tema informado",
    "/temas — mostra o tema de hoje e exemplos do rodízio",
  ].join("\n");
}

export function interpretarComando(texto?: string): ComandoBot {
  if (!texto) {
    return { tipo: "ajuda" };
  }

  const limpo = texto.trim();
  const match = limpo.match(/^(\/[a-zA-Z0-9_]+)(?:@[a-zA-Z0-9_]+)?(?:\s+([\s\S]*))?$/);
  if (!match) {
    return { tipo: "ajuda" };
  }

  const comando = match[1].toLowerCase();
  const argumento = match[2]?.trim() ?? "";

  if (comando === "/hoje") {
    return { tipo: "hoje" };
  }

  if (comando === "/temas") {
    return { tipo: "temas" };
  }

  if (comando === "/tema") {
    if (argumento.length === 0) {
      return { tipo: "ajuda" };
    }
    return { tipo: "tema", assunto: argumento.slice(0, 100) };
  }

  return { tipo: "ajuda" };
}

export async function enviarMensagemTelegram(
  env: EnvTelegram,
  chatId: string | number,
  textoHTML: string
): Promise<boolean> {
  const token = env.TELEGRAM_BOT_TOKEN?.trim();
  if (!token) {
    console.error("TELEGRAM_BOT_TOKEN não configurado.");
    return false;
  }

  const url = `https://api.telegram.org/bot${token}/sendMessage`;

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text: textoHTML,
        parse_mode: "HTML",
        disable_web_page_preview: true,
      }),
    });

    if (!response.ok) {
      let descricao = "";
      try {
        const erro = (await response.json()) as { description?: string };
        if (typeof erro?.description === "string") {
          descricao = `: ${erro.description}`;
        }
      } catch {
        // Ignora corpo não-JSON
      }
      console.error(
        `Telegram sendMessage retornou status HTTP ${response.status}${descricao}`
      );
      return false;
    }

    return true;
  } catch (err) {
    const motivo = err instanceof Error ? err.name : "erro-desconhecido";
    console.error(`Falha ao enviar mensagem ao Telegram: ${motivo}`);
    return false;
  }
}
