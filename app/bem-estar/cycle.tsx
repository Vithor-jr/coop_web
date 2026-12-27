"use client";

import { api } from "../../lib/api";
import { useAction, useApi } from "../../lib/hooks";
import { date, label, today } from "../../lib/format";
import { Card, DeleteButton, Form, List, Muted, Row, Status } from "../../components/ui";

type Period = { id: string; startDate: string; endDate: string | null };
type Log = { logDate: string; flow: string | null; symptoms: string[] };
type Prediction = { enoughData: boolean; message?: string; averageCycleDays?: number; nextPredictedStart?: string; daysUntilNext?: number; note?: string };

const FLOW = { none: "Sem fluxo", light: "Leve", medium: "Médio", heavy: "Intenso" };
const show = (l: Log) => [date(l.logDate), label(FLOW, l.flow), l.symptoms.join(", ")].filter(Boolean).join(" · ");

export function Cycle() {
  const periods = useApi<Period[]>("/cycle/periods");
  const logs = useApi<Log[]>("/cycle/logs");
  const prediction = useApi<Prediction>("/cycle/prediction");
  const partner = useApi<Log[]>("/cycle/partner");
  const action = useAction(periods.reload, logs.reload, prediction.reload);
  const p = prediction.data;

  return (
    <>
      <Status loading={periods.loading} error={periods.error ?? action.error} message={action.message} />
      {p && (
        <Card title="Previsão">
          {p.enoughData ? (
            <p>Próximo ciclo por volta de <strong>{date(p.nextPredictedStart)}</strong> (média de {p.averageCycleDays} dias).</p>
          ) : (
            <p>{p.message}</p>
          )}
          {p.note && <Muted>{p.note}</Muted>}
        </Card>
      )}
      <Card title="Registrar ciclo">
        <Form
          fields={[{ name: "startDate", label: "Início", type: "date", required: true }, { name: "endDate", label: "Fim", type: "date" }]}
          onSubmit={(body) => action.run(() => api("/cycle/periods", { method: "PUT", body }), "Registrado.")}
        />
        <List items={periods.data}>
          {(c) => (
            <Row key={c.id} actions={<DeleteButton onClick={() => action.run(() => api(`/cycle/periods/${c.id}`, { method: "DELETE" }))} />}>
              {date(c.startDate)} {c.endDate && `a ${date(c.endDate)}`}
            </Row>
          )}
        </List>
      </Card>
      <Card title="Diário">
        <Form
          fields={[
            { name: "logDate", label: "Dia", type: "date", value: today(), required: true },
            { name: "flow", label: "Fluxo", type: "select", options: FLOW },
            { name: "symptoms", label: "Sintomas (separe por vírgula)", type: "tags" },
            { name: "sharedWithPartner", label: "Compartilhar este dia com meu par", type: "checkbox" },
          ]}
          onSubmit={(body) => action.run(() => api("/cycle/logs", { method: "PUT", body }), "Registrado.")}
        />
        <List items={logs.data}>{(l) => <Row key={l.logDate}>{show(l)}</Row>}</List>
      </Card>
      {!!partner.data?.length && (
        <Card title="Compartilhado pelo par">
          <List items={partner.data}>{(l) => <Row key={l.logDate}>{show(l)}</Row>}</List>
        </Card>
      )}
      <Card title="Privacidade">
        <DeleteButton
          label="Apagar todos os meus dados de ciclo"
          onClick={() => action.run(() => api("/cycle/data", { method: "DELETE" }), "Dados apagados.")}
        />
      </Card>
    </>
  );
}
