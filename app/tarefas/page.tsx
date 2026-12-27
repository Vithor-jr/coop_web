"use client";

import { useState } from "react";
import { api } from "../../lib/api";
import { useAction, useApi } from "../../lib/hooks";
import { date, label, today } from "../../lib/format";
import { Badge, Button, Card, DeleteButton, Disclosure, Field, Form, List, Muted, Row, Status, Tabs, inputClass } from "../../components/ui";

type Chore = {
  id: string; name: string; level: number; timeOfDay: string | null; daysOfWeek: number[]; defaultAssigneeId: string | null; isActive: boolean;
  rewardDescription: string | null; rewardProposedById: string | null; rewardApprovedById: string | null;
};
type Assignment = { id: string; status: string; assignedToId: string | null; assignedTo: { name: string } | null; chore: { name: string; level: number; timeOfDay: string | null } };
type Board = { from: string; to: string; days: Record<string, Assignment[]> };

const STATUS = { proposed: "Proposta", accepted: "Aceita", done: "Feita", skipped: "Pulada" };
const shift = (d: string, n: number) => new Date(new Date(`${d}T00:00:00Z`).getTime() + n * 86400000).toISOString().slice(0, 10);

export default function Chores() {
  const [view, setView] = useState<"quadro" | "tarefas">("quadro");
  const [from, setFrom] = useState<string>();
  const [day, setDay] = useState(today);
  const [sort, setSort] = useState<"time" | "level">("time");
  const me = useApi<{ id: string }>("/users/me");
  const couple = useApi<{ members: { id: string; name: string }[] }>("/couple");
  const board = useApi<Board>("/chores/board", { from });
  const chores = useApi<Chore[]>("/chores", { sort });
  const rewards = useApi<{ id: string | number; title: string; minLevel: number }[]>(view === "tarefas" ? "/chores/rewards/suggestions" : null);
  const action = useAction(board.reload, chores.reload);
  const members = Object.fromEntries((couple.data?.members ?? []).map((m) => [m.id, m.name]));

  const fields = (c?: Chore): Field[] => [
    { name: "name", label: "Nome", required: true, maxLength: 120, value: c?.name },
    { name: "level", label: "Nível (1 a 5)", type: "number", min: 1, max: 5, value: c?.level ?? 1 },
    { name: "timeOfDay", label: "Horário", type: "time", value: c?.timeOfDay },
    { name: "defaultAssigneeId", label: "Responsável fixo", type: "select", options: members, value: c?.defaultAssigneeId },
    { name: "rewardDescription", label: "Recompensa proposta", value: c?.rewardDescription },
    { name: "daysOfWeek", label: "Dias (nenhum = todos)", type: "weekdays", value: c?.daysOfWeek },
    { name: "isActive", label: "Ativa", type: "checkbox", value: c?.isActive ?? true },
  ];
  const post = (path: string, body?: unknown) => action.run(() => api(path, { method: "POST", body }));

  function distributeManually(form: HTMLFormElement) {
    const assignments = [...new FormData(form)].filter(([, v]) => v).map(([choreId, v]) => ({ choreId, assignedToId: String(v) }));
    if (assignments.length) post("/chores/assignments/distribute", { date: day, method: "manual", assignments });
  }

  return (
    <>
      <Tabs value={view} onChange={setView} options={{ quadro: "Quadro da semana", tarefas: "Tarefas" }} />
      <Status loading={board.loading || chores.loading} error={board.error ?? chores.error ?? action.error} />

      {view === "quadro" && (
        <>
          <Card title="Dividir tarefas do dia" actions={<input aria-label="Dia" type="date" className={inputClass} value={day} onChange={(e) => e.target.value && setDay(e.target.value)} />}>
            <Button disabled={action.busy} onClick={() => post("/chores/assignments/distribute", { date: day, method: "random" })}>Sortear equilibrando o peso</Button>
            <Disclosure label="Dividir manualmente">
              <form className="space-y-2" onSubmit={(e) => { e.preventDefault(); distributeManually(e.currentTarget); }}>
                {chores.data?.filter((c) => c.isActive).map((c) => (
                  <label key={c.id} className="flex items-center justify-between gap-2 text-sm">
                    {c.name}
                    <select name={c.id} className={`${inputClass} max-w-48`}>
                      <option value="">—</option>
                      {Object.entries(members).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                    </select>
                  </label>
                ))}
                <Button type="submit">Atribuir</Button>
              </form>
            </Disclosure>
          </Card>
          {board.data && (
            <Card
              title={`${date(board.data.from)} a ${date(board.data.to)}`}
              actions={<><Button variant="ghost" onClick={() => setFrom(shift(board.data!.from, -7))}>← Anterior</Button><Button variant="ghost" onClick={() => setFrom(shift(board.data!.from, 7))}>Próxima →</Button></>}
            >
              {Object.entries(board.data.days).map(([d, items]) => (
                <div key={d}>
                  <h3 className="text-sm font-semibold">{new Date(`${d}T12:00:00`).toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "2-digit" })}</h3>
                  <List items={items} empty="—">
                    {(a) => (
                      <Row
                        key={a.id}
                        faded={a.status === "done" || a.status === "skipped"}
                        actions={
                          a.status !== "done" && (!a.assignedToId || a.assignedToId === me.data?.id) && (
                            <>
                              {a.status !== "accepted" && <Button variant="ghost" onClick={() => post(`/chores/assignments/${a.id}/accept`)}>Aceitar</Button>}
                              {a.assignedToId && <Button onClick={() => post(`/chores/assignments/${a.id}/complete`)}>Concluir</Button>}
                              {a.assignedToId && <Button variant="ghost" onClick={() => post(`/chores/assignments/${a.id}/skip`)}>Pular</Button>}
                            </>
                          )
                        }
                      >
                        {a.chore.name}<Badge>{label(STATUS, a.status)}</Badge>
                        <p className="text-sm opacity-60">{[a.assignedTo?.name, a.chore.timeOfDay, `nível ${a.chore.level}`].filter(Boolean).join(" · ")}</p>
                      </Row>
                    )}
                  </List>
                </div>
              ))}
            </Card>
          )}
        </>
      )}

      {view === "tarefas" && (
        <>
          <Card title="Nova tarefa">
            <Form key={couple.data?.members.length} fields={fields()} onSubmit={(body) => post("/chores", body)} />
          </Card>
          <Card title="Tarefas da casa" actions={<Tabs value={sort} onChange={setSort} options={{ time: "Horário", level: "Nível" }} />}>
            <List items={chores.data}>
              {(c) => (
                <Row
                  key={c.id}
                  faded={!c.isActive}
                  actions={
                    <>
                      {c.rewardDescription && !c.rewardApprovedById && c.rewardProposedById !== me.data?.id && <Button onClick={() => post(`/chores/${c.id}/reward/approve`)}>Aprovar recompensa</Button>}
                      <DeleteButton onClick={() => action.run(() => api(`/chores/${c.id}`, { method: "DELETE" }))} />
                    </>
                  }
                >
                  {c.name}<Badge>nível {c.level}</Badge>
                  {c.rewardDescription && <p className="text-sm opacity-60">🎁 {c.rewardDescription} {c.rewardApprovedById ? "(aprovada)" : "(aguardando aprovação)"}</p>}
                  <Disclosure label="Editar">
                    <Form reset={false} fields={fields(c)} onSubmit={(body) => action.run(() => api(`/chores/${c.id}`, { method: "PATCH", body }))} />
                  </Disclosure>
                </Row>
              )}
            </List>
          </Card>
          <Card title="Ideias de recompensa">
            {rewards.data?.length === 0 && <Muted>Sem sugestões cadastradas.</Muted>}
            <ul className="text-sm">{rewards.data?.map((r) => <li key={r.id}>Nível {r.minLevel}+: {r.title}</li>)}</ul>
          </Card>
        </>
      )}
    </>
  );
}
