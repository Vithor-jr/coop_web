"use client";

import { useState } from "react";
import { api } from "../../lib/api";
import { useAction, useApi } from "../../lib/hooks";
import { CATEGORY, label } from "../../lib/format";
import { Badge, Button, Card, Form, List, Row, Status, Tabs } from "../../components/ui";

type Rec = { id: string; category: string; title: string; note: string | null; status: string; toUserId: string };
type Suggestion = { id: string; category: string; title: string; creator: string | null };

const STATUS = { pending: "Pendente", accepted: "Aceita", dismissed: "Dispensada" };

export default function Recommendations() {
  const [box, setBox] = useState<"received" | "sent" | "all">("received");
  const me = useApi<{ id: string }>("/users/me");
  const list = useApi<Rec[]>("/recommendations", { box });
  const suggestions = useApi<Suggestion[]>("/recommendations/suggestions");
  const action = useAction(list.reload);

  return (
    <>
      <Status loading={list.loading} error={list.error ?? action.error} message={action.message} />
      <Card title="Indicar para o meu par">
        <Form
          submit="Enviar"
          fields={[
            { name: "category", label: "Categoria", type: "select", options: CATEGORY, required: true },
            { name: "title", label: "Título", required: true, maxLength: 255 },
            { name: "note", label: "Recado", type: "textarea" },
          ]}
          onSubmit={(body) => action.run(() => api("/recommendations", { method: "POST", body }), "Indicação enviada.")}
        />
      </Card>
      <Card title="Indicações" actions={<Tabs value={box} onChange={setBox} options={{ received: "Recebidas", sent: "Enviadas", all: "Todas" }} />}>
        <List items={list.data}>
          {(r) => (
            <Row
              key={r.id}
              actions={
                r.status === "pending" && r.toUserId === me.data?.id && (
                  <>
                    <Button onClick={() => action.run(() => api(`/recommendations/${r.id}/accept`, { method: "POST" }), "Adicionado à lista.")}>Aceitar</Button>
                    <Button variant="ghost" onClick={() => action.run(() => api(`/recommendations/${r.id}/dismiss`, { method: "POST" }))}>Dispensar</Button>
                  </>
                )
              }
            >
              {r.title}<Badge>{label(STATUS, r.status)}</Badge>
              <p className="text-sm opacity-60">{label(CATEGORY, r.category)}{r.note && ` · ${r.note}`}</p>
            </Row>
          )}
        </List>
      </Card>
      <Card title="Sugestões do app" actions={<Button variant="ghost" onClick={suggestions.reload}>Sortear outras</Button>}>
        <List items={suggestions.data} empty="O catálogo ainda não tem sugestões novas.">
          {(s) => (
            <Row key={s.id} actions={<Button variant="ghost" onClick={() => action.run(() => api("/media", { method: "POST", body: { catalogId: s.id, status: "planned" } }), "Adicionado à lista.")}>Adicionar</Button>}>
              {s.title} <span className="text-sm opacity-60">{[s.creator, label(CATEGORY, s.category)].filter(Boolean).join(" · ")}</span>
            </Row>
          )}
        </List>
      </Card>
    </>
  );
}
