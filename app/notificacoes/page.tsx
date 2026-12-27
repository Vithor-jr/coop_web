"use client";

import { useState } from "react";
import { api } from "../../lib/api";
import { useAction, useApi } from "../../lib/hooks";
import { dateTime } from "../../lib/format";
import { Button, Card, List, Row, Status, Tabs } from "../../components/ui";

type Notification = { id: string; title: string; body: string | null; readAt: string | null; createdAt: string };

export default function Notifications() {
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const list = useApi<Notification[]>("/notifications", { unread: filter === "unread" ? true : undefined, limit: 50 });
  const action = useAction(list.reload);
  return (
    <>
      <Status loading={list.loading} error={list.error ?? action.error} />
      <Card title="Avisos" actions={<Button variant="ghost" onClick={() => action.run(() => api("/notifications/read-all", { method: "POST" }))}>Marcar tudo como lido</Button>}>
        <Tabs value={filter} onChange={setFilter} options={{ all: "Todos", unread: "Não lidos" }} />
        <List items={list.data}>
          {(n) => (
            <Row key={n.id} faded={!!n.readAt} actions={!n.readAt && <Button variant="ghost" onClick={() => action.run(() => api(`/notifications/${n.id}/read`, { method: "POST" }))}>Lido</Button>}>
              {n.title}
              <p className="text-sm opacity-60">{[n.body, dateTime(n.createdAt)].filter(Boolean).join(" · ")}</p>
            </Row>
          )}
        </List>
      </Card>
    </>
  );
}
