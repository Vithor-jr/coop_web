const pad = (n: number) => String(n).padStart(2, "0");

/** Hoje no fuso do navegador, como YYYY-MM-DD. */
export function today() {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
export const thisMonth = () => today().slice(0, 7);

/** Colunas "date" chegam como meia-noite UTC: formatar só a parte da data evita voltar um dia. */
export const date = (v?: string | null) => (v ? v.slice(0, 10).split("-").reverse().join("/") : "");
export const dateTime = (v?: string | null) => (v ? new Date(v).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) : "");
/** Decimais chegam como string. */
export const money = (v: number | string | null | undefined) => Number(v ?? 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export const CATEGORY = { book: "Livro", comic: "Quadrinho", movie: "Filme", cinema: "Cinema", series: "Série", anime: "Anime", dorama: "Dorama", game: "Jogo" };
export const CLUB = { books: "Livros e quadrinhos", movies: "Filmes e cinema", series: "Séries, animes e doramas", games: "Jogos" };
export const MEDIA_STATUS = { planned: "Planejado", in_progress: "Em andamento", completed: "Concluído", dropped: "Abandonado" };
export const URGENCY = { low: "Baixa", medium: "Média", high: "Alta" };
export const label = (map: object, key?: string | null) => (map as Record<string, string>)[key ?? ""] ?? key ?? "";
