"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api, setTokens } from "../../lib/api";
import { useAction } from "../../lib/hooks";
import { Card, Field, Form, Status, Tabs, Values } from "../../components/ui";

type Mode = "login" | "register" | "forgot" | "reset";

const email: Field = { name: "email", label: "E-mail", type: "email", required: true };
const password: Field = { name: "password", label: "Senha", type: "password", required: true };

const FIELDS: Record<Mode, Field[]> = {
  login: [email, password],
  register: [
    { name: "name", label: "Nome", required: true, minLength: 2, maxLength: 100 },
    { name: "birthDate", label: "Data de nascimento", type: "date", required: true },
    email,
    { name: "phone", label: "Telefone (opcional)", type: "tel", placeholder: "+5592999999999", pattern: "\\+[1-9][0-9]{7,14}" },
    { ...password, label: "Senha (mín. 8)", minLength: 8, maxLength: 72 },
  ],
  forgot: [email],
  reset: [
    { name: "token", label: "Token recebido", required: true },
    { name: "newPassword", label: "Nova senha", type: "password", required: true, minLength: 8, maxLength: 72 },
  ],
};

export default function Login() {
  const [mode, setMode] = useState<Mode>("login");
  const router = useRouter();
  const action = useAction();

  function submit(body: Values) {
    return action.run(
      async () => {
        if (mode === "forgot") return api("/auth/forgot-password", { method: "POST", body });
        if (mode === "reset") return api("/auth/reset-password", { method: "POST", body });
        setTokens(await api(`/auth/${mode}`, { method: "POST", body }));
        router.replace("/");
      },
      mode === "forgot" ? "Se a conta existir, um token foi enviado. Use a aba “Nova senha”." : mode === "reset" ? "Senha alterada. Já pode entrar." : "",
    );
  }

  return (
    <main className="mx-auto w-full max-w-lg space-y-4 p-4 sm:pt-16">
      <h1 className="text-3xl font-bold text-rose-600">Coop</h1>
      <Tabs value={mode} onChange={setMode} options={{ login: "Entrar", register: "Criar conta", forgot: "Esqueci a senha", reset: "Nova senha" }} />
      <Card>
        <Form key={mode} fields={FIELDS[mode]} onSubmit={submit} reset={false} submit={mode === "login" ? "Entrar" : "Enviar"} />
        <Status error={action.error} message={action.message} />
        {action.busy && <p className="text-xs opacity-60">O primeiro acesso pode levar cerca de um minuto enquanto o servidor acorda.</p>}
      </Card>
    </main>
  );
}
