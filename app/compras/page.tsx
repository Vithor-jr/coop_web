"use client";

import { useState } from "react";
import { api } from "../../lib/api";
import { useAction, useApi } from "../../lib/hooks";
import { URGENCY, date, label, money, thisMonth } from "../../lib/format";
import { Badge, Button, Card, DeleteButton, Disclosure, Field, Form, List, Row, Status, Tabs } from "../../components/ui";

type ShopList = { id: string; name: string; closedAt: string | null; itemCount: number; pendingCount: number };
type Item = { id: string; name: string; price: string | null; quantity: string; urgency: string; status: string; dueDate: string | null };
type Detail = { name: string; closedAt: string | null; estimatedTotal: number; items: Item[] };

const itemFields = (i?: Item): Field[] => [
  { name: "name", label: "Item", required: true, maxLength: 150, value: i?.name },
  { name: "price", label: "Preço (R$)", type: "number", min: 0, step: 0.01, value: i?.price },
  { name: "quantity", label: "Quantidade", type: "number", min: 0.01, step: 0.01, value: i?.quantity ?? 1 },
  { name: "urgency", label: "Urgência", type: "select", options: URGENCY, value: i?.urgency ?? "medium", required: true },
  { name: "dueDate", label: "Comprar até", type: "date", value: i?.dueDate },
];

export default function Shopping() {
  const [selected, setSelected] = useState<string>();
  const [sort, setSort] = useState<"urgency" | "due" | "name" | "price">("urgency");
  const lists = useApi<ShopList[]>("/shopping/lists");
  const detail = useApi<Detail>(selected ? `/shopping/lists/${selected}` : null, { sort });
  const action = useAction(lists.reload, detail.reload);
  const post = (path: string, body?: unknown, ok?: string) => action.run(() => api(path, { method: "POST", body }), ok);

  return (
    <>
      <Status loading={lists.loading || detail.loading} error={lists.error ?? detail.error ?? action.error} message={action.message} />
      <Card title="Está faltando algo?">
        <Form
          submit="Avisar"
          fields={[{ name: "name", label: "O que acabou", required: true, maxLength: 150 }, { name: "urgency", label: "Urgência", type: "select", options: URGENCY, value: "high", required: true }]}
          onSubmit={(body) => post("/shopping/missing", body, "Anotado e avisado.")}
        />
      </Card>
      <Card title="Listas">
        <List items={lists.data}>
          {(l) => (
            <Row
              key={l.id}
              faded={!!l.closedAt}
              actions={
                <>
                  <Button variant={selected === l.id ? "primary" : "ghost"} onClick={() => setSelected(l.id)}>Abrir</Button>
                  {!l.closedAt && <Button variant="ghost" onClick={() => post(`/shopping/lists/${l.id}/close`)}>Encerrar</Button>}
                  <DeleteButton
                    onClick={() =>
                      action.run(async () => {
                        await api(`/shopping/lists/${l.id}`, { method: "DELETE" });
                        if (selected === l.id) setSelected(undefined);
                      })
                    }
                  />
                </>
              }
            >
              {l.name} <span className="text-sm opacity-60">· {l.pendingCount} de {l.itemCount} pendentes</span>
            </Row>
          )}
        </List>
        <Form submit="Criar lista" fields={[{ name: "name", label: "Nova lista", required: true, maxLength: 100 }]} onSubmit={(body) => post("/shopping/lists", body)} />
        <Disclosure label="Gerar lista de fim de mês">
          <Form
            submit="Gerar"
            fields={[{ name: "month", label: "Mês", type: "month", value: thisMonth() }, { name: "includeAll", label: "Incluir todos os pendentes", type: "checkbox" }]}
            onSubmit={(body) => post("/shopping/lists/month-end", body, "Lista gerada.")}
          />
        </Disclosure>
      </Card>
      {selected && detail.data && (
        <Card title={`${detail.data.name} · estimado ${money(detail.data.estimatedTotal)}`} actions={<Tabs value={sort} onChange={setSort} options={{ urgency: "Urgência", due: "Prazo", name: "Nome", price: "Preço" }} />}>
          <List items={detail.data.items} empty="Lista vazia.">
            {(i) => (
              <Row
                key={i.id}
                faded={i.status === "bought"}
                actions={
                  <>
                    <Button variant="ghost" onClick={() => post(`/shopping/items/${i.id}/${i.status === "bought" ? "unbought" : "bought"}`)}>{i.status === "bought" ? "Desfazer" : "Comprei"}</Button>
                    <DeleteButton onClick={() => action.run(() => api(`/shopping/items/${i.id}`, { method: "DELETE" }))} />
                  </>
                }
              >
                {Number(i.quantity)}× {i.name}<Badge>{label(URGENCY, i.urgency)}</Badge>
                <p className="text-sm opacity-60">{[i.price && money(i.price), date(i.dueDate)].filter(Boolean).join(" · ")}</p>
                <Disclosure label="Editar">
                  <Form reset={false} fields={itemFields(i)} onSubmit={(body) => action.run(() => api(`/shopping/items/${i.id}`, { method: "PATCH", body }))} />
                </Disclosure>
              </Row>
            )}
          </List>
          {!detail.data.closedAt && <Form key={selected} submit="Adicionar" fields={itemFields()} onSubmit={(body) => post(`/shopping/lists/${selected}/items`, body)} />}
        </Card>
      )}
    </>
  );
}
