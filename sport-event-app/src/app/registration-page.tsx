"use client";

import { type FormEvent, useMemo, useState } from "react";
import Link from "next/link";
import type { RegistrationPageData, Tournament } from "@/lib/db";
import styles from "./page.module.css";

type Registration = {
  tournamentId: string;
  userId: string;
  userName: string;
  availability: string[];
  attendance: "single" | "double";
  teamId?: string;
};

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

function canAccessTournament(
  tournament: Tournament,
  socialGroupId: string,
) {
  return (
    !tournament.allowedSocialGroupIds ||
    tournament.allowedSocialGroupIds.includes(socialGroupId)
  );
}

function formatTournamentTime(tournament: Tournament) {
  return `${dateFormatter.format(new Date(tournament.startTime))} - ${dateFormatter.format(
    new Date(tournament.endTime),
  )}`;
}

export default function RegistrationPage({
  availabilityOptions,
  loggedInUser,
  tournaments,
}: RegistrationPageData) {
  const defaultAvailability = availabilityOptions[0] ?? "";
  const [selectedTournamentId, setSelectedTournamentId] = useState(
    tournaments[0]?.id ?? "",
  );
  const [availability, setAvailability] = useState<string[]>(
    defaultAvailability ? [defaultAvailability] : [],
  );
  const [attendance, setAttendance] = useState<Registration["attendance"]>(
    "single",
  );
  const [selectedTeamId, setSelectedTeamId] = useState<string>("");
  const [registrations, setRegistrations] = useState<Registration[]>([]);

  const selectedTournament = useMemo(
    () =>
      tournaments.find((tournament) => tournament.id === selectedTournamentId) ??
      tournaments[0],
    [selectedTournamentId, tournaments],
  );

  const selectedRegistration = registrations.find(
    (registration) => registration.tournamentId === selectedTournament?.id,
  );

  const joinedTournaments = tournaments.filter((tournament) =>
    registrations.some((registration) => registration.tournamentId === tournament.id),
  );

  if (!selectedTournament) {
    return (
      <main className={styles.app}>
        <section className={styles.detailPanel}>
          <p className={styles.emptyState}>No tournaments are available.</p>
        </section>
      </main>
    );
  }

  const isSelectedAvailable = canAccessTournament(
    selectedTournament,
    loggedInUser.socialGroup.id,
  );

  function selectTournament(tournament: Tournament) {
    if (!canAccessTournament(tournament, loggedInUser.socialGroup.id)) {
      return;
    }

    setSelectedTournamentId(tournament.id);
    setAvailability(defaultAvailability ? [defaultAvailability] : []);
    setAttendance("single");
    setSelectedTeamId("");
  }

  function toggleAvailability(option: string) {
    setAvailability((current) => {
      if (current.includes(option)) {
        const next = current.filter((item) => item !== option);
        return next.length ? next : current;
      }

      return [...current, option];
    });
  }

  function submitRegistration(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const registration: Registration = {
      tournamentId: selectedTournament.id,
      userId: loggedInUser.id,
      userName: loggedInUser.name,
      availability,
      attendance,
      teamId: attendance === "double" ? selectedTeamId || undefined : undefined,
    };

    setRegistrations((current) => [
      ...current.filter((item) => item.tournamentId !== selectedTournament.id),
      registration,
    ]);
  }

  return (
    <main className={styles.app}>
      <header className={styles.header}>
        <div>
          <Link className={styles.scheduleLink} href="/round-robin">
            Round robin schedule
          </Link>
          <p className={styles.eyebrow}>Team Registration</p>
          <h1>Find a tournament and claim your spot.</h1>
        </div>
        <section className={styles.userPanel} aria-label="Logged in user">
          <span>{loggedInUser.name}</span>
          <strong>{loggedInUser.id}</strong>
          <small>{loggedInUser.socialGroup.name}</small>
        </section>
      </header>

      <section className={styles.layout}>
        <aside className={styles.tournamentList} aria-label="Available tournaments">
          <div className={styles.sectionHeading}>
            <h2>Tournaments</h2>
            <span>{tournaments.length} listed</span>
          </div>

          <div className={styles.listItems}>
            {tournaments.map((tournament) => {
              const isAvailable = canAccessTournament(
                tournament,
                loggedInUser.socialGroup.id,
              );
              const isSelected = tournament.id === selectedTournament.id;
              const isRegistered = registrations.some(
                (registration) => registration.tournamentId === tournament.id,
              );

              return (
                <button
                  className={`${styles.tournamentButton} ${
                    isSelected ? styles.selectedTournament : ""
                  }`}
                  disabled={!isAvailable}
                  key={tournament.id}
                  onClick={() => selectTournament(tournament)}
                  type="button"
                >
                  <span className={styles.tournamentTopline}>
                    <strong>{tournament.name}</strong>
                    <span>{tournament.sport}</span>
                  </span>
                  <span>{formatTournamentTime(tournament)}</span>
                  <span className={styles.statusRow}>
                    <small>{tournament.location}</small>
                    {isRegistered ? (
                      <em className={styles.registeredPill}>Signed up</em>
                    ) : null}
                    {!isAvailable ? <em>Not available</em> : null}
                  </span>
                </button>
              );
            })}
          </div>
        </aside>

        <section className={styles.detailPanel}>
          <div className={styles.tournamentSummary}>
            <div>
              <p className={styles.eyebrow}>{selectedTournament.sport}</p>
              <h2>{selectedTournament.name}</h2>
              <p>{selectedTournament.description}</p>
            </div>
            <dl>
              <div>
                <dt>Time</dt>
                <dd>{formatTournamentTime(selectedTournament)}</dd>
              </div>
              <div>
                <dt>Location</dt>
                <dd>{selectedTournament.location}</dd>
              </div>
              <div>
                <dt>Access</dt>
                <dd>
                  {isSelectedAvailable
                    ? "Available for your group"
                    : "Restricted to another group"}
                </dd>
              </div>
            </dl>
          </div>

          {selectedRegistration ? (
            <div className={styles.successNotice} role="status">
              <strong>You are signed up for this tournament.</strong>
              <span>
                Availability: {selectedRegistration.availability.join(", ")}.
                Attendance: {selectedRegistration.attendance}.
              </span>
            </div>
          ) : null}

          <form className={styles.registrationForm} onSubmit={submitRegistration}>
            <div className={styles.formHeader}>
              <h2>Registration</h2>
              <span>{isSelectedAvailable ? "Ready" : "Unavailable"}</span>
            </div>

            <label className={styles.field}>
              <span>Name</span>
              <input readOnly type="text" value={loggedInUser.name} />
            </label>

            <fieldset className={styles.fieldset}>
              <legend>Availability</legend>
              <div className={styles.optionGrid}>
                {availabilityOptions.map((option) => (
                  <label className={styles.checkOption} key={option}>
                    <input
                      checked={availability.includes(option)}
                      onChange={() => toggleAvailability(option)}
                      type="checkbox"
                    />
                    <span>{option}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <fieldset className={styles.fieldset}>
              <legend>Preferred attendance</legend>
              <div className={styles.segmentedControl}>
                <label>
                  <input
                    checked={attendance === "single"}
                    name="attendance"
                    onChange={() => {
                      setAttendance("single");
                      setSelectedTeamId("");
                    }}
                    type="radio"
                  />
                  <span>Single</span>
                </label>
                <label>
                  <input
                    checked={attendance === "double"}
                    name="attendance"
                    onChange={() => setAttendance("double")}
                    type="radio"
                  />
                  <span>Double / team</span>
                </label>
              </div>
            </fieldset>

            <fieldset
              className={styles.fieldset}
              disabled={attendance === "single"}
            >
              <legend>Teams you can join</legend>
              <div className={styles.teamGrid}>
                {selectedTournament.teams.map((team) => {
                  const hasSpace = team.memberIds.length < team.capacity;
                  const isJoined = selectedTeamId === team.id;

                  return (
                    <label
                      className={`${styles.teamOption} ${
                        isJoined ? styles.selectedTeam : ""
                      }`}
                      key={team.id}
                    >
                      <input
                        checked={isJoined}
                        disabled={!hasSpace}
                        name="team"
                        onChange={() => setSelectedTeamId(team.id)}
                        type="radio"
                      />
                      <span>
                        <strong>{team.name}</strong>
                        <small>
                          {team.memberIds.length}/{team.capacity} members
                        </small>
                      </span>
                      <span className={styles.memberList}>
                        {team.memberNames.join(", ")}
                      </span>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            <button
              className={styles.submitButton}
              disabled={!isSelectedAvailable}
              type="submit"
            >
              {selectedRegistration ? "Update registration" : "Sign up"}
            </button>
          </form>
        </section>

        <aside className={styles.joinedPanel} aria-label="Signed up tournaments">
          <div className={styles.sectionHeading}>
            <h2>My Signups</h2>
            <span>{joinedTournaments.length}</span>
          </div>
          {joinedTournaments.length ? (
            <ul>
              {joinedTournaments.map((tournament) => {
                const registration = registrations.find(
                  (item) => item.tournamentId === tournament.id,
                );
                const team = tournament.teams.find(
                  (item) => item.id === registration?.teamId,
                );

                return (
                  <li key={tournament.id}>
                    <strong>{tournament.name}</strong>
                    <span>{registration?.attendance}</span>
                    <small>{team ? `Joining ${team.name}` : "No team selected"}</small>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className={styles.emptyState}>No tournaments signed up yet.</p>
          )}
        </aside>
      </section>
    </main>
  );
}
