export const TEMAS: readonly string[] = [
  // Amazônia, Santarém e Natureza
  "Aves silvestres da Amazônia",
  "Rios, igarapés e fauna aquática da região amazônica",
  "Frutas típicas e ingredientes do Pará",
  "Culinária paraense e saberes da cozinha regional",
  "Cuidado com plantas de interior em clima tropical",
  "Arquitetura residencial pensada para o calor do Norte",
  "Rotina e curiosidades sobre o comportamento de gatos domésticos",
  "Ecoturismo, trilhas e preservação da floresta",

  // Tecnologia, Dados e Engenharia
  "Ciência de dados e limpeza de informações",
  "Automação de tarefas e rotinas no terminal",
  "Desenvolvimento de aplicativos e sistemas na nuvem",
  "Mapas digitais, geolocalização e análise espacial",
  "Eletrônica básica, sensores e prototipagem maker",
  "História da computação e lógica de programação",
  "Segurança digital, privacidade e boas práticas na web",
  "Estatística aplicada ao cotidiano e tomada de decisão",

  // Trânsito, Direito e Serviço Público
  "Educação no trânsito e direção defensiva",
  "Segurança viária e mobilidade urbana",
  "Princípios do Direito e interpretação das leis",
  "Ética no serviço público e cidadania",
  "Organização administrativa e eficiência operacional",
  "Disciplina e técnicas de estudo para concursos públicos",
  "Planejamento de rotas e manutenção preventiva de veículos",
  "Urbanismo, calçadas acessíveis e convivência nas ruas",

  // Casa, Culinária e Artesanato
  "Cuidados diários e organização da casa",
  "Panificação artesanal e precisão nas medidas de cozinha",
  "Molhos clássicos, temperos e preparo de refeições em família",
  "Artesanato em couro, ferramentas manuais e costura",
  "Minimalismo prático e aproveitamento de espaços pequenos",
  "Pequenos reparos domésticos e uso consciente de energia",

  // Cultura Pop, Ficção e Curiosidades
  "Ficção científica, mundos desérticos e ecologia em Duna",
  "Histórias de fantasia épica e construção de mundos",
  "A estética visual e o ritmo narrativo das animações japonesas",
  "Curiosidades sobre idiomas, fonética e sistemas de escrita",
  "Aventuras marítimas, amizade e música em narrativas épicas",

  // Saúde, Bem-estar e Mente
  "Treino de força, constância e biomecânica no exercício",
  "Condicionamento aeróbico, respiração e ritmo cardíaco",
  "Recuperação física, sono e hábitos de longo prazo",
  "Foco, concentração e os benefícios da escrita à mão",
  "Paternidade presente e aprendizado lúdico no dia a dia",
];

export const FOCOS: readonly string[] = [
  "Acentuação gráfica e uso da cedilha (ç)",
  "Consoantes duplas e dígrafos (rr, ss, lh, nh)",
  "Letras maiúsculas e pontuação clara",
  "Ritmo e fluidez em frases sem vírgula",
  "Palavras com x, z e ç",
  "Ascendentes e descendentes (b, d, f, g, h, j, l, p, q, t, y)",
  "Espaçamento uniforme, encontros vocálicos e proporção das minúsculas",
];

export interface ConfiguracaoDoDia {
  tema: string;
  foco: string;
}

export function obterConfiguracaoDoDia(data: Date): ConfiguracaoDoDia {
  const inicioDoAno = Date.UTC(data.getUTCFullYear(), 0, 0);
  const diaAtual = Date.UTC(
    data.getUTCFullYear(),
    data.getUTCMonth(),
    data.getUTCDate()
  );
  const dayOfYear = Math.floor((diaAtual - inicioDoAno) / 86_400_000);

  return {
    tema: TEMAS[dayOfYear % TEMAS.length],
    foco: FOCOS[data.getUTCDay()],
  };
}
