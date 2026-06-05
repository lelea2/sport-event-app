import Database from "better-sqlite3";

const db = new Database(":memory:");

export type SocialGroup = {
  id: string;
  name: string;
};

export type User = {
  id: string;
  name: string;
  socialGroup: SocialGroup;
};

export type Team = {
  id: string;
  name: string;
  memberIds: string[];
  memberNames: string[];
  capacity: number;
};

export type Tournament = {
  id: string;
  name: string;
  sport: string;
  startTime: string;
  endTime: string;
  location: string;
  description: string;
  allowedSocialGroupIds?: string[];
  teams: Team[];
};

export type RegistrationPageData = {
  availabilityOptions: string[];
  loggedInUser: User;
  tournaments: Tournament[];
};

export type RoundRobinPlayer = {
  id: string;
  name: string;
};

export type RoundRobinSettings = {
  name: string;
  courts: number;
  gamesPerMatch: number;
  matchMinutes: number;
};

export type RoundRobinPageData = {
  players: RoundRobinPlayer[];
  settings: RoundRobinSettings;
};

type TournamentRow = {
  id: string;
  name: string;
  sport: string;
  start_time: string;
  end_time: string;
  location: string;
  description: string;
};

type TeamRow = {
  id: string;
  tournament_id: string;
  name: string;
  capacity: number;
};

type TeamMemberRow = {
  team_id: string;
  user_id: string;
  user_name: string;
};

db.exec(`
  CREATE TABLE social_groups (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL
  );

  CREATE TABLE users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    social_group_id TEXT NOT NULL REFERENCES social_groups(id)
  );

  CREATE TABLE tournaments (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    sport TEXT NOT NULL,
    start_time TEXT NOT NULL,
    end_time TEXT NOT NULL,
    location TEXT NOT NULL,
    description TEXT NOT NULL
  );

  CREATE TABLE tournament_social_group_restrictions (
    tournament_id TEXT NOT NULL REFERENCES tournaments(id),
    social_group_id TEXT NOT NULL REFERENCES social_groups(id),
    PRIMARY KEY (tournament_id, social_group_id)
  );

  CREATE TABLE teams (
    id TEXT PRIMARY KEY,
    tournament_id TEXT NOT NULL REFERENCES tournaments(id),
    name TEXT NOT NULL,
    capacity INTEGER NOT NULL
  );

  CREATE TABLE team_members (
    team_id TEXT NOT NULL REFERENCES teams(id),
    user_id TEXT NOT NULL,
    user_name TEXT NOT NULL,
    PRIMARY KEY (team_id, user_id)
  );

  CREATE TABLE availability_options (
    label TEXT PRIMARY KEY,
    sort_order INTEGER NOT NULL
  );

  CREATE TABLE round_robin_settings (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    courts INTEGER NOT NULL,
    games_per_match INTEGER NOT NULL,
    match_minutes INTEGER NOT NULL
  );

  CREATE TABLE round_robin_players (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    sort_order INTEGER NOT NULL
  );

  INSERT INTO social_groups (id, name) VALUES
    ('SG-PACIFIC', 'Pacific Sports Club'),
    ('SG-FOUNDERS', 'Founders Club');

  INSERT INTO users (id, name, social_group_id) VALUES
    ('USR-1042', 'Khanh Dao', 'SG-PACIFIC');

  INSERT INTO tournaments (
    id,
    name,
    sport,
    start_time,
    end_time,
    location,
    description
  ) VALUES
    (
      'TRN-SOCCER-6V6',
      'Summer 6v6 Soccer Cup',
      'Soccer',
      '2026-06-21T09:00:00',
      '2026-06-21T15:30:00',
      'Civic Center Field 2',
      'Fast-paced community tournament with morning pool play and afternoon finals.'
    ),
    (
      'TRN-PICKLE-DOUBLES',
      'Pickleball Doubles Mixer',
      'Pickleball',
      '2026-06-28T10:00:00',
      '2026-06-28T13:00:00',
      'Bayview Courts',
      'Rotating doubles brackets for players who want a lighter weekend event.'
    ),
    (
      'TRN-BASKET-3V3',
      'Founders 3v3 Basketball',
      'Basketball',
      '2026-07-05T17:30:00',
      '2026-07-05T21:00:00',
      'Mission Gym',
      'Evening half-court tournament reserved for Founders Club members.'
    );

  INSERT INTO tournament_social_group_restrictions (
    tournament_id,
    social_group_id
  ) VALUES
    ('TRN-PICKLE-DOUBLES', 'SG-PACIFIC'),
    ('TRN-BASKET-3V3', 'SG-FOUNDERS');

  INSERT INTO teams (id, tournament_id, name, capacity) VALUES
    ('TEAM-A', 'TRN-SOCCER-6V6', 'Pacific Strikers', 6),
    ('TEAM-B', 'TRN-SOCCER-6V6', 'Sunday Runners', 6),
    ('TEAM-C', 'TRN-PICKLE-DOUBLES', 'Kitchen Line', 2),
    ('TEAM-D', 'TRN-PICKLE-DOUBLES', 'Drop Shot Duo', 2),
    ('TEAM-E', 'TRN-BASKET-3V3', 'Corner Three', 3);

  INSERT INTO team_members (team_id, user_id, user_name) VALUES
    ('TEAM-A', 'USR-2101', 'Minh Tran'),
    ('TEAM-A', 'USR-0934', 'Avery Lee'),
    ('TEAM-A', 'USR-7712', 'Jordan Kim'),
    ('TEAM-A', 'USR-4400', 'Sam Rivera'),
    ('TEAM-B', 'USR-5501', 'Priya Shah'),
    ('TEAM-B', 'USR-6302', 'Marcus Chen'),
    ('TEAM-C', 'USR-1188', 'Nora Patel'),
    ('TEAM-D', 'USR-3377', 'Elena Moore'),
    ('TEAM-D', 'USR-8010', 'Chris Wong'),
    ('TEAM-E', 'USR-9021', 'Liam Brooks'),
    ('TEAM-E', 'USR-1344', 'Taylor Morgan');

  INSERT INTO availability_options (label, sort_order) VALUES
    ('Full event', 1),
    ('Morning only', 2),
    ('Afternoon only', 3),
    ('Finals window', 4);

  INSERT INTO round_robin_settings (
    id,
    name,
    courts,
    games_per_match,
    match_minutes
  ) VALUES
    (1, 'Saturday Pickleball Round Robin', 2, 1, 18);

  INSERT INTO round_robin_players (id, name, sort_order) VALUES
    ('RR-ALEX', 'Alex', 1),
    ('RR-SAM', 'Sam', 2),
    ('RR-TAYLOR', 'Taylor', 3),
    ('RR-JORDAN', 'Jordan', 4),
    ('RR-CASEY', 'Casey', 5),
    ('RR-MORGAN', 'Morgan', 6);
`);

