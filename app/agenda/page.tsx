"use client";

import { useState } from "react";
import { api } from "../../lib/api";
import { useAction, useApi } from "../../lib/hooks";
import { date, dateTime, thisMonth } from "../../lib/format";
import { Button, Card, DeleteButton, Disclosure, Field, Form, List, Row, Status, Tabs, inputClass } from "../../components/ui";

type Item = {
  id: string; title: string; description: string | null; dueAt: string; status: string; visibility: string;
  categoryId: string | null; assignedToId: string | null; category?: { name: string; color: string | null } | null;
};
type Category = { id: string; name: string; color: string | null };
type Calendar = { total: number; pending: number; days: Record<string, Item[]> };

export default function Agenda() {
  const [view, setView] = useState<"pending" | "assigned" | "done" | "calendar">("pending");
  const [month, setMonth] = useState(thisMonth);
  const list = useApi<Item[]>(view === "calendar" ? null : "/agenda", { view });
  const calendar = useApi<Calendar>(view === "calendar" ? "/agenda/calendar" : null, { month });
  const categories = useApi<Category[]>("/agenda/categories");
  const couple = useApi<{ members: { id: string; name: string }[] }>("/couple");
  const action = useAction(list.reload, calendar.reload, categories.reload);

  const fields = (i?: Item): Field[] => [
    { name: "title", label: "Título", required: true, maxLength: 150, value: i?.title },
    { name: "dueAt", label: "Quando", type: "datetime", required: true, value: i?.dueAt },
    { name: "description", label: "Descrição", type: "textarea", value: i?.description },
    { name: "categoryId", label: "Categoria", type: "select", options: Object.fromEntries((categories.data ?? []).map((c) => [c.id, c.name])), value: i?.categoryId },
    { name: "assignedToId", label: "Responsável", type: "select", options: Object.fromEntries((couple.data?.members ?? []).map((m) => [m.id, m.name])), value: i?.assignedToId },
    { name: "visibility", label: "Visibilidade", type: "select", options: { shared: "Do casal", private: "Só eu" }, value: i?.visibility ?? "shared", required: true },
    { name: "remindMinutesBefore", label: "Lembrar (minutos antes)", type: "number", min: 0 },
  ];

  const row = (i: Item) => (
    <Row
      key={i.id}
      faded={i.status === "done"}
      actions={
        <>
          <Button variant="ghost" onClick={() => action.run(() => api(`/agenda/${i.id}/${i.status === "done" ? "reopen" : "complete"}`, { method: "POST" }))}>
            {i.status === "done" ? "Reabrir" : "Concluir"}
          </Button>
          <DeleteButton onClick={() => action.run(() => api(`/agenda/${i.id}`, { method: "DELETE" }))} />
        </>
      }
    >
      <span className="mr-2 inline-block size-2 rounded-full" style={{ background: i.category?.color ?? "#e11d48" }} />
      {i.title} {i.visibility === "private" && "🔒"}
      <p className="text-sm opacity-60">{[dateTime(i.dueAt), i.category?.name, i.description].filter(Boolean).join(" · ")}</p>
      <Disclosure label="Editar">
        <Form reset={false} fields={fields(i)} onSubmit={(body) => action.run(() => api(`/agenda/${i.id}`, { method: "PATCH", body }), "Salvo.")} />
      </Disclosure>
    </Row>
  );

  return (
    <>
      <Tabs value={view} onChange={setView} options={{ pending: "Pendentes", assigned: "Minhas", done: "Feitas", calendar: "Calendário" }} />
      <Status loading={list.loading || calendar.loading} error={list.error ?? calendar.error ?? action.error} message={action.message} />
      <Card title="Novo compromisso">
        <Form key={categories.data?.length} fields={fields()} onSubmit={(body) => action.run(() => api("/agenda", { method: "POST", body }), "Criado.")} />
      </Card>
      {view !== "calendar" ? (
        <Card title="Compromissos"><List items={list.data}>{row}</List></Card>
      ) : (
        <Card title="Calendário" actions={<input aria-label="Mês" type="month" className={inputClass} value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} />}>
          {calendar.data && <p className="text-sm opacity-60">{calendar.data.total} itens, {calendar.data.pending} pendentes</p>}
          {Object.entries(calendar.data?.days ?? {}).map(([day, items]) => (
            <div key={day}>
              <h3 className="text-sm font-semibold">{date(day)}</h3>
              <List items={items}>{row}</List>
            </div>
          ))}
        </Card>
      )}
      <Card title="Categorias">
        <List items={categories.data}>
          {(c) => (
            <Row key={c.id} actions={<DeleteButton onClick={() => action.run(() => api(`/agenda/categories/${c.id}`, { method: "DELETE" }))} />}>
              <span className="mr-2 inline-block size-3 rounded-full" style={{ background: c.color ?? "#e11d48" }} />{c.name}
            </Row>
          )}
        </List>
        <Form
          submit="Criar categoria"
          fields={[{ name: "name", label: "Nome", required: true, maxLength: 60 }, { name: "color", label: "Cor", type: "color" }]}
          onSubmit={(body) => action.run(() => api("/agenda/categories", { method: "POST", body }))}
        />
      </Card>
    </>
  );
}
