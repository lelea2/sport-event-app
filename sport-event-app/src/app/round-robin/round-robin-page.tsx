"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type {
  RoundRobinPageData,
  RoundRobinPlayer,
  RoundRobinSettings,
} from "@/lib/db";
import styles from "./page.module.css";

type Match = {
  id: string;
  round: number;
  wave: number;
  court: number;
  playerA: RoundRobinPlayer | null;
  playerB: RoundRobinPlayer | null;
};

type PlayerStats = {
  byes: number;
  matches: number;
  name: string;
};

const createPlayerId = () => {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }

  return `RR-${Date.now()}`;
};

function clampPositiveNumber(value: number, fallback: number) {
  return Number.isFinite(value) && value > 0 ? value : fallback;
}

function generateRoundRobin(
  players: RoundRobinPlayer[],
  courtCount: number,
): Match[] {
  if (players.length < 2) {
    return [];
  }

  const courts = Math.max(1, courtCount);
  const playerList: Array<RoundRobinPlayer | null> =
    players.length % 2 === 0 ? [...players] : [...players, null];
  const rounds = playerList.length - 1;
  const matchesPerRound = playerList.length / 2;
  const schedule: Match[] = [];
  let rotating = [...playerList];

  for (let round = 1; round <= rounds; round += 1) {
    for (let index = 0; index < matchesPerRound; index += 1) {
      schedule.push({
        id: `${round}-${index}`,
        round,
        wave: Math.floor(index / courts) + 1,
        court: (index % courts) + 1,
        playerA: rotating[index],
        playerB: rotating[rotating.length - 1 - index],
      });
    }

    rotating = [
      rotating[0],
      rotating[rotating.length - 1],
      ...rotating.slice(1, rotating.length - 1),
    ];
  }

  return schedule;
}

function groupMatchesByRound(schedule: Match[]) {
  return schedule.reduce<Record<number, Match[]>>((rounds, match) => {
    rounds[match.round] ??= [];
    rounds[match.round].push(match);
    return rounds;
  }, {});
}

function getPlayerStats(players: RoundRobinPlayer[], schedule: Match[]) {
  const stats = new Map<string, PlayerStats>();

  for (const player of players) {
    stats.set(player.id, { byes: 0, matches: 0, name: player.name });
  }

  for (const match of schedule) {
    if (match.playerA && match.playerB) {
      stats.get(match.playerA.id)!.matches += 1;
      stats.get(match.playerB.id)!.matches += 1;
      continue;
    }

    const byePlayer = match.playerA ?? match.playerB;
    if (byePlayer) {
      stats.get(byePlayer.id)!.byes += 1;
    }
  }

  return Array.from(stats.values());
}

function getWarnings(
  players: RoundRobinPlayer[],
  settings: RoundRobinSettings,
  schedule: Match[],
) {
  const warnings: string[] = [];
  const maxMatchesPerRound = Math.ceil(players.length / 2);

  if (!settings.name.trim()) {
    warnings.push("Event name is missing.");
  }

  if (players.length < 4) {
    warnings.push("Round robin works better with at least 4 players.");
  }

  if (players.length % 2 !== 0) {
    warnings.push("Odd player count: one player gets a bye each round.");
  }

  if (settings.courts < maxMatchesPerRound) {
    warnings.push(
      `${maxMatchesPerRound} matches may be needed per round, so this schedule uses waves across ${settings.courts} court(s).`,
    );
  }

  const matchupKeys = new Set<string>();

  for (const match of schedule) {
    if (!match.playerA || !match.playerB) {
      continue;
    }

    const key = [match.playerA.id, match.playerB.id].sort().join(":");
    if (matchupKeys.has(key)) {
      warnings.push(
        `Duplicate matchup detected: ${match.playerA.name} vs ${match.playerB.name}.`,
      );
    }

    matchupKeys.add(key);
  }

  return [...new Set(warnings)];
}

function getScheduleSummary(
  players: RoundRobinPlayer[],
  settings: RoundRobinSettings,
  schedule: Match[],
) {
  const playableMatches = schedule.filter(
    (match) => match.playerA && match.playerB,
  ).length;
  const roundCount = Object.keys(groupMatchesByRound(schedule)).length;
  const maxWave = schedule.reduce((value, match) => Math.max(value, match.wave), 0);

  return {
    playableMatches,
    roundCount,
    totalMinutes: roundCount * maxWave * settings.matchMinutes,
  };
}

