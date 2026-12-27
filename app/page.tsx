"use client";

import Link from "next/link";
import { useApi } from "../lib/hooks";
import { date, dateTime, money, thisMonth } from "../lib/format";
import { Card, List, Row, Status } from "../components/ui";

type Stats = { emergencyFundBalance: number; upcomingBills: { id: string; name: string; amount: string; dueDate: string }[] };

export default function Home() {
  const me = useApi<{ name: string }>("/users/me");
  const agenda = useApi<{ id: string; title: string; dueAt: string }[]>("/agenda", { view: "pending" });
  const stats = useApi<Stats>("/finance/stats", { month: thisMonth() });

  return (
    <>
      <h1 className="text-xl font-semibold">Olá{me.data ? `, ${me.data.name}` : ""}!</h1>
      <Status loading={me.loading} error={me.error ?? agenda.error ?? stats.error} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Card title="Próximos compromissos" actions={<Link href="/agenda" className="text-sm text-rose-600">ver agenda</Link>}>
          <List items={agenda.data?.slice(0, 5)} empty="Nenhum compromisso pendente.">
            {(i) => <Row key={i.id}>{i.title} <span className="text-sm opacity-60">· {dateTime(i.dueAt)}</span></Row>}
          </List>
        </Card>
        <Card title="Contas a vencer" actions={<Link href="/financas" className="text-sm text-rose-600">ver finanças</Link>}>
          <List items={stats.data?.upcomingBills} empty="Nada vencendo nos próximos 15 dias.">
            {(b) => <Row key={b.id}>{b.name} · {money(b.amount)} <span className="text-sm opacity-60">· {date(b.dueDate)}</span></Row>}
          </List>
          {stats.data && <p className="text-sm">Reserva de emergência: <strong>{money(stats.data.emergencyFundBalance)}</strong></p>}
        </Card>
      </div>
    </>
  );
}
