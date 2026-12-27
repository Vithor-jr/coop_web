"use client";

import { useState } from "react";
import { Tabs } from "../../components/ui";
import { Cycle } from "./cycle";
import { Mood } from "./mood";
import { Sleep } from "./sleep";

export default function Wellbeing() {
  const [view, setView] = useState<"humor" | "sono" | "ciclo">("humor");
  return (
    <>
      <Tabs value={view} onChange={setView} options={{ humor: "Humor", sono: "Sono", ciclo: "Ciclo" }} />
      {view === "humor" ? <Mood /> : view === "sono" ? <Sleep /> : <Cycle />}
    </>
  );
}