export default function RoundRobinPage({
  players: initialPlayers,
  settings: initialSettings,
}: RoundRobinPageData) {
  const [settings, setSettings] =
    useState<RoundRobinSettings>(initialSettings);
  const [players, setPlayers] = useState<RoundRobinPlayer[]>(initialPlayers);
  const [playerName, setPlayerName] = useState("");

  const schedule = useMemo(
    () => generateRoundRobin(players, settings.courts),
    [players, settings.courts],
  );
  const rounds = useMemo(() => groupMatchesByRound(schedule), [schedule]);
  const warnings = useMemo(
    () => getWarnings(players, settings, schedule),
    [players, settings, schedule],
  );
  const playerStats = useMemo(
    () => getPlayerStats(players, schedule),
    [players, schedule],
  );
  const summary = useMemo(
    () => getScheduleSummary(players, settings, schedule),
    [players, settings, schedule],
  );

  function addPlayer() {
    const name = playerName.trim();
    if (!name) {
      return;
    }

    setPlayers((current) => [...current, { id: createPlayerId(), name }]);
    setPlayerName("");
  }

  function removePlayer(id: string) {
    setPlayers((current) => current.filter((player) => player.id !== id));
  }

  function updateNumberSetting(
    key: "courts" | "gamesPerMatch" | "matchMinutes",
    value: number,
  ) {
    setSettings((current) => ({
      ...current,
      [key]: clampPositiveNumber(value, current[key]),
    }));
  }

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div>
          <Link className={styles.backLink} href="/">
            Team registration
          </Link>
          <p className={styles.eyebrow}>Round Robin Schedule</p>
          <h1>{settings.name || "Untitled round robin"}</h1>
        </div>
        <div className={styles.summaryGrid} aria-label="Schedule summary">
          <span>
            <strong>{summary.roundCount}</strong>
            Rounds
          </span>
          <span>
            <strong>{summary.playableMatches}</strong>
            Matches
          </span>
          <span>
            <strong>{summary.totalMinutes}</strong>
            Minutes
          </span>
        </div>
      </header>

      <section className={styles.workspace}>
        <aside className={styles.controls}>
          <section className={styles.panel}>
            <div className={styles.sectionHeader}>
              <h2>Event Setup</h2>
            </div>

            <label className={styles.field}>
              <span>Event name</span>
              <input
                value={settings.name}
                onChange={(event) =>
                  setSettings((current) => ({
                    ...current,
                    name: event.target.value,
                  }))
                }
              />
            </label>

            <div className={styles.numberGrid}>
              <label className={styles.field}>
                <span>Courts</span>
                <input
                  min={1}
                  type="number"
                  value={settings.courts}
                  onChange={(event) =>
                    updateNumberSetting("courts", Number(event.target.value))
                  }
                />
              </label>
              <label className={styles.field}>
                <span>Games per match</span>
                <input
                  min={1}
                  type="number"
                  value={settings.gamesPerMatch}
                  onChange={(event) =>
                    updateNumberSetting(
                      "gamesPerMatch",
                      Number(event.target.value),
                    )
                  }
                />
              </label>
              <label className={styles.field}>
                <span>Match minutes</span>
                <input
                  min={1}
                  type="number"
                  value={settings.matchMinutes}
                  onChange={(event) =>
                    updateNumberSetting("matchMinutes", Number(event.target.value))
                  }
                />
              </label>
            </div>
          </section>

          <section className={styles.panel}>
            <div className={styles.sectionHeader}>
              <h2>Players</h2>
              <span>{players.length}</span>
            </div>

            <div className={styles.addPlayer}>
              <input
                placeholder="Player name"
                value={playerName}
                onChange={(event) => setPlayerName(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    addPlayer();
                  }
                }}
              />
              <button onClick={addPlayer} type="button">
                Add
              </button>
            </div>

            <ul className={styles.playerList}>
              {players.map((player) => (
                <li key={player.id}>
                  <span>{player.name}</span>
                  <button onClick={() => removePlayer(player.id)} type="button">
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          </section>

          <section className={styles.panel}>
            <div className={styles.sectionHeader}>
              <h2>Warnings</h2>
              <span>{warnings.length}</span>
            </div>
            {warnings.length ? (
              <ul className={styles.warningList}>
                {warnings.map((warning) => (
                  <li key={warning}>{warning}</li>
                ))}
              </ul>
            ) : (
              <p className={styles.emptyState}>No schedule issues detected.</p>
            )}
          </section>
        </aside>

        <section className={styles.schedulePanel}>
          <div className={styles.sectionHeader}>
            <h2>Generated Schedule</h2>
            <span>{settings.gamesPerMatch} game(s) per match</span>
          </div>

          {schedule.length ? (
            <div className={styles.roundList}>
              {Object.entries(rounds).map(([round, matches]) => (
                <section className={styles.round} key={round}>
                  <h3>Round {round}</h3>
                  <div className={styles.matchGrid}>
                    {matches.map((match) => (
                      <article
                        className={
                          match.playerA && match.playerB
                            ? styles.match
                            : `${styles.match} ${styles.byeMatch}`
                        }
                        key={match.id}
                      >
                        <span className={styles.matchMeta}>
                          Wave {match.wave} · Court {match.court}
                        </span>
                        <strong>
                          {match.playerA?.name ?? "Bye"} vs{" "}
                          {match.playerB?.name ?? "Bye"}
                        </strong>
                      </article>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          ) : (
            <p className={styles.emptyState}>
              Add at least two players to generate a schedule.
            </p>
          )}
        </section>

        <aside className={styles.statsPanel}>
          <div className={styles.sectionHeader}>
            <h2>Fairness</h2>
          </div>
          <ul className={styles.statsList}>
            {playerStats.map((stat) => (
              <li key={stat.name}>
                <span>{stat.name}</span>
                <strong>{stat.matches} matches</strong>
                <small>{stat.byes} bye(s)</small>
              </li>
            ))}
          </ul>
        </aside>
      </section>
    </main>
  );
}
