"use client";

import Link from "next/link";
import { useState } from "react";
import { api } from "../../lib/api";
import { useAction, useApi } from "../../lib/hooks";
import { CATEGORY, CLUB, MEDIA_STATUS, date, label } from "../../lib/format";
import { Badge, Button, Card, DeleteButton, Field, Form, List, Row, Status, Tabs, inputClass } from "../../components/ui";
import type { Entry } from "./types";

type View = "itens" | "ranking" | "retro" | "catalogo";
type Ranked = { entryId: string; title: string; category: string; avgRating: number | null; position: number };
type Retro = { totalCompleted: number; top: { id: string; title: string; avgRating: number | null }[]; monthly: { month: number; completed: number }[] };
type Catalog = { id: string; title: string; category: string; creator: string | null; releaseYear: number | null };

const category: Field = { name: "category", label: "Categoria", type: "select", options: CATEGORY, required: true };

export default function Media() {
  const [view, setView] = useState<View>("itens");
  const [club, setClub] = useState("books");
  const [status, setStatus] = useState("");
  const [year, setYear] = useState(new Date().getFullYear());
  const [search, setSearch] = useState<{ q: string; category?: string; external?: boolean }>();

  const list = useApi<Entry[]>(view === "itens" ? "/media" : null, { club, status });
  const ranking = useApi<Ranked[]>(view === "ranking" ? "/media/ranking" : null, { club });
  const retro = useApi<Retro>(view === "retro" ? "/media/retrospective" : null, { year, club });
  const catalog = useApi<Catalog[]>(view === "catalogo" && search ? "/media/catalog/search" : null, search);
  const action = useAction(list.reload, catalog.reload);

  return (
    <>
      <Tabs value={view} onChange={setView} options={{ itens: "Nossa lista", ranking: "Ranking", retro: "Retrospectiva", catalogo: "Catálogo" }} />
      {view !== "catalogo" && <Tabs value={club} onChange={setClub} options={CLUB} />}
      <Status loading={list.loading || ranking.loading || retro.loading || catalog.loading} error={list.error ?? ranking.error ?? retro.error ?? catalog.error ?? action.error} message={action.message} />

      {view === "itens" && (
        <>
          <Card title="Adicionar">
            <Form
              fields={[
                category,
                { name: "title", label: "Título", required: true, maxLength: 255 },
                { name: "genre", label: "Gênero", maxLength: 100 },
                { name: "totalPages", label: "Páginas (livros)", type: "number", min: 1 },
                { name: "status", label: "Status", type: "select", options: MEDIA_STATUS },
              ]}
              onSubmit={(body) => action.run(() => api("/media", { method: "POST", body }), "Adicionado.")}
            />
          </Card>
          <Card
            title="Itens"
            actions={
              <>
                <select aria-label="Status" className={inputClass} value={status} onChange={(e) => setStatus(e.target.value)}>
                  <option value="">Todos os status</option>
                  {Object.entries(MEDIA_STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
                {!!list.data?.length && (
                  <DeleteButton
                    label="Apagar listados"
                    question={`Apagar os ${list.data.length} itens listados?`}
                    onClick={() => action.run(() => api("/media", { method: "DELETE", query: { club, status } }))}
                  />
                )}
              </>
            }
          >
            <List items={list.data}>
              {(e) => (
                <Row key={e.id} actions={<DeleteButton onClick={() => action.run(() => api(`/media/${e.id}`, { method: "DELETE" }))} />}>
                  <Link href={`/midia/${e.id}`} className="font-medium hover:text-rose-600">{e.title}</Link>
                  <Badge>{label(MEDIA_STATUS, e.status)}</Badge>
                  <p className="text-sm opacity-60">
                    {label(CATEGORY, e.category)}
                    {e.ratings.length > 0 && ` · notas: ${e.ratings.map((r) => Number(r.rating)).join(" e ")}`}
                    {e.consumedOn && ` · ${date(e.consumedOn)}`}
                  </p>
                </Row>
              )}
            </List>
          </Card>
        </>
      )}

      {view === "ranking" && (
        <Card title="Ranking do casal">
          <List items={ranking.data} empty="Avalie itens para montar o ranking.">
            {(r) => <Row key={r.entryId}>{r.position}º · <Link href={`/midia/${r.entryId}`}>{r.title}</Link><Badge>{r.avgRating ?? "sem nota"}</Badge></Row>}
          </List>
        </Card>
      )}

      {view === "retro" && (
        <Card
          title={`Retrospectiva ${year}`}
          actions={<><Button variant="ghost" onClick={() => setYear(year - 1)}>←</Button><Button variant="ghost" onClick={() => setYear(year + 1)}>→</Button></>}
        >
          {retro.data && (
            <>
              <p>{retro.data.totalCompleted} concluídos (conta quem tem “data em que consumimos”).</p>
              <p className="text-sm opacity-60">{retro.data.monthly.map((m) => `${String(m.month).padStart(2, "0")}: ${m.completed}`).join(" · ")}</p>
              <List items={retro.data.top}>{(t) => <Row key={t.id}>{t.title}<Badge>{t.avgRating?.toFixed(1) ?? "sem nota"}</Badge></Row>}</List>
            </>
          )}
        </Card>
      )}

      {view === "catalogo" && (
        <>
          <Card title="Buscar no catálogo">
            <Form
              reset={false}
              submit="Buscar"
              fields={[{ name: "q", label: "Título", required: true }, { ...category, required: false }, { name: "external", label: "Buscar também no Open Library (livros)", type: "checkbox" }]}
              onSubmit={async (v) => setSearch(v as typeof search)}
            />
            <List items={catalog.data} empty="Nenhum resultado.">
              {(c) => (
                <Row
                  key={c.id}
                  actions={
                    <>
                      <Button variant="ghost" onClick={() => action.run(() => api("/media", { method: "POST", body: { catalogId: c.id, status: "planned" } }), "Adicionado à lista.")}>Adicionar</Button>
                      <Button variant="ghost" onClick={() => action.run(() => api("/recommendations", { method: "POST", body: { catalogId: c.id, category: c.category } }), "Indicação enviada.")}>Indicar</Button>
                    </>
                  }
                >
                  {c.title} <span className="text-sm opacity-60">{[c.creator, c.releaseYear, label(CATEGORY, c.category)].filter(Boolean).join(" · ")}</span>
                </Row>
              )}
            </List>
          </Card>
          <Card title="Cadastrar no catálogo">
            <Form
              fields={[
                category,
                { name: "title", label: "Título", required: true, maxLength: 255 },
                { name: "creator", label: "Autor / diretor / estúdio" },
                { name: "releaseYear", label: "Ano", type: "number" },
                { name: "genre", label: "Gênero" },
                { name: "totalPages", label: "Páginas", type: "number", min: 1 },
                { name: "coverUrl", label: "URL da capa", type: "url" },
              ]}
              onSubmit={(body) => action.run(() => api("/media/catalog", { method: "POST", body }), "Cadastrado.")}
            />
          </Card>
        </>
      )}
    </>
  );
}
