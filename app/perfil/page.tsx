"use client";

import { api, setTokens } from "../../lib/api";
import { useAction, useApi } from "../../lib/hooks";
import { Button, Card, DeleteButton, Form, Muted, Status } from "../../components/ui";

type Me = { name: string; email: string; phone: string | null; birthDate: string; emailVerified: boolean; phoneVerified: boolean };

export default function Profile() {
  const me = useApi<Me>("/users/me");
  const action = useAction(me.reload);
  const u = me.data;

  function verification(channel: "email" | "phone", title: string) {
    return (
      <Card title={title}>
        <Form
          submit="Verificar"
          fields={[{ name: "code", label: "Código de 6 dígitos", required: true, pattern: "\\d{6}" }]}
          onSubmit={(body) => action.run(() => api(`/auth/verify-${channel}`, { method: "POST", body }), "Verificado!")}
        />
        <Button variant="ghost" onClick={() => action.run(() => api(`/auth/resend-${channel}`, { method: "POST" }), "Código reenviado.")}>Reenviar código</Button>
      </Card>
    );
  }

  return (
    <>
      <Status loading={me.loading} error={me.error ?? action.error} message={action.message} />
      {u && (
        <>
          <Card title="Meus dados">
            <Muted>{u.email}</Muted>
            <Form
              reset={false}
              fields={[
                { name: "name", label: "Nome", value: u.name, minLength: 2 },
                { name: "birthDate", label: "Nascimento", type: "date", value: u.birthDate },
                { name: "phone", label: "Telefone", type: "tel", value: u.phone, pattern: "\\+[1-9][0-9]{7,14}" },
              ]}
              onSubmit={(body) => action.run(() => api("/users/me", { method: "PATCH", body }), "Dados salvos.")}
            />
          </Card>
          {!u.emailVerified && verification("email", "Verificar e-mail")}
          {u.phone && !u.phoneVerified && verification("phone", "Verificar telefone")}
          <Card title="Trocar senha">
            <Form
              fields={[
                { name: "currentPassword", label: "Senha atual", type: "password", required: true },
                { name: "newPassword", label: "Nova senha", type: "password", required: true, minLength: 8, maxLength: 72 },
              ]}
              // a API encerra todas as sessões ao trocar a senha
              onSubmit={(body) =>
                action.run(async () => {
                  await api("/users/me/password", { method: "POST", body });
                  setTokens(null);
                  alert("Senha alterada. Entre novamente.");
                  location.assign("/login");
                })
              }
            />
          </Card>
          <Card title="Conta">
            <DeleteButton
              label="Excluir minha conta"
              onClick={() =>
                action.run(async () => {
                  await api("/users/me", { method: "DELETE" });
                  setTokens(null);
                  location.assign("/login");
                })
              }
            />
          </Card>
        </>
      )}
    </>
  );
}
