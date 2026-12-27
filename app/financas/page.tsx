"use client";

import { useState } from "react";
import { api } from "../../lib/api";
import { useAction, useApi } from "../../lib/hooks";
import { date, label, money, thisMonth, today } from "../../lib/format";
import { Badge, Button, Card, DeleteButton, Disclosure, Field, Form, List, Muted, Row, Status, Tabs, inputClass } from "../../components/ui";

type Tx = { id: string; kind: "income" | "expense"; category: string; description: string; amount: string; occurredOn: string };
type Bill = { id: string; name: string; amount: string; dueDate: string; status: string; isUrgent: boolean; isRecurring: boolean };
type Fund = { balance: number; suggestedTarget: number; progress: number | null; movements: { id: string; type: string; amount: string; note: string | null; occurredOn: string }[] };
type Stats = {
  cashflow: { month: string; income: number; expense: number; balance: number }[];
  averageMonthlyBalance: number;
  expensesByCategory: { category: string; total: number; share: number }[];
};

const CATEGORIES = { salary: "Salário", extra_income: "Renda extra", shopping: "Compras", food: "Alimentação", other: "Outros" };
const BILL = { pending: "Pendente", overdue: "Atrasada", paid: "Paga" };
const amount = (value?: string): Field => ({ name: "amount", label: "Valor (R$)", type: "number", min: 0.01, step: 0.01, required: true, value });

const billFields = (b?: Bill): Field[] => [
  { name: "name", label: "Nome", required: true, maxLength: 120, value: b?.name },
  amount(b?.amount),
  { name: "dueDate", label: "Vencimento", type: "date", required: true, value: b?.dueDate },
  { name: "remindDaysBefore", label: "Lembrar (dias antes)", type: "number", min: 0, max: 60 },
  { name: "isRecurring", label: "Mensal", type: "checkbox", value: b?.isRecurring },
];