export function getRegistrationPageData(userId = "USR-1042"): RegistrationPageData {
  const userRow = db
    .prepare(
      `
        SELECT
          users.id,
          users.name,
          social_groups.id AS social_group_id,
          social_groups.name AS social_group_name
        FROM users
        INNER JOIN social_groups
          ON social_groups.id = users.social_group_id
        WHERE users.id = ?
      `,
    )
    .get(userId) as
    | {
        id: string;
        name: string;
        social_group_id: string;
        social_group_name: string;
      }
    | undefined;

  if (!userRow) {
    throw new Error(`User ${userId} was not found.`);
  }

  const tournamentRows = db
    .prepare(
      `
        SELECT
          id,
          name,
          sport,
          start_time,
          end_time,
          location,
          description
        FROM tournaments
        ORDER BY start_time
      `,
    )
    .all() as TournamentRow[];

  const teamRows = db
    .prepare(
      `
        SELECT id, tournament_id, name, capacity
        FROM teams
        ORDER BY name
      `,
    )
    .all() as TeamRow[];

  const teamMemberRows = db
    .prepare(
      `
        SELECT team_id, user_id, user_name
        FROM team_members
        ORDER BY user_name
      `,
    )
    .all() as TeamMemberRow[];

  const restrictionRows = db
    .prepare(
      `
        SELECT tournament_id, social_group_id
        FROM tournament_social_group_restrictions
      `,
    )
    .all() as { tournament_id: string; social_group_id: string }[];

  const availabilityOptions = db
    .prepare(
      `
        SELECT label
        FROM availability_options
        ORDER BY sort_order
      `,
    )
    .all()
    .map((row) => (row as { label: string }).label);

  return {
    availabilityOptions,
    loggedInUser: {
      id: userRow.id,
      name: userRow.name,
      socialGroup: {
        id: userRow.social_group_id,
        name: userRow.social_group_name,
      },
    },
    tournaments: tournamentRows.map((tournament) => {
      const allowedSocialGroupIds = restrictionRows
        .filter((restriction) => restriction.tournament_id === tournament.id)
        .map((restriction) => restriction.social_group_id);

      return {
        id: tournament.id,
        name: tournament.name,
        sport: tournament.sport,
        startTime: tournament.start_time,
        endTime: tournament.end_time,
        location: tournament.location,
        description: tournament.description,
        allowedSocialGroupIds: allowedSocialGroupIds.length
          ? allowedSocialGroupIds
          : undefined,
        teams: teamRows
          .filter((team) => team.tournament_id === tournament.id)
          .map((team) => {
            const members = teamMemberRows.filter(
              (member) => member.team_id === team.id,
            );

            return {
              id: team.id,
              name: team.name,
              memberIds: members.map((member) => member.user_id),
              memberNames: members.map((member) => member.user_name),
              capacity: team.capacity,
            };
          }),
      };
    }),
  };
}

export function getRoundRobinPageData(): RoundRobinPageData {
  const settingsRow = db
    .prepare(
      `
        SELECT name, courts, games_per_match, match_minutes
        FROM round_robin_settings
        WHERE id = 1
      `,
    )
    .get() as
    | {
        name: string;
        courts: number;
        games_per_match: number;
        match_minutes: number;
      }
    | undefined;

  if (!settingsRow) {
    throw new Error("Round robin settings were not found.");
  }

  const players = db
    .prepare(
      `
        SELECT id, name
        FROM round_robin_players
        ORDER BY sort_order
      `,
    )
    .all() as RoundRobinPlayer[];

  return {
    players,
    settings: {
      name: settingsRow.name,
      courts: settingsRow.courts,
      gamesPerMatch: settingsRow.games_per_match,
      matchMinutes: settingsRow.match_minutes,
    },
  };
}
