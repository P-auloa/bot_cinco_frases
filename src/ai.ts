export type ProvedorIA = "gemini" | "groq" | "fallback-estatico";

export interface ResultadoFrases {
  frases: string[];
  provedor: ProvedorIA;
}

export interface EnvAI {
  GEMINI_API_KEY?: string;
  GROQ_API_KEY?: string;
}

interface GeminiResponse {
  candidates?: Array<{
    content?: {
      parts?: Array<{
        text?: string;
      }>;
    };
  }>;
}

interface GroqResponse {
  choices?: Array<{
    message?: {
      content?: string;
    };
  }>;
}

interface ErrorResponse {
  error?: {
    message?: string;
  };
}

const TIMEOUT_MS = 15_000;
const QUANTIDADE_FRASES = 5;
const GEMINI_MODEL = "gemini-3.5-flash-lite";
const GROQ_MODEL = "openai/gpt-oss-120b";

const FRASES_CONTINGENCIA: readonly string[] = [
  "A prática diária da escrita calma transforma o traço com leveza e firmeza.",
  "Respirar fundo antes de escrever ajuda a manter o ritmo constante na folha.",
  "Pequenos cuidados com a postura evitam cansaço e deixam a letra mais clara.",
  "Cada curva desenhada sem pressa fortalece a memória motora e a paciência.",
  "Manter o espaço regular entre as palavras torna qualquer caderno agradável de ler.",
];

function montarPrompt(tema: string, foco: string): string {
  return [
    `Gere exatamente ${QUANTIDADE_FRASES} frases curtas em português do Brasil para treino de manuscrita (caligrafia).`,
    `Tema obrigatório: ${tema}.`,
    `Foco técnico caligráfico: ${foco}.`,
    "Regras estritas:",
    "- Cada frase deve ter entre 8 e 14 palavras.",
    "- Não use palavras em inglês.",
    "- Não use emojis, markdown ou numeração dentro das frases.",
    `- Retorne estritamente um objeto JSON válido no formato: { "frases": ["...", "...", "...", "...", "..."] } com exatamente ${QUANTIDADE_FRASES} strings não vazias.`,
  ].join("\n");
}

function validarFrasesJSON(textoBruto: string): string[] | null {
  try {
    const limpo = textoBruto
      .trim()
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/, "");

    const parsed: unknown = JSON.parse(limpo);
    if (
      typeof parsed !== "object" ||
      parsed === null ||
      !("frases" in parsed) ||
      !Array.isArray((parsed as { frases: unknown }).frases)
    ) {
      return null;
    }

    const frases = (parsed as { frases: unknown[] }).frases;
    if (frases.length !== QUANTIDADE_FRASES) {
      return null;
    }

    const validadas: string[] = [];
    for (const item of frases) {
      if (typeof item !== "string") {
        return null;
      }
      const frase = item.trim();
      if (frase.length === 0) {
        return null;
      }
      validadas.push(frase);
    }

    return validadas;
  } catch {
    return null;
  }
}

async function extrairMensagemErro(response: Response): Promise<string> {
  try {
    const corpo = (await response.json()) as ErrorResponse;
    const msg = corpo?.error?.message;
    if (typeof msg === "string" && msg.trim().length > 0) {
      return `: ${msg.trim().slice(0, 200)}`;
    }
  } catch {
    // Ignora corpo não-JSON
  }
  return "";
}

async function fetchComTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number = TIMEOUT_MS
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    return await fetch(url, {
      ...init,
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

async function tentarGemini(
  apiKey: string,
  prompt: string
): Promise<string[] | null> {
  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;
    const response = await fetchComTimeout(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: "application/json",
        },
      }),
    });

    if (!response.ok) {
      const detalhe = await extrairMensagemErro(response);
      console.error(`Gemini retornou status HTTP ${response.status}${detalhe}`);
      return null;
    }

    const data = (await response.json()) as GeminiResponse;
    const texto = data.candidates?.[0]?.content?.parts
      ?.map((part) => part.text ?? "")
      .join("")
      .trim();

    if (!texto) {
      console.error("Gemini retornou resposta vazia.");
      return null;
    }

    const frases = validarFrasesJSON(texto);
    if (!frases) {
      console.error(
        "Gemini retornou JSON inválido ou quantidade de frases diferente de 5."
      );
    }
    return frases;
  } catch (err) {
    const motivo = err instanceof Error ? err.name : "erro-desconhecido";
    console.error(`Falha na requisição ao Gemini: ${motivo}`);
    return null;
  }
}

async function tentarGroq(
  apiKey: string,
  prompt: string
): Promise<string[] | null> {
  try {
    const response = await fetchComTimeout(
      "https://api.groq.com/openai/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: GROQ_MODEL,
          messages: [
            {
              role: "user",
              content: prompt,
            },
          ],
          response_format: { type: "json_object" },
          reasoning_effort: "low",
          temperature: 0.7,
        }),
      }
    );

    if (!response.ok) {
      const detalhe = await extrairMensagemErro(response);
      console.error(`Groq retornou status HTTP ${response.status}${detalhe}`);
      return null;
    }

    const data = (await response.json()) as GroqResponse;
    const texto = data.choices?.[0]?.message?.content?.trim();

    if (!texto) {
      console.error("Groq retornou resposta vazia.");
      return null;
    }

    const frases = validarFrasesJSON(texto);
    if (!frases) {
      console.error(
        "Groq retornou JSON inválido ou quantidade de frases diferente de 5."
      );
    }
    return frases;
  } catch (err) {
    const motivo = err instanceof Error ? err.name : "erro-desconhecido";
    console.error(`Falha na requisição à Groq: ${motivo}`);
    return null;
  }
}

export async function gerarFrases(
  env: EnvAI,
  tema: string,
  foco: string
): Promise<ResultadoFrases> {
  const prompt = montarPrompt(tema, foco);

  const geminiKey = env.GEMINI_API_KEY?.trim();
  if (geminiKey) {
    const frasesGemini = await tentarGemini(geminiKey, prompt);
    if (frasesGemini) {
      return { frases: frasesGemini, provedor: "gemini" };
    }
  } else {
    console.error("GEMINI_API_KEY não configurada; acionando fallback.");
  }

  const groqKey = env.GROQ_API_KEY?.trim();
  if (groqKey) {
    const frasesGroq = await tentarGroq(groqKey, prompt);
    if (frasesGroq) {
      return { frases: frasesGroq, provedor: "groq" };
    }
  } else {
    console.error("GROQ_API_KEY não configurada; acionando contingência estática.");
  }

  return {
    frases: [...FRASES_CONTINGENCIA],
    provedor: "fallback-estatico",
  };
}
