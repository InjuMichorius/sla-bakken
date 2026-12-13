import type { Language } from '@/i18n/translations';
import type { WordCategoryId } from './categories';
import { categoryWords, isWordCategoryId } from './categories';
import { nextFreeTeamColor, teamColor, isTeamColor } from './colors';
import { MAX_WORDS_PER_PLAYER, MIN_PLAYERS_PER_TEAM, MIN_TEAMS, MIN_WORDS_PER_PLAYER, ROUNDS } from './constants';
import { isNameTaken, nextAvailablePlayerName, nextFreePlayerName, normalizePlayerName, normalizeTeamName } from './names';
import type { AcceptedGuess, GameState, Point, Team, WordEntry } from './types';
import { initialGameState } from './types';

export type GameAction =
  | { type: 'SET_TURN_SECONDS'; seconds: number }
  | { type: 'SET_WORDS_PER_PLAYER'; count: number }
  | { type: 'SET_WORD_CATEGORY'; category: WordCategoryId | null }
  | { type: 'ENSURE_DEFAULT_TEAMS' }
  | { type: 'ASSIGN_ACCOUNT_PLAYER'; userId: string; name: string }
  | { type: 'ADD_TEAM'; name: string }
  | { type: 'REMOVE_TEAM'; teamId: string }
  | { type: 'RENAME_TEAM'; teamId: string; name: string }
  | { type: 'SET_TEAM_COLOR'; teamId: string; color: string }
  | { type: 'ADD_PLAYER'; teamId: string; name: string; playerId?: string; userId?: string }
  | { type: 'RENAME_PLAYER'; teamId: string; playerId: string; name: string }
  | { type: 'REMOVE_PLAYER'; teamId: string; playerId: string }
  | { type: 'START_WORD_ENTRY' }
  | { type: 'START_CATEGORY_GAME'; category: WordCategoryId; language: Language }
  | { type: 'SET_PLAYER_WORDS'; teamId: string; playerId: string; words: string[] }
  | { type: 'START_GAME'; startTeamIndex?: number }
  | { type: 'START_ROUND'; round: number }
  | { type: 'START_TURN'; now?: number }
  | { type: 'CORRECT_GUESS'; now?: number }
  | { type: 'PASS_GUESS'; now?: number }
  | { type: 'REJECT_GUESS'; guessId: string }
  | { type: 'TICK'; now: number }
  | { type: 'END_TURN' }
  | { type: 'CONTINUE_TURN' }
  | { type: 'END_ROUND' }
  | { type: 'NEXT_ROUND' }
  | { type: 'NEW_GAME'; language?: Language }
  | { type: 'EXIT' }
  | { type: 'RESET' };

let idCounter = 0;
export function uid(): string {
  idCounter += 1;
  return `id-${idCounter}-${Math.random().toString(36).slice(2, 8)}`;
}

function shuffle<T>(input: T[]): T[] {
  const out = input.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}

/** The last element of the pot is the word that is currently "open". */
function popCurrent(pot: string[]): { rest: string[]; current: string | null } {
  if (pot.length === 0) return { rest: [], current: null };
  return { rest: pot.slice(0, -1), current: pot[pot.length - 1] };
}

/** Rebuilds the pot (optionally shuffling a word back into it) and opens a new word. */
function redraw(rest: string[], returned: string | null): { pot: string[]; current: string | null } {
  const pool = returned != null ? shuffle([...rest, returned]) : rest;
  if (pool.length === 0) return { pot: [], current: null };
  return { pot: pool, current: pool[pool.length - 1] };
}

