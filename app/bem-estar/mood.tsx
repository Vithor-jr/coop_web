"use client";

import { api } from "../../lib/api";
import { useAction, useApi } from "../../lib/hooks";
import { dateTime } from "../../lib/format";
import { Card, DeleteButton, Form, List, Muted, Row, Status } from "../../components/ui";

type Log = { id: string; mood: number; emotions: string[]; note: string | null; loggedAt: string };

const MOODS = { "5": "😄 Ótimo", "4": "🙂 Bem", "3": "😐 Normal", "2": "🙁 Mal", "1": "😢 Péssimo" };
const show = (l: Log) => (
  <>
    {MOODS[String(l.mood) as keyof typeof MOODS]} <span className="text-sm opacity-60">· {dateTime(l.loggedAt)}</span>
    <p className="text-sm">{[l.emotions.join(", "), l.note].filter(Boolean).join(" · ")}</p>
  </>
);

export function Mood() {
  const mine = useApi<Log[]>("/mood");
  const partner = useApi<{ partner: { name: string } | null; logs: Log[] }>("/mood/partner");
  const summary = useApi<{ count: number; average: number | null; topEmotions: { emotion: string; count: number }[] }>("/mood/summary");
  const action = useAction(mine.reload, summary.reload);

  return (
    <>
      <Status loading={mine.loading} error={mine.error ?? action.error} message={action.message} />
      <Card title="Como você está?">
        <Form
          fields={[
            { name: "mood", label: "Humor", type: "select", options: MOODS, required: true },
            { name: "emotions", label: "Emoções (separe por vírgula)", type: "tags" },
            { name: "note", label: "Nota", type: "textarea" },
            { name: "sharedWithPartner", label: "Compartilhar com meu par", type: "checkbox", value: true },
          ]}
          onSubmit={(body) => action.run(() => api("/mood", { method: "POST", body: { ...body, mood: Number(body.mood) } }), "Registrado.")}
        />
      </Card>
      {summary.data && summary.data.count > 0 && (
        <Card title="Últimos 30 dias">
          <Muted>
            Média {summary.data.average} em {summary.data.count} registros. {summary.data.topEmotions.map((e) => `${e.emotion} (${e.count})`).join(", ")}
          </Muted>
        </Card>
      )}
      <Card title="Meus registros">
        <List items={mine.data}>
          {(l) => <Row key={l.id} actions={<DeleteButton onClick={() => action.run(() => api(`/mood/${l.id}`, { method: "DELETE" }))} />}>{show(l)}</Row>}
        </List>
      </Card>
      {partner.data?.partner && (
        <Card title={`Compartilhado por ${partner.data.partner.name}`}>
          <List items={partner.data.logs}>{(l) => <Row key={l.id}>{show(l)}</Row>}</List>
        </Card>
      )}
    </>
  );
}
