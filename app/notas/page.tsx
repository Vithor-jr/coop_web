"use client";

import { api } from "../../lib/api";
import { useAction, useApi } from "../../lib/hooks";
import { Button, Card, DeleteButton, Disclosure, Field, Form, List, Row, Status } from "../../components/ui";

type Note = { id: string; title: string | null; content: string; isShared: boolean; isPinned: boolean };

const fields = (n?: Note): Field[] => [
  { name: "title", label: "Título", maxLength: 150, value: n?.title },
  { name: "content", label: "Anotação", type: "textarea", required: true, value: n?.content },
  { name: "isShared", label: "Compartilhar com meu par", type: "checkbox", value: n?.isShared ?? true },
];

export default function Notes() {
  const notes = useApi<Note[]>("/notes");
  const action = useAction(notes.reload);
  return (
    <>
      <Status loading={notes.loading} error={notes.error ?? action.error} />
      <Card title="Nova nota">
        <Form fields={fields()} onSubmit={(body) => action.run(() => api("/notes", { method: "POST", body }))} />
      </Card>
      <Card title="Notas">
        <List items={notes.data}>
          {(n) => (
            <Row
              key={n.id}
              actions={
                <>
                  <Button variant="ghost" onClick={() => action.run(() => api(`/notes/${n.id}`, { method: "PATCH", body: { isPinned: !n.isPinned } }))}>{n.isPinned ? "Desafixar" : "Fixar"}</Button>
                  <DeleteButton onClick={() => action.run(() => api(`/notes/${n.id}`, { method: "DELETE" }))} />
                </>
              }
            >
              <strong>{n.isPinned && "📌 "}{n.title}</strong> {!n.isShared && "🔒"}
              <p className="whitespace-pre-wrap text-sm">{n.content}</p>
              <Disclosure label="Editar">
                <Form reset={false} fields={fields(n)} onSubmit={(body) => action.run(() => api(`/notes/${n.id}`, { method: "PATCH", body }))} />
              </Disclosure>
            </Row>
          )}
        </List>
      </Card>
    </>
  );
}
