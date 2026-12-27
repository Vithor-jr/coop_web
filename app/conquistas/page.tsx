"use client";

import { useApi } from "../../lib/hooks";
import { date } from "../../lib/format";
import { Card, List, Row, Status } from "../../components/ui";

type Achievements = { totalPoints: number; items: { id: string | number; name: string; description: string | null; points: number; unlocked: boolean; unlockedAt: string | null }[] };

export default function AchievementsPage() {
  const a = useApi<Achievements>("/achievements");
  return (
    <>
      <Status loading={a.loading} error={a.error} />
      {a.data && (
        <Card title={`${a.data.totalPoints} pontos`}>
          <List items={a.data.items}>
            {(i) => (
              <Row key={i.id} faded={!i.unlocked}>
                {i.unlocked ? "🏆" : "🔒"} {i.name} <span className="text-sm opacity-60">· {i.points} pts</span>
                <p className="text-sm opacity-60">{i.description} {i.unlockedAt && `· ${date(i.unlockedAt)}`}</p>
              </Row>
            )}
          </List>
        </Card>
      )}
    </>
  );
}