export function allWords(state: GameState): string[] {
  const seen = new Set<string>();
  return state.wordEntries
    .map((e) => e.word)
    .filter((w) => {
      const key = w.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}

/**
 * Vult elke spelersplek met woorden uit de gekozen categorie. De woorden worden
 * geschud en rondgedeeld; is de lijst korter dan nodig, dan hergebruikt de pot
 * ze (allWords dedupliceert de pot toch).
 */
function buildCategoryEntries(state: GameState, category: WordCategoryId, language: Language): WordEntry[] {
  const pool = shuffle(categoryWords(category, language));
  if (pool.length === 0) return [];
  const entries: WordEntry[] = [];
  let cursor = 0;
  for (const team of state.teams) {
    for (const player of team.players) {
      for (let i = 0; i < state.wordsPerPlayer; i += 1) {
        const word = pool[cursor % pool.length];
        cursor += 1;
        entries.push({ playerId: player.id, playerName: player.name, teamId: team.id, teamName: team.name, word });
      }
    }
  }
  return entries;
}

function streakStats(
  guesses: AcceptedGuess[],
  currentRound: number,
  currentTurn: number,
  currentPasses: number,
): { max: number; current: number } {
  let max = 0;
  let running = 0;
  let previousKey: string | null = null;

  for (const guess of guesses) {
    const key = `${guess.round}:${guess.turn}:${guess.passes}`;
    running = key === previousKey ? running + 1 : 1;
    previousKey = key;
    max = Math.max(max, running);
  }

  const last = guesses[guesses.length - 1];
  const current =
    last && last.round === currentRound && last.turn === currentTurn && last.passes === currentPasses
      ? running
      : 0;
  return { max, current };
}

function freshScores(teams: Team[]): Record<string, number> {
  return Object.fromEntries(teams.map((t) => [t.id, 0]));
}

function defaultTeams(): Team[] {
  return [1, 2].map((teamNumber) => ({
    id: uid(),
    name: `Team ${teamNumber}`,
    color: teamColor(teamNumber - 1),
    players: Array.from({ length: MIN_PLAYERS_PER_TEAM }, (_, i) => ({
      id: uid(),
      name: `Speler ${(teamNumber - 1) * MIN_PLAYERS_PER_TEAM + i + 1}`,
    })),
  }));
}

function newGameId(): string {
  return `${Date.now().toString(36)}-${uid()}`;
}

/** The team that opens the next round. */
export function firstTeamWithPlayers(state: GameState): number {
  const index = state.teams.findIndex((t) => t.players.length > 0);
  return index < 0 ? 0 : index;
}

/** Picks a random team that has players; round 1 opens with a random team. */
export function randomTeamIndex(state: GameState): number {
  const eligible = state.teams.map((team, index) => ({ team, index })).filter(({ team }) => team.players.length > 0);
  const pool = eligible.length > 0 ? eligible : state.teams.map((team, index) => ({ team, index }));
  if (pool.length === 0) return 0;
  return pool[Math.floor(Math.random() * pool.length)].index;
}

/**
 * Teams strictly alternate every turn; inside a team the players take turns.
 * With 2 teams and 2 players per team: A1, B1, A2, B2, A1, ...
 */
export function nextPoint(state: GameState): Point {
  const teamCount = Math.max(1, state.teams.length);
  const nextTurn = state.turnsThisRound + 1;
  const teamIndex = (state.currentTeamIndex + 1) % teamCount;
  const playerCount = Math.max(1, state.teams[teamIndex]?.players.length ?? 1);
  return { teamIndex, playerIndex: Math.floor(nextTurn / teamCount) % playerCount };
}

/** Team/speler die de huidige (net afgesloten) beurt speelde. */
export function previousPoint(state: GameState): Point {
  const teamCount = Math.max(1, state.teams.length);
  const turn = Math.max(0, state.turnsThisRound - 1);
  const teamIndex = ((state.currentTeamIndex - 1) % teamCount + teamCount) % teamCount;
  const playerCount = Math.max(1, state.teams[teamIndex]?.players.length ?? 1);
  return { teamIndex, playerIndex: Math.floor(turn / teamCount) % playerCount };
}

export function isSetupValid(state: GameState): boolean {
  if (state.teams.length < MIN_TEAMS) return false;
  return state.teams.every((t) => t.players.length >= MIN_PLAYERS_PER_TEAM);
}

export function gameReducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case 'SET_TURN_SECONDS': {
      const seconds = Math.max(15, Math.min(300, Math.round(action.seconds)));
      return { ...state, turnSeconds: seconds, timerRemaining: seconds };
    }

    case 'SET_WORDS_PER_PLAYER': {
      const count = Math.max(MIN_WORDS_PER_PLAYER, Math.min(MAX_WORDS_PER_PLAYER, Math.round(action.count)));
      return { ...state, wordsPerPlayer: count };
    }

    case 'SET_WORD_CATEGORY': {
      if (action.category !== null && !isWordCategoryId(action.category)) return state;
      return { ...state, wordCategory: action.category };
    }

    case 'ENSURE_DEFAULT_TEAMS': {
      if (state.teams.length > 0) return state;
      const teams = defaultTeams();
      return { ...state, teams, scores: freshScores(teams) };
    }

    case 'ASSIGN_ACCOUNT_PLAYER': {
      const name = normalizePlayerName(action.name);
      if (!name) return state;

      const first = state.teams[0]?.players[0];
      const duplicate = state.teams.some((team, teamIndex) =>
        team.players.some(
          (player, playerIndex) => player.userId === action.userId && !(teamIndex === 0 && playerIndex === 0),
        ),
      );
      if (first?.userId === action.userId && first.name === name && !duplicate) return state;

      const baseTeams = state.teams.length > 0 ? state.teams : defaultTeams();
      const teams = baseTeams.map((team, teamIndex) => {
        const cleaned = team.players.map((player) =>
          player.userId === action.userId ? { ...player, userId: undefined } : player,
        );
        if (teamIndex !== 0) return { ...team, players: cleaned };

        const players = cleaned[0]
          ? [{ ...cleaned[0], name, userId: action.userId }, ...cleaned.slice(1)]
          : [{ id: uid(), name, userId: action.userId }];
        return { ...team, players };
      });

      return {
        ...state,
        teams,
        scores: state.teams.length > 0 ? state.scores : freshScores(teams),
      };
    }

    case 'ADD_TEAM': {
      const name = normalizeTeamName(action.name);
      if (!name) return state;
      if (isNameTaken(name, state.teams.map((t) => t.name))) return state;
      const team: Team = { id: uid(), name, color: nextFreeTeamColor(state.teams.map((t) => t.color)), players: [] };
      return { ...state, teams: [...state.teams, team], scores: { ...state.scores, [team.id]: 0 } };
    }

    case 'REMOVE_TEAM': {
      const teams = state.teams.filter((t) => t.id !== action.teamId);
      const scores = { ...state.scores };
      delete scores[action.teamId];
      return {
        ...state,
        teams,
        scores,
        currentTeamIndex: Math.min(state.currentTeamIndex, Math.max(0, teams.length - 1)),
        currentPlayerIndex: 0,
      };
    }

    case 'RENAME_TEAM': {
      const name = normalizeTeamName(action.name);
      if (!name) return state;
      if (isNameTaken(name, state.teams.filter((t) => t.id !== action.teamId).map((t) => t.name))) return state;
      return { ...state, teams: state.teams.map((t) => (t.id === action.teamId ? { ...t, name } : t)) };
    }

    case 'SET_TEAM_COLOR': {
      if (!isTeamColor(action.color)) return state;
      // Colours are exclusive: a team can only take one no other team holds.
      const inUse = state.teams.some((t) => t.id !== action.teamId && t.color.toLowerCase() === action.color.toLowerCase());
      if (inUse) return state;
      return { ...state, teams: state.teams.map((t) => (t.id === action.teamId ? { ...t, color: action.color } : t)) };
    }

    case 'ADD_PLAYER': {
      if (action.userId && state.teams.some((team) => team.players.some((player) => player.userId === action.userId))) {
        return state;
      }

      return {
        ...state,
        teams: state.teams.map((t) => {
          if (t.id !== action.teamId) return t;
          const taken = t.players.map((p) => p.name);
          const requested = normalizePlayerName(action.name);
          const name = !requested
            ? nextFreePlayerName(taken)
            : isNameTaken(requested, taken)
              ? (action.userId ? nextAvailablePlayerName(requested, taken) : nextFreePlayerName(taken))
              : requested;
          return {
            ...t,
            players: [
              ...t.players,
              { id: action.playerId ?? uid(), name, ...(action.userId ? { userId: action.userId } : {}) },
            ],
          };
        }),
      };
    }

    case 'RENAME_PLAYER': {
      const name = normalizePlayerName(action.name);
      if (!name) return state;
      return {
        ...state,
        teams: state.teams.map((t) => {
          if (t.id !== action.teamId) return t;
          if (isNameTaken(name, t.players.filter((p) => p.id !== action.playerId).map((p) => p.name))) return t;
          return { ...t, players: t.players.map((p) => (p.id === action.playerId ? { ...p, name } : p)) };
        }),
      };
    }

    case 'REMOVE_PLAYER': {
      return {
        ...state,
        teams: state.teams.map((t) => (t.id === action.teamId ? { ...t, players: t.players.filter((p) => p.id !== action.playerId) } : t)),
      };
    }

    case 'START_WORD_ENTRY': {
      if (!isSetupValid(state)) return state;
      return {
        ...state,
        gameId: newGameId(),
        phase: 'wordEntry',
        currentRound: 0,
        currentTeamIndex: firstTeamWithPlayers(state),
        currentPlayerIndex: 0,
        turnsThisRound: 0,
        wordEntries: [],
        pot: [],
        currentWord: null,
        turnPoints: 0,
        turnPasses: 0,
        totalWords: 0,
        scores: freshScores(state.teams),
        roundResults: [],
        winners: [],
        timerRemaining: state.turnSeconds,
        wordOpenedAt: null,
        guessTimes: [],
        acceptedGuesses: [],
        maxGuessStreak: 0,
        guessStreak: 0,
      };
    }

    case 'START_CATEGORY_GAME': {
      if (!isSetupValid(state)) return state;
      if (categoryWords(action.category, action.language).length === 0) return state;
      // Zelfde reset als de handmatige woordinvoer, maar de woorden komen nu
      // uit de categorie. Daarna starten we meteen door naar ronde 1.
      const prepared = gameReducer(state, { type: 'START_WORD_ENTRY' });
      const wordEntries = buildCategoryEntries(prepared, action.category, action.language);
      if (wordEntries.length === 0) return state;
      return gameReducer(
        { ...prepared, wordCategory: action.category, wordEntries },
        { type: 'START_GAME' },
      );
    }

    case 'SET_PLAYER_WORDS': {
      const team = state.teams.find((t) => t.id === action.teamId);
      const player = team?.players.find((p) => p.id === action.playerId);
      if (!team || !player) return state;
      const words = action.words.map((w) => w.trim()).filter(Boolean).slice(0, state.wordsPerPlayer);
      const without = state.wordEntries.filter((e) => e.playerId !== action.playerId);
      const added = words.map((word) => ({
        playerId: player.id,
        playerName: player.name,
        teamId: team.id,
        teamName: team.name,
        word,
      }));
      return { ...state, wordEntries: [...without, ...added] };
    }

    case 'START_GAME': {
      const words = allWords(state);
      if (words.length === 0) return state;
      // Ronde 1 begint bij een willekeurig team; daarna neemt het team dat
      // als laatste aan zet was de volgende ronde over (zie START_ROUND).
      const startTeamIndex = action.startTeamIndex ?? randomTeamIndex(state);
      return {
        ...state,
        gameId: state.gameId ?? newGameId(),
        phase: 'roundIntro',
        currentRound: 1,
        pot: [],
        currentWord: null,
        currentTeamIndex: startTeamIndex,
        currentPlayerIndex: 0,
        acceptedGuesses: [],
      };
    }

    case 'START_ROUND': {
      const pot = shuffle(allWords(state));
      // Pot leeggemaakt door goed raden: het team dat leegdemaakte start de volgende ronde.
      // Bij leegmaken is al doorgeschoven naar volgende team; corrigeer terug.
      const start = state.lastTurnEmptiedPot ? previousPoint(state) : { teamIndex: state.currentTeamIndex, playerIndex: state.currentPlayerIndex };
      const startTeamIndex = state.teams[start.teamIndex]?.players.length ? start.teamIndex : firstTeamWithPlayers(state);
      const startPlayerIndex =
        start.teamIndex === startTeamIndex && start.playerIndex < (state.teams[startTeamIndex]?.players.length ?? 0)
          ? start.playerIndex
          : 0;
      return {
        ...state,
        phase: 'handoff',
        currentRound: action.round,
        pot,
        currentWord: pot.length > 0 ? pot[pot.length - 1] : null,
        currentTeamIndex: startTeamIndex,
        currentPlayerIndex: startPlayerIndex,
        turnsThisRound: 0,
        turnPoints: 0,
        turnPasses: 0,
        timerRemaining: state.turnSeconds,
        timerStartedAt: null,
        guessStreak: 0,
        wordOpenedAt: null,
        lastTurnEmptiedPot: false,
        roundResults: [...state.roundResults.filter((r) => r.round !== action.round), { round: action.round, completed: false }],
      };
    }

    case 'START_TURN': {
      const now = action.now ?? Date.now();
      return { ...state, phase: 'playing', timerRemaining: state.turnSeconds, timerStartedAt: now, wordOpenedAt: now };
    }

    case 'CORRECT_GUESS': {
      const { rest, current } = popCurrent(state.pot);
      if (current == null) return state;
      const team = state.teams[state.currentTeamIndex];
      const player = team?.players[state.currentPlayerIndex];
      const teamId = team?.id;
      const scores = teamId ? { ...state.scores, [teamId]: (state.scores[teamId] ?? 0) + 1 } : state.scores;
      const now = action.now ?? Date.now();
      const guessId = uid();
      const seconds = state.wordOpenedAt != null ? Math.max(0, Math.round((now - state.wordOpenedAt) / 100) / 10) : null;
      const guessTimes = seconds != null ? [...state.guessTimes, { id: guessId, word: current, seconds }] : state.guessTimes;
      const acceptedGuesses =
        team && player
          ? [
              ...state.acceptedGuesses,
              {
                id: guessId,
                word: current,
                teamId: team.id,
                teamName: team.name,
                playerId: player.id,
                playerName: player.name,
                round: state.currentRound,
                turn: state.turnsThisRound,
                passes: state.turnPasses,
                seconds,
              },
            ]
          : state.acceptedGuesses;
      const { pot, current: next } = redraw(rest, null);
      if (next == null) {
        const point = nextPoint(state);
        return {
          ...state,
          scores,
          pot,
          currentWord: null,
          turnPoints: 0,
          turnPasses: 0,
          totalWords: state.totalWords + 1,
          guessStreak: 0,
          maxGuessStreak: Math.max(state.maxGuessStreak, state.guessStreak + 1),
          guessTimes,
          acceptedGuesses,
          wordOpenedAt: null,
          phase: 'turnReview',
          currentTeamIndex: point.teamIndex,
          currentPlayerIndex: point.playerIndex,
          turnsThisRound: state.turnsThisRound + 1,
          lastTurnEmptiedPot: true,
          timerRemaining: state.turnSeconds,
          timerStartedAt: null,
        };
      }
      return {
        ...state,
        scores,
        pot,
        currentWord: next,
        turnPoints: state.turnPoints + 1,
        totalWords: state.totalWords + 1,
        guessStreak: state.guessStreak + 1,
        maxGuessStreak: Math.max(state.maxGuessStreak, state.guessStreak + 1),
        guessTimes,
        acceptedGuesses,
        wordOpenedAt: now,
        phase: 'playing',
      };
    }

    case 'PASS_GUESS': {
      const { rest, current } = popCurrent(state.pot);
      if (current == null) return state;
      const now = action.now ?? Date.now();
      const { pot, current: next } = redraw(rest, current);
      return {
        ...state,
        pot,
        currentWord: next,
        turnPasses: state.turnPasses + 1,
        guessStreak: 0,
        wordOpenedAt: next == null ? null : now,
      };
    }

    case 'REJECT_GUESS': {
      if (state.phase !== 'playing' && state.phase !== 'handoff' && state.phase !== 'turnReview') return state;
      const guess = state.acceptedGuesses.find((entry) => entry.id === action.guessId);
      if (!guess || guess.round !== state.currentRound) return state;

      const acceptedGuesses = state.acceptedGuesses.filter((entry) => entry.id !== guess.id);
      const { max, current } = streakStats(
        acceptedGuesses,
        state.currentRound,
        state.turnsThisRound,
        state.turnPasses,
      );
      const scores = {
        ...state.scores,
        [guess.teamId]: Math.max(0, (state.scores[guess.teamId] ?? 0) - 1),
      };
      const rest = state.currentWord != null ? state.pot.slice(0, -1) : state.pot;
      const returned = shuffle([...rest, guess.word]);
      const pot = state.currentWord != null ? [...returned, state.currentWord] : returned;
      const currentWord = state.currentWord ?? pot[pot.length - 1] ?? null;
      const isCurrentTurn = guess.turn === state.turnsThisRound;

      return {
        ...state,
        scores,
        pot,
        currentWord,
        acceptedGuesses,
        guessTimes: state.guessTimes.filter((entry) => entry.id !== guess.id),
        totalWords: Math.max(0, state.totalWords - 1),
        turnPoints: isCurrentTurn ? Math.max(0, state.turnPoints - 1) : state.turnPoints,
        guessStreak: current,
        maxGuessStreak: max,
      };
    }

    case 'TICK': {
      if (state.timerStartedAt == null || state.phase !== 'playing') return state;
      const remaining = Math.max(0, state.turnSeconds - Math.floor((action.now - state.timerStartedAt) / 1000));
      if (remaining === 0) return gameReducer({ ...state, timerRemaining: 0 }, { type: 'END_TURN' });
      return { ...state, timerRemaining: remaining };
    }

    case 'END_TURN': {
      const { rest, current } = popCurrent(state.pot);
      const { pot, current: next } = redraw(rest, current);
      const point = nextPoint(state);
      return {
        ...state,
        phase: 'turnReview',
        pot,
        currentWord: next,
        currentTeamIndex: point.teamIndex,
        currentPlayerIndex: point.playerIndex,
        turnsThisRound: state.turnsThisRound + 1,
        turnPoints: 0,
        turnPasses: 0,
        guessStreak: 0,
        wordOpenedAt: null,
        timerRemaining: state.turnSeconds,
        timerStartedAt: null,
      };
    }

    case 'CONTINUE_TURN': {
      if (state.phase !== 'turnReview') return state;
      // Is de pot leeg, dan is de ronde klaar en volgt de tussenstand.
      if (state.pot.length === 0) {
        return { ...state, phase: 'roundReview' };
      }
      // Pot was leeggeraakt (team raadde alles) maar er is iets afgekeurd:
      // beurt gaat door naar het volgende team (al doorgeschoven bij leegmaken).
      if (state.lastTurnEmptiedPot) {
        return { ...state, phase: 'handoff', lastTurnEmptiedPot: false };
      }
      // Normaal einde (timer/stop): END_TURN heeft al doorgeschoven.
      return { ...state, phase: 'handoff' };
    }

    case 'END_ROUND': {
      const roundResults = state.roundResults.map((r) => (r.round === state.currentRound ? { ...r, completed: true } : r));
      if (state.currentRound >= 3) {
        const best = Math.max(0, ...state.teams.map((t) => state.scores[t.id] ?? 0));
        return {
          ...state,
          phase: 'summary',
          roundResults,
          winners: state.teams.filter((t) => (state.scores[t.id] ?? 0) === best).map((t) => t.id),
        };
      }
      return { ...state, phase: 'roundReview', roundResults };
    }

    case 'NEXT_ROUND': {
      const next = Math.min(ROUNDS.length, state.currentRound + 1);
      return {
        ...state,
        phase: 'roundIntro',
        currentRound: next,
        pot: [],
        currentWord: null,
        turnPoints: 0,
        turnPasses: 0,
        guessStreak: 0,
        wordOpenedAt: null,
        timerRemaining: state.turnSeconds,
        timerStartedAt: null,
      };
    }

    case 'NEW_GAME': {
      // Teams (en dus namen/kleuren) blijven staan; meteen opnieuw woorden
      // invullen, beginnend bij het eerste team.
      const base: GameState = {
        ...initialGameState,
        gameId: newGameId(),
        teams: state.teams,
        turnSeconds: state.turnSeconds,
        timerRemaining: state.turnSeconds,
        wordsPerPlayer: state.wordsPerPlayer,
        wordCategory: state.wordCategory,
        phase: 'wordEntry',
        currentTeamIndex: firstTeamWithPlayers(state),
        currentPlayerIndex: 0,
      };
      // Met een categorie vullen we de woorden opnieuw zelf en slaan we de
      // woordinvoer over, net als bij de eerste start.
      if (state.wordCategory && action.language) {
        const wordEntries = buildCategoryEntries(base, state.wordCategory, action.language);
        if (wordEntries.length > 0) {
          return gameReducer({ ...base, wordEntries }, { type: 'START_GAME' });
        }
      }
      return base;
    }

    case 'EXIT': {
      // Terug naar het hoofdmenu: spel wissen, maar teams en instellingen bewaren.
      return { ...gameReducer(state, { type: 'RESET' }), phase: 'menu' };
    }

    case 'RESET': {
      // Spel verlaten: terug naar het hoofdmenu, maar de teams en spelernamen
      // blijven bewaard voor een volgend potje.
      return {
        ...initialGameState,
        teams: state.teams,
        turnSeconds: state.turnSeconds,
        timerRemaining: state.turnSeconds,
        wordsPerPlayer: state.wordsPerPlayer,
        wordCategory: state.wordCategory,
      };
    }

    default:
      return state;
  }
}

export type TeamScore = {
  teamId: string;
  name: string;
  color: string;
  score: number;
  rank: number;
  isWinner: boolean;
};

export function teamScoresOf(teams: Team[], scores: Record<string, number>): Omit<TeamScore, 'rank' | 'isWinner'>[] {
  return teams.map((team) => ({
    teamId: team.id,
    name: team.name,
    color: team.color,
    score: scores[team.id] ?? 0,
  }));
}

/** Ranks teams with standard competition ranking, so ties share a rank. */
export function rankStandings(rows: Omit<TeamScore, 'rank' | 'isWinner'>[]): TeamScore[] {
  const ranked = rows.slice().sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
  const best = ranked[0]?.score ?? 0;
  return ranked.reduce<TeamScore[]>((acc, row, index) => {
    const previous = acc[index - 1];
    const rank = previous && previous.score === row.score ? previous.rank : index + 1;
    acc.push({ ...row, rank, isWinner: row.score === best });
    return acc;
  }, []);
}
