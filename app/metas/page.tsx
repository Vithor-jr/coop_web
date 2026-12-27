"use client";

import { useState } from "react";
import { api } from "../../lib/api";
import { useAction, useApi } from "../../lib/hooks";
import { date } from "../../lib/format";
import { Button, Card, DeleteButton, Form, List, Row, Status, Tabs } from "../../components/ui";

type Goal = { id: string; title: string; description: string | null; targetDate: string | null; status: string; steps: { id: string; title: string; isDone: boolean }[] };

export default function Goals() {
  const [status, setStatus] = useState<"active" | "completed" | "cancelled">("active");
  const goals = useApi<Goal[]>("/goals", { status });
  const action = useAction(goals.reload);
  const patch = (path: string, body: unknown) => action.run(() => api(path, { method: "PATCH", body }));

  return (
    <>
      <Status loading={goals.loading} error={goals.error ?? action.error} />
      <Card title="Nova meta">
        <Form
          fields={[
            { name: "title", label: "Meta", required: true, maxLength: 150 },
            { name: "targetDate", label: "Data alvo", type: "date" },
            { name: "description", label: "Descrição", type: "textarea" },
            { name: "steps", label: "Etapas (uma por linha)", type: "lines" },
          ]}
          onSubmit={(body) => action.run(() => api("/goals", { method: "POST", body }))}
        />
      </Card>
      <Tabs value={status} onChange={setStatus} options={{ active: "Ativas", completed: "Concluídas", cancelled: "Canceladas" }} />
      {goals.data?.length === 0 && <p className="text-sm opacity-60">Nenhuma meta aqui.</p>}
      {goals.data?.map((g) => (
        <Card
          key={g.id}
          title={g.title}
          actions={
            <>
              {g.status === "active" ? (
                <>
                  <Button onClick={() => patch(`/goals/${g.id}`, { status: "completed" })}>Concluir</Button>
                  <Button variant="ghost" onClick={() => patch(`/goals/${g.id}`, { status: "cancelled" })}>Cancelar</Button>
                </>
              ) : (
                <Button variant="ghost" onClick={() => patch(`/goals/${g.id}`, { status: "active" })}>Reativar</Button>
              )}
              <DeleteButton onClick={() => action.run(() => api(`/goals/${g.id}`, { method: "DELETE" }))} />
            </>
          }
        >
          <p className="text-sm opacity-60">{[g.targetDate && `até ${date(g.targetDate)}`, g.description].filter(Boolean).join(" · ")}</p>
          <List items={g.steps} empty="Sem etapas.">
            {(s) => (
              <Row key={s.id} actions={<DeleteButton onClick={() => action.run(() => api(`/goals/steps/${s.id}`, { method: "DELETE" }))} />}>
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={s.isDone} disabled={action.busy} onChange={() => patch(`/goals/steps/${s.id}`, { isDone: !s.isDone })} />
                  <span className={s.isDone ? "line-through opacity-60" : ""}>{s.title}</span>
                </label>
              </Row>
            )}
          </List>
          <Form submit="Adicionar etapa" fields={[{ name: "title", label: "Nova etapa", required: true, maxLength: 150 }]} onSubmit={(body) => action.run(() => api(`/goals/${g.id}/steps`, { method: "POST", body }))} />
        </Card>
      ))}
    </>
  );
}
