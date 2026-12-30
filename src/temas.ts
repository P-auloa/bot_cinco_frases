export const TEMAS: readonly string[] = [
  "Cuidados da casa e organização de ambientes",
  "Aves silvestres da Amazônia",
  "Culinária brasileira e panificação artesanal",
  "Astronomia e constelações do hemisfério sul",
  "Arquitetura colonial e design de interiores",
  "História dos rios e navegação na Amazônia",
  "Botânica e plantas medicinais do jardim",
  "Manutenção doméstica e pequenos reparos",
  "Literatura clássica brasileira",
  "Oceanografia e ecossistemas marinhos",
  "Café especial e métodos de preparo",
  "Música instrumental e ritmos regionais",
  "Geografia do Brasil e formações de relevo",
  "Ferramentas de marcenaria e ofícios manuais",
  "Meteorologia e fenômenos atmosféricos",
  "Hortas caseiras e cultivo de temperos",
  "Mitologia e lendas folclóricas brasileiras",
  "Fotografia de paisagens e luz natural",
  "Limpeza prática e conservação de tecidos",
  "Árvores nativas e flora amazônica",
  "Física do cotidiano e óptica",
  "Tradições gastronômicas do Pará e do Norte",
  "Engenharia de pontes e construções antigas",
  "Ecologia e preservação de nascentes",
  "Hábitos matinais e rotina de descanso",
  "Peixes de água doce e fauna ribeirinha",
  "História da escrita e dos manuscritos",
  "Cerâmica, barro e artesanato popular",
  "Planejamento de compras e despensa organizada",
  "Viagens de trem e estradas históricas",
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
