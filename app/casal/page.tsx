"use client";

import { useState } from "react";
import { api } from "../../lib/api";
import { useAction, useApi } from "../../lib/hooks";
import { date, dateTime } from "../../lib/format";
import { Button, Card, DeleteButton, Form, List, Muted, Row, Status } from "../../components/ui";

type Couple = { complete: boolean; members: { id: string; name: string; birthDate: string }[] };

export default function CouplePage() {
  const couple = useApi<Couple>("/couple");
  const action = useAction(couple.reload);
  const [invite, setInvite] = useState<{ code: string; expiresAt: string }>();

  return (
    <>
      <Status loading={couple.loading} error={couple.error ?? action.error} message={action.message} />
      <Card title="Nosso casal">
        <List items={couple.data?.members}>{(m) => <Row key={m.id}>{m.name} <span className="text-sm opacity-60">· {date(m.birthDate)}</span></Row>}</List>
        {couple.data?.complete && (
          <DeleteButton
            label="Sair do vínculo"
            question="Sair do vínculo? Os dados compartilhados ficam com o casal e você começa do zero."
            onClick={() => action.run(() => api("/couple/membership", { method: "DELETE" }), "Vínculo encerrado.")}
          />
        )}
      </Card>
      {couple.data && !couple.data.complete && (
        <>
          <Card title="Convidar">
            <Button disabled={action.busy} onClick={() => action.run(async () => setInvite(await api("/couple/invite", { method: "POST" })))}>Gerar código</Button>
            {invite && (
              <>
                <p className="font-mono text-3xl tracking-widest">{invite.code}</p>
                <Muted>Válido até {dateTime(invite.expiresAt)}</Muted>
              </>
            )}
          </Card>
          <Card title="Tenho um código">
            <Muted>Ao entrar no casal de outra pessoa, os dados que você criou sozinho(a) são apagados.</Muted>
            <Form
              submit="Vincular"
              fields={[{ name: "code", label: "Código", required: true, minLength: 8, maxLength: 8 }]}
              onSubmit={(body) => action.run(() => api("/couple/join", { method: "POST", body }), "Contas vinculadas!")}
            />
          </Card>
        </>
      )}
    </>
  );
}
