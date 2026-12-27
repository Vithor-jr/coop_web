"use client";

import { api } from "../../lib/api";
import { useAction, useApi } from "../../lib/hooks";
import { date, today } from "../../lib/format";
import { Card, DeleteButton, Form, List, Row, Status } from "../../components/ui";

type Log = { sleepDate: string; hoursSlept: string; quality: number | null; bedtime: string | null; wakeTime: string | null };

const show = (l: Log) => [date(l.sleepDate), `${Number(l.hoursSlept)} h`, l.bedtime && l.wakeTime && `${l.bedtime}–${l.wakeTime}`, l.quality && `qualidade ${l.quality}/5`].filter(Boolean).join(" · ");

export function Sleep() {
  const mine = useApi<Log[]>("/sleep");
  const partner = useApi<Log[]>("/sleep/partner");
  const weekly = useApi<{ weekStart: string; avgHours: number; daysLogged: number }[]>("/sleep/weekly");
  const action = useAction(mine.reload, weekly.reload);

  return (
    <>
      <Status loading={mine.loading} error={mine.error ?? action.error} message={action.message} />
      <Card title="Registrar sono">
        <Form
          fields={[
            { name: "sleepDate", label: "Dia em que acordou", type: "date", value: today(), required: true },
            { name: "hoursSlept", label: "Horas dormidas", type: "number", min: 0, max: 24, step: 0.25, required: true },
            { name: "bedtime", label: "Deitou", type: "time" },
            { name: "wakeTime", label: "Acordou", type: "time" },
            { name: "quality", label: "Qualidade (1 a 5)", type: "number", min: 1, max: 5 },
            { name: "sharedWithPartner", label: "Compartilhar com meu par", type: "checkbox" },
          ]}
          onSubmit={(body) => action.run(() => api("/sleep", { method: "PUT", body }), "Registrado.")}
        />
      </Card>
      <Card title="Média semanal">
        <List items={weekly.data}>{(w) => <Row key={w.weekStart}>Semana de {date(w.weekStart)}: {Number(w.avgHours).toFixed(1)} h ({w.daysLogged} dias)</Row>}</List>
      </Card>
      <Card title="Meus registros">
        <List items={mine.data}>
          {(l) => <Row key={l.sleepDate} actions={<DeleteButton onClick={() => action.run(() => api(`/sleep/${l.sleepDate.slice(0, 10)}`, { method: "DELETE" }))} />}>{show(l)}</Row>}
        </List>
      </Card>
      {!!partner.data?.length && (
        <Card title="Compartilhado pelo par">
          <List items={partner.data}>{(l) => <Row key={l.sleepDate}>{show(l)}</Row>}</List>
        </Card>
      )}
    </>
  );
}
