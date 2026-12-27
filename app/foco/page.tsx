"use client";

import { useEffect, useState } from "react";
import { api } from "../../lib/api";
import { useAction, useApi } from "../../lib/hooks";
import { dateTime, label } from "../../lib/format";
import { Button, Card, Form, List, Row, Status } from "../../components/ui";

type Session = { id: string; label: string | null; plannedMinutes: number; status: string; startedAt: string };
type History = { focusedMinutes: number; completed: number; sessions: Session[] };

const STATUS = { running: "em andamento", completed: "concluída", interrupted: "interrompida" };

function Timer({ session }: { session: Session }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const left = Math.max(0, Math.round((new Date(session.startedAt).getTime() + session.plannedMinutes * 60000 - now) / 1000));
  return <p className="font-mono text-5xl">{Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}</p>;
}

export default function Focus() {
  const active = useApi<Session | null>("/focus/active");
  const history = useApi<History>("/focus");
  const action = useAction(active.reload, history.reload);
  const s = active.data;
  const finish = (interrupted: boolean) => action.run(() => api(`/focus/${s!.id}/finish`, { method: "POST", body: { interrupted } }));

  return (
    <>
      <Status loading={active.loading} error={active.error ?? history.error ?? action.error} />
      {s ? (
        <Card title={s.label ?? "Foco"}>
          <Timer session={s} />
          <div className="flex gap-2">
            <Button onClick={() => finish(false)}>Concluir</Button>
            <Button variant="ghost" onClick={() => finish(true)}>Interromper</Button>
          </div>
        </Card>
      ) : (
        !active.loading && (
          <Card title="Começar sessão">
            <Form
              submit="Iniciar"
              fields={[{ name: "label", label: "No que vai focar", maxLength: 100 }, { name: "plannedMinutes", label: "Minutos", type: "number", min: 1, max: 720, value: 25, required: true }]}
              onSubmit={(body) => action.run(() => api("/focus", { method: "POST", body }))}
            />
          </Card>
        )
      )}
      {history.data && (
        <Card title={`${history.data.focusedMinutes} min focados · ${history.data.completed} sessões concluídas`}>
          <List items={history.data.sessions}>
            {(h) => <Row key={h.id}>{h.label ?? "Foco"} <span className="text-sm opacity-60">· {h.plannedMinutes} min · {label(STATUS, h.status)} · {dateTime(h.startedAt)}</span></Row>}
          </List>
        </Card>
      )}
    </>
  );
}