export default function Finance() {
  const [view, setView] = useState<"resumo" | "lancamentos" | "contas" | "reserva">("resumo");
  const [month, setMonth] = useState(thisMonth);
  const [kind, setKind] = useState<"income" | "expense">("expense");
  const [sort, setSort] = useState<"due" | "amount" | "urgent">("due");
  const stats = useApi<Stats>(view === "resumo" ? "/finance/stats" : null, { month, months: 6 });
  const txs = useApi<Tx[]>(view === "lancamentos" ? "/finance/transactions" : null, { month, kind });
  const bills = useApi<Bill[]>(view === "contas" ? "/finance/bills" : null, { sort });
  const fund = useApi<Fund>(view === "reserva" ? "/finance/emergency-fund" : null);
  const action = useAction(txs.reload, bills.reload, fund.reload);

  const categories = Object.fromEntries(Object.entries(CATEGORIES).filter(([k]) => ["salary", "extra_income"].includes(k) === (kind === "income")));
  const max = Math.max(1, ...(stats.data?.cashflow.flatMap((c) => [c.income, c.expense]) ?? []));
  const monthInput = <input aria-label="Mês" type="month" className={inputClass} value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} />;

  return (
    <>
      <Tabs value={view} onChange={setView} options={{ resumo: "Resumo", lancamentos: "Entradas e saídas", contas: "Contas", reserva: "Reserva" }} />
      <Status loading={stats.loading || txs.loading || bills.loading || fund.loading} error={stats.error ?? txs.error ?? bills.error ?? fund.error ?? action.error} message={action.message} />

      {view === "resumo" && stats.data && (
        <>
          <Card title="Fluxo de caixa (6 meses)">
            {!stats.data.cashflow.length && <Muted>Registre lançamentos para ver o gráfico.</Muted>}
            {stats.data.cashflow.map((c) => (
              <div key={c.month} className="text-sm">
                <p>{c.month.slice(0, 7).split("-").reverse().join("/")} · saldo {money(c.balance)}</p>
                <div title={`Entradas ${money(c.income)}`} className="h-2 rounded bg-green-600" style={{ width: `${(c.income / max) * 100}%` }} />
                <div title={`Saídas ${money(c.expense)}`} className="mt-1 h-2 rounded bg-rose-600" style={{ width: `${(c.expense / max) * 100}%` }} />
              </div>
            ))}
            <Muted>Verde: entradas. Vermelho: saídas. Saldo médio: {money(stats.data.averageMonthlyBalance)}</Muted>
          </Card>
          <Card title="Gastos por categoria" actions={monthInput}>
            <List items={stats.data.expensesByCategory} empty="Sem gastos no mês.">
              {(e) => <Row key={e.category}>{label(CATEGORIES, e.category)} · {money(e.total)} ({Math.round(e.share * 100)}%)</Row>}
            </List>
          </Card>
        </>
      )}

      {view === "lancamentos" && (
        <>
          <Tabs value={kind} onChange={setKind} options={{ expense: "Saídas", income: "Entradas" }} />
          <Card title={kind === "income" ? "Nova entrada" : "Nova saída"}>
            <Form
              key={kind}
              fields={[
                { name: "description", label: "Descrição", required: true, maxLength: 255 },
                amount(),
                { name: "category", label: "Categoria", type: "select", options: categories, required: true },
                { name: "occurredOn", label: "Data", type: "date", value: today() },
              ]}
              onSubmit={(body) => action.run(() => api("/finance/transactions", { method: "POST", body: { ...body, kind } }), "Registrado.")}
            />
          </Card>
          <Card title="Lançamentos" actions={monthInput}>
            <List items={txs.data}>
              {(t) => (
                <Row key={t.id} actions={<DeleteButton onClick={() => action.run(() => api(`/finance/transactions/${t.id}`, { method: "DELETE" }))} />}>
                  {t.description} · <strong>{money(t.amount)}</strong>
                  <p className="text-sm opacity-60">{label(CATEGORIES, t.category)} · {date(t.occurredOn)}</p>
                  <Disclosure label="Editar">
                    <Form
                      reset={false}
                      fields={[{ name: "description", label: "Descrição", value: t.description }, amount(t.amount)]}
                      onSubmit={(body) => action.run(() => api(`/finance/transactions/${t.id}`, { method: "PATCH", body }))}
                    />
                  </Disclosure>
                </Row>
              )}
            </List>
          </Card>
        </>
      )}

      {view === "contas" && (
        <>
          <Card title="Nova conta">
            <Form fields={billFields()} onSubmit={(body) => action.run(() => api("/finance/bills", { method: "POST", body }), "Conta criada.")} />
          </Card>
          <Card title="Contas" actions={<Tabs value={sort} onChange={setSort} options={{ due: "Prazo", amount: "Valor", urgent: "Urgência" }} />}>
            <List items={bills.data}>
              {(b) => (
                <Row
                  key={b.id}
                  faded={b.status === "paid"}
                  actions={
                    <>
                      {b.status !== "paid" && (
                        <>
                          <Button onClick={() => action.run(() => api(`/finance/bills/${b.id}/pay`, { method: "POST" }), "Paga! A saída foi lançada.")}>Pagar</Button>
                          <Button variant="ghost" onClick={() => action.run(() => api(`/finance/bills/${b.id}/urgent`, { method: b.isUrgent ? "DELETE" : "POST" }))}>
                            {b.isUrgent ? "Tirar urgência" : "Urgente"}
                          </Button>
                        </>
                      )}
                      <DeleteButton onClick={() => action.run(() => api(`/finance/bills/${b.id}`, { method: "DELETE" }))} />
                    </>
                  }
                >
                  {b.name} · <strong>{money(b.amount)}</strong><Badge>{label(BILL, b.status)}</Badge>{b.isUrgent && <Badge>Urgente</Badge>}
                  <p className="text-sm opacity-60">Vence {date(b.dueDate)}{b.isRecurring && " · mensal"}</p>
                  {b.status !== "paid" && (
                    <Disclosure label="Editar">
                      <Form reset={false} fields={billFields(b)} onSubmit={(body) => action.run(() => api(`/finance/bills/${b.id}`, { method: "PATCH", body }))} />
                    </Disclosure>
                  )}
                </Row>
              )}
            </List>
          </Card>
        </>
      )}

      {view === "reserva" && fund.data && (
        <Card title={`Reserva de emergência: ${money(fund.data.balance)}`}>
          {fund.data.progress !== null && (
            <>
              <progress className="w-full accent-rose-600" value={fund.data.progress} max={1} />
              <Muted>Meta sugerida (6 meses de despesas): {money(fund.data.suggestedTarget)}</Muted>
            </>
          )}
          <Form
            submit="Registrar"
            fields={[{ name: "type", label: "Tipo", type: "select", required: true, options: { deposit: "Depósito", withdrawal: "Retirada" } }, amount(), { name: "note", label: "Observação", maxLength: 255 }]}
            onSubmit={(body) => action.run(() => api("/finance/emergency-fund/movements", { method: "POST", body }))}
          />
          <List items={fund.data.movements}>
            {(m) => (
              <Row key={m.id} actions={<DeleteButton onClick={() => action.run(() => api(`/finance/emergency-fund/movements/${m.id}`, { method: "DELETE" }))} />}>
                {m.type === "deposit" ? "+" : "−"} {money(m.amount)} <span className="text-sm opacity-60">{date(m.occurredOn)} {m.note}</span>
              </Row>
            )}
          </List>
        </Card>
      )}
    </>
  );
}
