"use client";

import { useState } from "react";
import { api } from "../../lib/api";
import { useAction, useApi } from "../../lib/hooks";
import { URGENCY, label, money } from "../../lib/format";
import { Badge, Button, Card, DeleteButton, Disclosure, Field, Form, List, Row, Status, Tabs } from "../../components/ui";

type Wish = { id: string; name: string; url: string | null; estimatedPrice: string | null; priority: string; status: string; ownerId: string | null };

const fields = (w?: Wish): Field[] => [
  { name: "name", label: "Desejo", required: true, maxLength: 150, value: w?.name },
  { name: "url", label: "Link", type: "url", value: w?.url },
  { name: "estimatedPrice", label: "Preço estimado", type: "number", min: 0, step: 0.01, value: w?.estimatedPrice },
  { name: "priority", label: "Prioridade", type: "select", options: URGENCY, value: w?.priority ?? "medium", required: true },
  { name: "forCouple", label: "É do casal", type: "checkbox", value: w ? !w.ownerId : false },
];

export default function Wishlist() {
  const [scope, setScope] = useState<"" | "mine" | "partner" | "couple">("");
  const me = useApi<{ id: string }>("/users/me");
  const wishes = useApi<Wish[]>("/wishlist", { scope });
  const action = useAction(wishes.reload);
  return (
    <>
      <Status loading={wishes.loading} error={wishes.error ?? action.error} />
      <Card title="Novo desejo">
        <Form fields={fields()} onSubmit={(body) => action.run(() => api("/wishlist", { method: "POST", body }))} />
      </Card>
      <Card title="Lista de desejos" actions={<Tabs value={scope} onChange={setScope} options={{ "": "Todos", mine: "Meus", partner: "Do par", couple: "Do casal" }} />}>
        <List items={wishes.data}>
          {(w) => (
            <Row
              key={w.id}
              faded={w.status === "purchased"}
              actions={
                <>
                  <Button variant="ghost" onClick={() => action.run(() => api(`/wishlist/${w.id}/${w.status === "purchased" ? "unpurchase" : "purchase"}`, { method: "POST" }))}>
                    {w.status === "purchased" ? "Desfazer" : "Comprado"}
                  </Button>
                  <DeleteButton onClick={() => action.run(() => api(`/wishlist/${w.id}`, { method: "DELETE" }))} />
                </>
              }
            >
              {w.url && /^https?:\/\//i.test(w.url) ? <a href={w.url} target="_blank" rel="noopener noreferrer" className="underline">{w.name}</a> : w.name}
              <Badge>{w.ownerId === null ? "Casal" : w.ownerId === me.data?.id ? "Meu" : "Do par"}</Badge>
              <p className="text-sm opacity-60">{[w.estimatedPrice && money(w.estimatedPrice), `prioridade ${label(URGENCY, w.priority).toLowerCase()}`].filter(Boolean).join(" · ")}</p>
              {(w.ownerId === null || w.ownerId === me.data?.id) && (
                <Disclosure label="Editar">
                  <Form reset={false} fields={fields(w)} onSubmit={(body) => action.run(() => api(`/wishlist/${w.id}`, { method: "PATCH", body }))} />
                </Disclosure>
              )}
            </Row>
          )}
        </List>
      </Card>
    </>
  );
}
