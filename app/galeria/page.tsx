"use client";

import { FormEvent, useEffect, useState } from "react";
import { api, apiBlob } from "../../lib/api";
import { useAction, useApi } from "../../lib/hooks";
import { date } from "../../lib/format";
import { Button, Card, DeleteButton, Disclosure, Form, List, Muted, Row, Status, inputClass } from "../../components/ui";

type Album = { id: string; name: string };
type GFile = { id: string; kind: "photo" | "video"; caption: string | null; takenAt: string | null; albumId: string | null };

/** O conteúdo exige o token, então não dá para apontar <img src> direto para a API. */
function Media({ file }: { file: GFile }) {
  const [url, setUrl] = useState<string>();
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState(file.kind === "photo"); // vídeos só baixam quando pedidos

  useEffect(() => {
    if (!open) return;
    let alive = true;
    let created = "";
    apiBlob(`/gallery/files/${file.id}/content`)
      .then((b) => {
        if (alive) setUrl((created = URL.createObjectURL(b)));
      })
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
      if (created) URL.revokeObjectURL(created);
    };
  }, [file.id, open]);

  if (!open) return <Button variant="ghost" onClick={() => setOpen(true)}>▶ Carregar vídeo</Button>;
  if (failed) return <Muted>Arquivo indisponível no servidor.</Muted>;
  if (!url) return <div className="h-40 animate-pulse rounded-lg bg-black/10 dark:bg-white/10" />;
  return file.kind === "video" ? (
    <video src={url} controls className="max-h-64 w-full rounded-lg" />
  ) : (
    // eslint-disable-next-line @next/next/no-img-element -- blob local, next/image não se aplica
    <img src={url} alt={file.caption ?? "Foto"} className="h-40 w-full rounded-lg object-cover" />
  );
}

export default function Gallery() {
  const [albumId, setAlbumId] = useState("");
  const albums = useApi<Album[]>("/gallery/albums");
  const files = useApi<GFile[]>("/gallery/files", { albumId });
  const action = useAction(albums.reload, files.reload);

  async function upload(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const body = new FormData(form);
    for (const key of ["albumId", "caption", "takenAt"]) if (!body.get(key)) body.delete(key);
    const file = body.get("file") as File;
    const ok = await action.run(async () => {
      if (file.size > 100 * 1024 * 1024) throw new Error("O arquivo passa de 100 MB.");
      await api("/gallery/files", { method: "POST", body });
    }, "Enviado.");
    if (ok) form.reset();
  }

  const albumOptions = albums.data?.map((a) => <option key={a.id} value={a.id}>{a.name}</option>);

  return (
    <>
      <Status loading={files.loading} error={albums.error ?? files.error ?? action.error} message={action.message} />
      <Card title="Enviar foto ou vídeo">
        <form onSubmit={upload} className="grid gap-3 sm:grid-cols-2">
          <input name="file" type="file" accept="image/*,video/mp4,video/quicktime,video/webm" required className={inputClass} />
          <select name="albumId" aria-label="Álbum" className={inputClass}><option value="">Sem álbum</option>{albumOptions}</select>
          <input name="caption" placeholder="Legenda" className={inputClass} />
          <input name="takenAt" type="date" aria-label="Data da foto" className={inputClass} />
          <Button type="submit" disabled={action.busy}>{action.busy ? "Enviando…" : "Enviar"}</Button>
        </form>
      </Card>
      <Card title="Álbuns">
        <List items={albums.data}>
          {(a) => (
            <Row
              key={a.id}
              actions={
                <DeleteButton
                  onClick={() =>
                    action.run(async () => {
                      await api(`/gallery/albums/${a.id}`, { method: "DELETE" });
                      if (albumId === a.id) setAlbumId("");
                    })
                  }
                />
              }
            >
              {a.name}
            </Row>
          )}
        </List>
        <Form submit="Criar álbum" fields={[{ name: "name", label: "Nome", required: true, maxLength: 120 }]} onSubmit={(body) => action.run(() => api("/gallery/albums", { method: "POST", body }))} />
      </Card>
      <Card title="Memórias" actions={<select aria-label="Filtrar álbum" className={inputClass} value={albumId} onChange={(e) => setAlbumId(e.target.value)}><option value="">Todos os álbuns</option>{albumOptions}</select>}>
        {files.data?.length === 0 && <Muted>Nenhum arquivo ainda.</Muted>}
        <div className="grid gap-3 sm:grid-cols-3">
          {files.data?.map((f) => (
            <figure key={f.id} className="space-y-1">
              <Media file={f} />
              <figcaption className="text-sm">{f.caption} <span className="opacity-60">{date(f.takenAt)}</span></figcaption>
              <DeleteButton onClick={() => action.run(() => api(`/gallery/files/${f.id}`, { method: "DELETE" }))} />
              <Disclosure label="Editar legenda">
                <Form reset={false} fields={[{ name: "caption", label: "Legenda", value: f.caption }]} onSubmit={(body) => action.run(() => api(`/gallery/files/${f.id}`, { method: "PATCH", body }))} />
              </Disclosure>
            </figure>
          ))}
        </div>
      </Card>
    </>
  );
}
