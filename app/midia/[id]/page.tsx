"use client";

import { useParams, useRouter } from "next/navigation";
import { api } from "../../../lib/api";
import { useAction, useApi } from "../../../lib/hooks";
import { CATEGORY, MEDIA_STATUS, date, label } from "../../../lib/format";
import { Card, DeleteButton, Disclosure, Form, List, Muted, Row, Status } from "../../../components/ui";
import type { Entry } from "../types";

export default function MediaItem() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const item = useApi<Entry>(`/media/${id}`);
  const me = useApi<{ id: string }>("/users/me");
  const action = useAction(item.reload);
  const e = item.data;
  const mine = e?.ratings.find((r) => r.userId === me.data?.id);

  return (
    <>
      <Status loading={item.loading || me.loading} error={item.error ?? action.error} message={action.message} />
      {e && me.data && (
        <>
          <Card
            title={e.title}
            actions={
              <DeleteButton
                onClick={() =>
                  action.run(async () => {
                    await api(`/media/${id}`, { method: "DELETE" });
                    router.replace("/midia");
                  })
                }
              />
            }
          >
            <Muted>{[label(CATEGORY, e.category), e.genre, label(MEDIA_STATUS, e.status), date(e.consumedOn)].filter(Boolean).join(" · ")}</Muted>
            <Form
              reset={false}
              fields={[
                { name: "title", label: "Título", value: e.title },
                { name: "status", label: "Status", type: "select", options: MEDIA_STATUS, value: e.status, required: true },
                { name: "consumedOn", label: "Data em que consumimos", type: "date", value: e.consumedOn },
                { name: "totalPages", label: "Páginas", type: "number", min: 1, value: e.totalPages },
              ]}
              onSubmit={(body) => action.run(() => api(`/media/${id}`, { method: "PATCH", body }), "Salvo.")}
            />
          </Card>
          <Card
            title="Notas"
            actions={mine && <DeleteButton label="Remover minha nota" onClick={() => action.run(() => api(`/media/${id}/rating`, { method: "DELETE" }))} />}
          >
            <List items={e.ratings} empty="Ninguém avaliou ainda.">
              {(r) => <Row key={r.userId}><strong>{Number(r.rating)}</strong> · {r.userId === me.data!.id ? "Você" : "Seu par"}{r.comment && `: ${r.comment}`}</Row>}
            </List>
            <Form
              key={mine?.rating ?? "nova"}
              reset={false}
              submit="Avaliar"
              fields={[
                { name: "rating", label: "Minha nota (0 a 10)", type: "number", min: 0, max: 10, step: 0.1, required: true, value: mine?.rating },
                { name: "comment", label: "Comentário", type: "textarea", value: mine?.comment },
              ]}
              onSubmit={(body) => action.run(() => api(`/media/${id}/rating`, { method: "PUT", body }), "Nota salva.")}
            />
          </Card>
          {(e.category === "book" || e.category === "comic") && (
            <Card title="Metas de leitura">
              <List items={e.goals} empty="Sem metas.">
                {(g) => (
                  <Row key={g.id} actions={<DeleteButton onClick={() => action.run(() => api(`/media/${id}/goals/${g.id}`, { method: "DELETE" }))} />}>
                    {g.pagesRead}/{g.pagesTarget} páginas até {date(g.deadline)} {g.completedAt && "✓"}
                    <progress className="block w-48 accent-rose-600" value={g.pagesRead} max={g.pagesTarget} />
                    <Disclosure label="Atualizar progresso">
                      <Form
                        reset={false}
                        fields={[{ name: "pagesRead", label: "Páginas lidas", type: "number", min: 0, required: true, value: g.pagesRead }]}
                        onSubmit={(body) => action.run(() => api(`/media/${id}/goals/${g.id}`, { method: "PATCH", body }))}
                      />
                    </Disclosure>
                  </Row>
                )}
              </List>
              <Form
                submit="Criar meta"
                fields={[
                  { name: "pagesTarget", label: "Páginas", type: "number", min: 1, required: true },
                  { name: "deadline", label: "Prazo", type: "date", required: true },
                ]}
                onSubmit={(body) => action.run(() => api(`/media/${id}/goals`, { method: "POST", body }))}
              />
            </Card>
          )}
        </>
      )}
    </>
  );
}
