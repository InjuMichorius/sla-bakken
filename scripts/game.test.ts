import assert from 'node:assert/strict';
import { allWords, gameReducer, isSetupValid, nextPoint, rankStandings, teamScoresOf } from '../src/game/reducer.ts';
import { pickRandomWord } from '../src/game/randomWord.ts';
import { WORD_BANK } from '../src/game/wordBank.ts';
import { EN_WORD_BANK } from '../src/game/wordBank.en.ts';
import { DE_WORD_BANK } from '../src/game/wordBank.de.ts';
import { FR_WORD_BANK } from '../src/game/wordBank.fr.ts';
import { categoryWords, WORD_CATEGORY_IDS } from '../src/game/categories.ts';
import type { GameState } from '../src/game/types.ts';
import { initialGameState } from '../src/game/types.ts';
import { hasConfirmedProfileName, isProfileNameFormatValid, isReservedProfileName, MAX_PROFILE_NAME_LENGTH } from '../src/lib/profileName.ts';

let failures = 0;
function check(name: string, fn: () => void) {
  try {
    fn();
    console.log(`  ok  ${name}`);
  } catch (error) {
    failures += 1;
    console.log(`FAIL  ${name}\n      ${error instanceof Error ? error.message.split('\n').slice(0, 6).join('\n      ') : String(error)}`);
  }
}

function seededSetup() {
  let state = gameReducer(initialGameState, { type: 'ADD_TEAM', name: 'Team A' });
  state = gameReducer(state, { type: 'ADD_TEAM', name: 'Team B' });
  for (const teamId of state.teams.map((t) => t.id)) {
    state = gameReducer(state, { type: 'ADD_PLAYER', teamId, name: 'A-speler' });
    state = gameReducer(state, { type: 'ADD_PLAYER', teamId, name: 'B-speler' });
  }
  state = gameReducer(state, { type: 'ADD_TEAM', name: 'Team C' });
  const c = state.teams[2].id;
  state = gameReducer(state, { type: 'ADD_PLAYER', teamId: c, name: 'C1' });
  state = gameReducer(state, { type: 'ADD_PLAYER', teamId: c, name: 'C2' });
  state = gameReducer(state, { type: 'ADD_PLAYER', teamId: c, name: 'C3' });
  return state;
}

function withWords(state: ReturnType<typeof seededSetup>) {
  let next = gameReducer(state, { type: 'START_WORD_ENTRY' });
  const roster = next.teams.flatMap((t) => t.players.map((p) => ({ teamId: t.id, playerId: p.id })));
  roster.forEach((r, i) => {
    next = gameReducer(next, { type: 'SET_PLAYER_WORDS', teamId: r.teamId, playerId: r.playerId, words: [`w${i}a`, `w${i}b`] });
  });
  return next;
}

/** One player guesses every word that is still in the pot. */
function guessWholePot(state: GameState) {
  const remaining = state.pot.length;
  let next = gameReducer(state, { type: 'START_TURN' });
  for (let i = 0; i < remaining; i++) next = gameReducer(next, { type: 'CORRECT_GUESS' });
  if (next.phase === 'turnReview') next = gameReducer(next, { type: 'CONTINUE_TURN' });
  return next;
}

/** Closes the current round, shows the rules screen and starts the next round. */
function toRound(state: GameState, round: number) {
  let next = gameReducer(state, { type: 'END_ROUND' });
  next = gameReducer(next, { type: 'NEXT_ROUND' });
  if (round <= 3) next = gameReducer(next, { type: 'START_ROUND', round });
  return next;
}

console.log('\nsetup');
check('start met lege teams is ongeldig', () => {
  assert.equal(isSetupValid(initialGameState), false);
});
check('1 team is ongeldig', () => {
  let s = gameReducer(initialGameState, { type: 'ADD_TEAM', name: 'A' });
  s = gameReducer(s, { type: 'ADD_PLAYER', teamId: s.teams[0].id, name: 'x' });
  s = gameReducer(s, { type: 'ADD_PLAYER', teamId: s.teams[0].id, name: 'y' });
  assert.equal(isSetupValid(s), false);
});
check('2 teams met 1 speler is ongeldig', () => {
  let s = seededSetup();
  s = gameReducer(s, { type: 'REMOVE_PLAYER', teamId: s.teams[0].id, playerId: s.teams[0].players[1].id });
  assert.equal(isSetupValid(s), false);
});
check('2 teams met 2 spelers is geldig', () => {
  let s = gameReducer(initialGameState, { type: 'ADD_TEAM', name: 'A' });
  s = gameReducer(s, { type: 'ADD_TEAM', name: 'B' });
  s.teams.forEach((t) => {
    s = gameReducer(s, { type: 'ADD_PLAYER', teamId: t.id, name: 'p1' });
    s = gameReducer(s, { type: 'ADD_PLAYER', teamId: t.id, name: 'p2' });
  });
  assert.equal(isSetupValid(s), true);
});
check('START_WORD_ENTRY genegeert ongeldige setup', () => {
  const s = gameReducer(initialGameState, { type: 'START_WORD_ENTRY' });
  assert.equal(s.phase, 'setup');
});
check('timer wordt geklemd', () => {
  assert.equal(gameReducer(initialGameState, { type: 'SET_TURN_SECONDS', seconds: 5 }).turnSeconds, 15);
  assert.equal(gameReducer(initialGameState, { type: 'SET_TURN_SECONDS', seconds: 9999 }).turnSeconds, 300);
  assert.equal(gameReducer(initialGameState, { type: 'SET_TURN_SECONDS', seconds: 45 }).turnSeconds, 45);
});
check('team verwijderen wist de score', () => {
  let s = seededSetup();
  const id = s.teams[2].id;
  s = gameReducer(s, { type: 'REMOVE_TEAM', teamId: id });
  assert.equal(s.teams.length, 2);
  assert.equal(id in s.scores, false);
});

check('ENSURE_DEFAULT_TEAMS vult twee teams met standaardnamen', () => {
  const s = gameReducer(initialGameState, { type: 'ENSURE_DEFAULT_TEAMS' });
  assert.deepEqual(s.teams.map((t) => t.name), ['Team 1', 'Team 2']);
  assert.deepEqual(s.teams.map((t) => t.players.map((p) => p.name)), [
    ['Speler 1', 'Speler 2'],
    ['Speler 3', 'Speler 4'],
  ]);
  assert.equal(isSetupValid(s), true, 'de wizard start direct in een geldige opstelling');
  assert.deepEqual(Object.values(s.scores), [0, 0]);
});
check('ENSURE_DEFAULT_TEAMS raakt bestaande teams niet', () => {
  const once = gameReducer(initialGameState, { type: 'ENSURE_DEFAULT_TEAMS' });
  const twice = gameReducer(once, { type: 'ENSURE_DEFAULT_TEAMS' });
  assert.equal(twice, once, 'tweede aanroep doet niets');
});
check('ASSIGN_ACCOUNT_PLAYER koppelt account aan Speler 1', () => {
  let s = gameReducer(initialGameState, { type: 'ENSURE_DEFAULT_TEAMS' });
  const secondPlayerName = s.teams[0].players[1].name;
  s = gameReducer(s, { type: 'ASSIGN_ACCOUNT_PLAYER', userId: 'user-1', name: 'Sanne' });
  assert.equal(s.teams[0].players[0].name, 'Sanne');
  assert.equal(s.teams[0].players[0].userId, 'user-1');
  assert.equal(s.teams[0].players[1].name, secondPlayerName, 'andere spelers blijven staan');
  assert.equal(s.teams[1].players.some((p) => p.userId), false, 'alleen Speler 1 is gekoppeld');
  assert.equal(s.teams[0].players.length, 2);
});
check('ASSIGN_ACCOUNT_PLAYER is idempotent', () => {
  const once = gameReducer(gameReducer(initialGameState, { type: 'ENSURE_DEFAULT_TEAMS' }), {
    type: 'ASSIGN_ACCOUNT_PLAYER',
    userId: 'user-1',
    name: 'Sanne',
  });
  const twice = gameReducer(once, { type: 'ASSIGN_ACCOUNT_PLAYER', userId: 'user-1', name: 'Sanne' });
  assert.equal(twice, once);
});
check('ADD_PLAYER koppelt een account en weigert dubbele accounts', () => {
  let s = gameReducer(initialGameState, { type: 'ENSURE_DEFAULT_TEAMS' });
  const firstTeam = s.teams[0].id;
  const secondTeam = s.teams[1].id;
  s = gameReducer(s, { type: 'ADD_PLAYER', teamId: firstTeam, name: 'Sanne', userId: 'user-2' });
  assert.equal(s.teams[0].players.at(-1)?.userId, 'user-2');
  s = gameReducer(s, { type: 'ADD_PLAYER', teamId: firstTeam, name: 'Sanne', userId: 'user-3' });
  assert.equal(s.teams[0].players.at(-1)?.name, 'Sanne 2');
  const count = s.teams.flatMap((team) => team.players).length;
  s = gameReducer(s, { type: 'ADD_PLAYER', teamId: secondTeam, name: 'Sanne', userId: 'user-2' });
  assert.equal(s.teams.flatMap((team) => team.players).length, count, 'zelfde account kan maar een speler zijn');
});
check('team- en spelernamen zijn aan te passen', () => {
  let s = gameReducer(initialGameState, { type: 'ENSURE_DEFAULT_TEAMS' });
  const teamId = s.teams[0].id;
  const playerId = s.teams[0].players[0].id;
  s = gameReducer(s, { type: 'RENAME_TEAM', teamId, name: 'De Boksers' });
  s = gameReducer(s, { type: 'RENAME_PLAYER', teamId, playerId, name: 'Sanne' });
  assert.equal(s.teams[0].name, 'De Boksers');
  assert.equal(s.teams[0].players[0].name, 'Sanne');
  const same = gameReducer(s, { type: 'RENAME_PLAYER', teamId, playerId, name: '   ' });
  assert.equal(same.teams[0].players[0].name, 'Sanne', 'lege naam wordt genegeerd');
});
check('woorden per speler is instelbaar en begrensd', () => {
  assert.equal(gameReducer(initialGameState, { type: 'SET_WORDS_PER_PLAYER', count: 3 }).wordsPerPlayer, 3);
  assert.equal(gameReducer(initialGameState, { type: 'SET_WORDS_PER_PLAYER', count: 0 }).wordsPerPlayer, 1);
  assert.equal(gameReducer(initialGameState, { type: 'SET_WORDS_PER_PLAYER', count: 99 }).wordsPerPlayer, 10);
});
check('instelling bepaalt hoeveel woorden worden bewaard', () => {
  let s = gameReducer(gameReducer(initialGameState, { type: 'ENSURE_DEFAULT_TEAMS' }), { type: 'SET_WORDS_PER_PLAYER', count: 2 });
  s = gameReducer(s, { type: 'START_WORD_ENTRY' });
  const t = s.teams[0];
  s = gameReducer(s, { type: 'SET_PLAYER_WORDS', teamId: t.id, playerId: t.players[0].id, words: ['a', 'b', 'c', 'd'] });
  assert.equal(s.wordEntries.length, 2);
});

console.log('\nwoorden');
check('woorden worden opgeslagen en geknipt op 5', () => {
  let s = gameReducer(seededSetup(), { type: 'START_WORD_ENTRY' });
  const t = s.teams[0];
  s = gameReducer(s, { type: 'SET_PLAYER_WORDS', teamId: t.id, playerId: t.players[0].id, words: ['1', '2', '3', '4', '5', '6', '7'] });
  assert.equal(s.wordEntries.length, 5);
});
check('tussenopslaan kan later worden overschreven', () => {
  let s = gameReducer(seededSetup(), { type: 'START_WORD_ENTRY' });
  const t = s.teams[0];
  const p = t.players[0];
  s = gameReducer(s, { type: 'SET_PLAYER_WORDS', teamId: t.id, playerId: p.id, words: ['a'] });
  assert.equal(s.wordEntries.length, 1);
  s = gameReducer(s, { type: 'SET_PLAYER_WORDS', teamId: t.id, playerId: p.id, words: ['a', 'b'] });
  assert.equal(s.wordEntries.length, 2, 'geen duplicaten bij opnieuw opslaan');
});
check('START_GAME zonder woorden doet niets', () => {
  const s = gameReducer(seededSetup(), { type: 'START_WORD_ENTRY' });
  assert.equal(gameReducer(s, { type: 'START_GAME', startTeamIndex: 0 }).phase, 'wordEntry');
});
check('gameId blijft gelijk tijdens een potje', () => {
  let s = withWords(seededSetup());
  assert.ok(s.gameId);
  const gameId = s.gameId;
  s = gameReducer(s, { type: 'START_GAME', startTeamIndex: 0 });
  assert.equal(s.gameId, gameId);
  s = gameReducer(s, { type: 'RESET' });
  assert.equal(s.gameId, null);
});
check('pot bevat elk woord precies eenmaal', () => {
  const s = gameReducer(withWords(seededSetup()), { type: 'START_GAME', startTeamIndex: 0 });
  const r = gameReducer(s, { type: 'START_ROUND', round: 1 });
  assert.equal(s.phase, 'roundIntro');
  assert.equal(s.currentRound, 1);
  assert.equal(s.pot.length, 0, 'pot blijft leeg tot de ronde echt start');
  assert.equal(new Set(r.pot).size, allWords(r).length);
  assert.equal(r.currentWord, r.pot[r.pot.length - 1]);
});

console.log('\nbeurten en rotatie');
check('beurten wisselen altijd van team', () => {
  let s = gameReducer(withWords(seededSetup()), { type: 'START_GAME', startTeamIndex: 0 });
  s = gameReducer(s, { type: 'START_ROUND', round: 1 });
  const order: string[] = [];
  for (let i = 0; i < 12; i++) {
    order.push(`${s.currentTeamIndex}/${s.currentPlayerIndex}`);
    s = gameReducer(s, { type: 'START_TURN' });
    s = gameReducer(s, { type: 'END_TURN' });
    s = gameReducer(s, { type: 'CONTINUE_TURN' });
    assert.equal(s.currentTeamIndex, (i + 1) % 3, `verwacht team ${(i + 1) % 3} op beurt ${i + 1}`);
  }
  for (let teamIndex = 0; teamIndex < 3; teamIndex++) {
    const size = seededSetup().teams[teamIndex].players.length;
    const players = new Set(order.filter((o) => o.startsWith(`${teamIndex}/`)).map((o) => o.split('/')[1]));
    assert.deepEqual([...players].sort(), [...Array(size).keys()].map(String).sort(), `team ${teamIndex} komt elke speler aan bod`);
  }
});
check('twee teams: A1 B1 A2 B2 ...', () => {
  let s = gameReducer(initialGameState, { type: 'ADD_TEAM', name: 'A' });
  s = gameReducer(s, { type: 'ADD_TEAM', name: 'B' });
  const teamIds = s.teams.map((t) => t.id);
  teamIds.forEach((teamId) => {
    s = gameReducer(s, { type: 'ADD_PLAYER', teamId, name: '1' });
    s = gameReducer(s, { type: 'ADD_PLAYER', teamId, name: '2' });
  });
  s = gameReducer(s, { type: 'START_WORD_ENTRY' });
  s.teams.forEach((team) =>
    team.players.forEach((player) => {
      s = gameReducer(s, { type: 'SET_PLAYER_WORDS', teamId: team.id, playerId: player.id, words: [`${team.name}-${player.name}`] });
    })
  );
  s = gameReducer(s, { type: 'START_GAME', startTeamIndex: 0 });
  s = gameReducer(s, { type: 'START_ROUND', round: 1 });
  const order: string[] = [];
  for (let i = 0; i < 6; i++) {
    const team = s.teams[s.currentTeamIndex];
    order.push(`${team.name}${team.players[s.currentPlayerIndex].name}`);
    s = gameReducer(s, { type: 'START_TURN' });
    s = gameReducer(s, { type: 'END_TURN' });
    s = gameReducer(s, { type: 'CONTINUE_TURN' });
  }
  assert.equal(order.join(' '), 'A1 B1 A2 B2 A1 B1');
});
check('ongelijke teamgroottes blijven wisselen', () => {
  let s = withWords(seededSetup());
  s = gameReducer(s, { type: 'START_GAME', startTeamIndex: 0 });
  s = gameReducer(s, { type: 'START_ROUND', round: 1 });
  const teams = new Set<number>();
  for (let i = 0; i < 9; i++) {
    teams.add(s.currentTeamIndex);
    s = gameReducer(s, { type: 'START_TURN' });
    s = gameReducer(s, { type: 'END_TURN' });
    s = gameReducer(s, { type: 'CONTINUE_TURN' });
  }
  assert.deepEqual([...teams].sort(), [0, 1, 2]);
});
check('nextPoint houdt rekening met lege teams', () => {
  const s = initialGameState;
  assert.deepEqual(nextPoint(s), { teamIndex: 0, playerIndex: 0 });
});

console.log('\nscoren');
check('goed gokken telt voor het juiste team', () => {
  let s = gameReducer(withWords(seededSetup()), { type: 'START_GAME', startTeamIndex: 0 });
  s = gameReducer(s, { type: 'START_ROUND', round: 1 });
  s = gameReducer(s, { type: 'START_TURN' });
  const teamId = s.teams[s.currentTeamIndex].id;
  const openWord = s.currentWord;
  s = gameReducer(s, { type: 'CORRECT_GUESS' });
  assert.equal(s.scores[teamId], 1);
  assert.equal(s.turnPoints, 1);
  assert.equal(s.totalWords, 1);
  assert.equal(s.pot.includes(openWord!), false, 'geraden woord verdwijnt uit de pot');
  assert.equal(s.currentWord, s.pot[s.pot.length - 1]);
});
check('afkeuren haalt het punt weg en legt het woord terug in de pot', () => {
  let s = gameReducer(withWords(seededSetup()), { type: 'START_GAME', startTeamIndex: 0 });
  s = gameReducer(s, { type: 'START_ROUND', round: 1 });
  s = gameReducer(s, { type: 'START_TURN', now: 1_000 });
  const teamId = s.teams[s.currentTeamIndex].id;
  const word = s.currentWord!;
  const size = s.pot.length;
  s = gameReducer(s, { type: 'CORRECT_GUESS', now: 3_000 });
  const guess = s.acceptedGuesses[0];
  assert.equal(guess.word, word);
  s = gameReducer(s, { type: 'REJECT_GUESS', guessId: guess.id });
  assert.equal(s.scores[teamId], 0);
  assert.equal(s.turnPoints, 0);
  assert.equal(s.totalWords, 0);
  assert.equal(s.acceptedGuesses.length, 0);
  assert.equal(s.guessTimes.length, 0);
  assert.equal(s.guessStreak, 0);
  assert.equal(s.maxGuessStreak, 0);
  assert.equal(s.pot.length, size, 'afgekeurd woord staat weer in de pot');
  assert.ok(s.pot.includes(word));
  assert.equal(s.currentWord, s.pot[s.pot.length - 1], 'huidige woord blijft bovenaan de pot');
});
check('afkeuren herberekent de reeks en laat eerdere woorden staan', () => {
  let s = gameReducer(withWords(seededSetup()), { type: 'START_GAME', startTeamIndex: 0 });
  s = gameReducer(s, { type: 'START_ROUND', round: 1 });
  s = gameReducer(s, { type: 'START_TURN' });
  const teamId = s.teams[s.currentTeamIndex].id;
  s = gameReducer(s, { type: 'CORRECT_GUESS' });
  s = gameReducer(s, { type: 'CORRECT_GUESS' });
  assert.equal(s.guessStreak, 2);
  assert.equal(s.maxGuessStreak, 2);
  s = gameReducer(s, { type: 'REJECT_GUESS', guessId: s.acceptedGuesses[0].id });
  assert.equal(s.scores[teamId], 1);
  assert.equal(s.totalWords, 1);
  assert.equal(s.acceptedGuesses.length, 1);
  assert.equal(s.guessStreak, 1);
  assert.equal(s.maxGuessStreak, 1);
});
check('afkeuren houdt rekening met een pas als reeksbreuk', () => {
  let s = gameReducer(withWords(seededSetup()), { type: 'START_GAME', startTeamIndex: 0 });
  s = gameReducer(s, { type: 'START_ROUND', round: 1 });
  s = gameReducer(s, { type: 'START_TURN' });
  s = gameReducer(s, { type: 'CORRECT_GUESS' });
  s = gameReducer(s, { type: 'PASS_GUESS' });
  s = gameReducer(s, { type: 'CORRECT_GUESS' });
  assert.equal(s.acceptedGuesses[0].passes, 0);
  assert.equal(s.acceptedGuesses[1].passes, 1);
  s = gameReducer(s, { type: 'REJECT_GUESS', guessId: s.acceptedGuesses[1].id });
  assert.equal(s.guessStreak, 0, 'de pas blijft een reeksbreuk');
  assert.equal(s.maxGuessStreak, 1);
});
check('afkeuren na een beurt raakt de nieuwe beurtpunten niet', () => {
  let s = gameReducer(withWords(seededSetup()), { type: 'START_GAME', startTeamIndex: 0 });
  s = gameReducer(s, { type: 'START_ROUND', round: 1 });
  s = gameReducer(s, { type: 'START_TURN' });
  const teamId = s.teams[s.currentTeamIndex].id;
  s = gameReducer(s, { type: 'CORRECT_GUESS' });
  const guess = s.acceptedGuesses[0];
  s = gameReducer(s, { type: 'END_TURN' });
  assert.equal(s.phase, 'turnReview', 'eerst de woorden controleren');
  s = gameReducer(s, { type: 'REJECT_GUESS', guessId: guess.id });
  s = gameReducer(s, { type: 'CONTINUE_TURN' });
  assert.equal(s.phase, 'handoff');
  assert.equal(s.scores[teamId], 0);
  assert.equal(s.turnPoints, 0);
  assert.equal(s.totalWords, 0);
});
check('pas geeft geen punt en houdt het woord in de pot', () => {
  let s = gameReducer(withWords(seededSetup()), { type: 'START_GAME', startTeamIndex: 0 });
  s = gameReducer(s, { type: 'START_ROUND', round: 1 });
  s = gameReducer(s, { type: 'START_TURN' });
  const teamId = s.teams[s.currentTeamIndex].id;
  const size = s.pot.length;
  s = gameReducer(s, { type: 'PASS_GUESS' });
  assert.equal(s.scores[teamId], 0);
  assert.equal(s.turnPasses, 1);
  assert.equal(s.pot.length, size);
  assert.equal(s.pot.includes(s.currentWord!), true);
});
check('tijdverloop rekent af en wisselt van beurt', () => {
  let s = gameReducer(withWords(seededSetup()), { type: 'START_GAME', startTeamIndex: 0 });
  s = gameReducer(s, { type: 'SET_TURN_SECONDS', seconds: 30 });
  s = gameReducer(s, { type: 'START_ROUND', round: 1 });
  s = gameReducer(s, { type: 'START_TURN' });
  const start = s.timerStartedAt!;
  s = gameReducer(s, { type: 'TICK', now: start + 10_000 });
  assert.equal(s.timerRemaining, 20);
  const before = `${s.currentTeamIndex}/${s.currentPlayerIndex}`;
  s = gameReducer(s, { type: 'TICK', now: start + 30_000 });
  assert.equal(s.timerRemaining, 30, 'timer reset bij 0');
  assert.equal(s.phase, 'turnReview');
  s = gameReducer(s, { type: 'CONTINUE_TURN' });
  assert.equal(s.phase, 'handoff');
  assert.notEqual(`${s.currentTeamIndex}/${s.currentPlayerIndex}`, before);
});
check('TICK doet niets als de klok niet loopt', () => {
  const s = gameReducer(withWords(seededSetup()), { type: 'START_GAME', startTeamIndex: 0 });
  assert.equal(gameReducer(s, { type: 'TICK', now: Date.now() }).timerRemaining, s.timerRemaining);
});
check('pot leeg sluit de ronde af', () => {
  let s = gameReducer(withWords(seededSetup()), { type: 'START_GAME', startTeamIndex: 0 });
  s = gameReducer(s, { type: 'START_ROUND', round: 1 });
  const total = s.pot.length;
  s = guessWholePot(s);
  assert.equal(s.pot.length, 0);
  assert.equal(s.currentWord, null);
  assert.equal(s.phase, 'roundReview');
  assert.equal(s.totalWords, total);
});
check('pot leeg toont eerst de woordencontrole', () => {
  let s = gameReducer(withWords(seededSetup()), { type: 'START_GAME', startTeamIndex: 0 });
  s = gameReducer(s, { type: 'START_ROUND', round: 1 });
  const remaining = s.pot.length;
  s = gameReducer(s, { type: 'START_TURN' });
  for (let i = 0; i < remaining; i++) s = gameReducer(s, { type: 'CORRECT_GUESS' });
  assert.equal(s.pot.length, 0);
  assert.equal(s.phase, 'turnReview', 'eerst de woorden controleren');
  s = gameReducer(s, { type: 'CONTINUE_TURN' });
  assert.equal(s.phase, 'roundReview');
});

console.log('\nrondes');
check('ronde 1 -> review -> intro ronde 2 met pot refill', () => {
  let s = gameReducer(withWords(seededSetup()), { type: 'START_GAME', startTeamIndex: 0 });
  s = gameReducer(s, { type: 'START_ROUND', round: 1 });
  const total = s.pot.length;
  s = guessWholePot(s);
  s = gameReducer(s, { type: 'END_ROUND' });
  assert.equal(s.phase, 'roundReview');
  assert.deepEqual(s.roundResults, [{ round: 1, completed: true }]);
  s = gameReducer(s, { type: 'NEXT_ROUND' });
  assert.equal(s.phase, 'roundIntro', 'regelscherm wordt getoond voor ronde 2');
  assert.equal(s.currentRound, 2);
  s = gameReducer(s, { type: 'START_ROUND', round: 2 });
  assert.equal(s.phase, 'handoff');
  assert.equal(s.pot.length, total, 'pot is weer vol met alle woorden');
  assert.deepEqual(s.roundResults, [{ round: 1, completed: true }, { round: 2, completed: false }]);
  assert.equal(s.turnsThisRound, 0);
});
check('score en totaal blijven cumuleren over rondes', () => {
  let s = gameReducer(withWords(seededSetup()), { type: 'START_GAME', startTeamIndex: 0 });
  s = gameReducer(s, { type: 'START_ROUND', round: 1 });
  const perRound = s.pot.length;
  s = guessWholePot(s);
  s = toRound(s, 2);
  assert.equal(Object.values(s.scores).reduce((a, b) => a + b, 0), perRound);
  assert.equal(s.totalWords, perRound);
  s = gameReducer(s, { type: 'START_TURN' });
  s = gameReducer(s, { type: 'CORRECT_GUESS' });
  assert.equal(s.totalWords, perRound + 1, 'totaal over de hele partij blijft oplopen');
  assert.equal(Object.values(s.scores).reduce((a, b) => a + b, 0), perRound + 1);
});
check('ronde 3 eindigt op de samenvatting met winnaars', () => {
  let s = gameReducer(withWords(seededSetup()), { type: 'START_GAME', startTeamIndex: 0 });
  s = gameReducer(s, { type: 'START_ROUND', round: 1 });
  s = guessWholePot(s);
  // Het team dat de pot leegmaakt begint ook de volgende ronde, dus hetzelfde
  // team blijft aan zet en loopt uit op de rest.
  for (const round of [2, 3] as const) {
    s = toRound(s, round);
    s = guessWholePot(s);
  }
  s = gameReducer(s, { type: 'END_ROUND' });
  assert.equal(s.phase, 'summary');
  const best = Math.max(...s.teams.map((t) => s.scores[t.id] ?? 0));
  assert.deepEqual(s.winners, s.teams.filter((t) => s.scores[t.id] === best).map((t) => t.id));
  assert.equal(s.winners.length, 1, 'het team dat elke pot leegmaakte wint');
  assert.equal(s.winners[0], s.teams[0].id);
  assert.deepEqual(s.roundResults, [
    { round: 1, completed: true },
    { round: 2, completed: true },
    { round: 3, completed: true },
  ]);
});
check('de startploeg van ronde 1 is willekeurig maar altijd geldig', () => {
  const seen = new Set<number>();
  for (let i = 0; i < 200; i++) {
    const s = gameReducer(withWords(seededSetup()), { type: 'START_GAME' });
    assert.ok(s.currentTeamIndex >= 0 && s.currentTeamIndex < 3, 'startploeg bestaat');
    seen.add(s.currentTeamIndex);
  }
  assert.ok(seen.size > 1, 'de startploeg varieert over de potjes');
});
check('een team dat de pot leegmaakt begint ook de volgende ronde', () => {
  let s = gameReducer(withWords(seededSetup()), { type: 'START_GAME', startTeamIndex: 1 });
  s = gameReducer(s, { type: 'START_ROUND', round: 1 });
  assert.equal(s.currentTeamIndex, 1, 'ronde 1 begint bij de gekozen ploeg');
  s = guessWholePot(s);
  assert.notEqual(s.currentTeamIndex, 1, 'na pot leeg is beurt doorgeschoven');
  s = toRound(s, 2);
  assert.equal(s.currentTeamIndex, 1, 'de ploeg die de pot leegdemaakte begint ronde 2');
});
check('dezelfde speler die de pot leegmaakt begint de volgende ronde', () => {
  let s = gameReducer(withWords(seededSetup()), { type: 'START_GAME', startTeamIndex: 1 });
  s = gameReducer(s, { type: 'START_ROUND', round: 1 });
  for (let i = 0; i < 3; i++) {
    s = gameReducer(s, { type: 'START_TURN' });
    s = gameReducer(s, { type: 'END_TURN' });
    s = gameReducer(s, { type: 'CONTINUE_TURN' });
  }
  assert.equal(s.currentTeamIndex, 1);
  assert.equal(s.currentPlayerIndex, 1, 'tweede speler van team B is aan zet');
  s = guessWholePot(s);
  s = toRound(s, 2);
  assert.equal(s.currentTeamIndex, 1, 'hetzelfde team begint ronde 2');
  assert.equal(s.currentPlayerIndex, 1, 'dezelfde speler begint ronde 2');
});
check('een gestopte beurt geeft de andere ploeg de volgende ronde', () => {
  let s = gameReducer(withWords(seededSetup()), { type: 'START_GAME', startTeamIndex: 0 });
  s = gameReducer(s, { type: 'START_ROUND', round: 1 });
  s = gameReducer(s, { type: 'START_TURN' });
  s = gameReducer(s, { type: 'END_TURN' });
  s = gameReducer(s, { type: 'CONTINUE_TURN' });
  assert.equal(s.currentTeamIndex, 1, 'de beurt schuift op naar het volgende team');
  s = gameReducer(s, { type: 'END_ROUND' });
  s = gameReducer(s, { type: 'NEXT_ROUND' });
  s = gameReducer(s, { type: 'START_ROUND', round: 2 });
  assert.equal(s.currentTeamIndex, 1, 'ronde 2 begint bij het team dat als laatste aan zet was');
});
check('gelijkspel geeft meerdere winnaars', () => {
  const base = gameReducer(withWords(seededSetup()), { type: 'START_GAME', startTeamIndex: 0 });
  const tieState: GameState = {
    ...base,
    phase: 'roundReview',
    currentRound: 3,
    scores: Object.fromEntries(base.teams.map((t) => [t.id, 4])),
  };
  const s = gameReducer(tieState, { type: 'END_ROUND' });
  assert.equal(s.phase, 'summary');
  assert.equal(s.winners.length, base.teams.length, 'alle teams winnen bij gelijkspel');
});
check('NEXT_ROND blijft binnen de drie rondes', () => {
  let s = gameReducer(withWords(seededSetup()), { type: 'START_GAME', startTeamIndex: 0 });
  s = gameReducer(s, { type: 'NEXT_ROUND' });
  s = gameReducer(s, { type: 'NEXT_ROUND' });
  s = gameReducer(s, { type: 'NEXT_ROUND' });
  s = gameReducer(s, { type: 'NEXT_ROUND' });
  assert.equal(s.currentRound, 3);
});
check('RESET gaat naar setup maar onthoudt teams en spelernamen', () => {
  const seeded = withWords(seededSetup());
  let s = gameReducer(seeded, { type: 'START_GAME', startTeamIndex: 0 });
  s = gameReducer(s, { type: 'SET_TURN_SECONDS', seconds: 90 });
  s = gameReducer(s, { type: 'START_ROUND', round: 1 });
  s = gameReducer(s, { type: 'RESET' });
  assert.equal(s.phase, 'setup', 'spel verlaten gaat terug naar het hoofdmenu');
  assert.deepEqual(s.teams, seeded.teams, 'teams, spelers en namen blijven bewaard');
  assert.equal(s.wordEntries.length, 0);
  assert.equal(s.scores && Object.keys(s.scores).length, 0);
  assert.equal(s.turnSeconds, 90);
  s = gameReducer(s, { type: 'SET_WORDS_PER_PLAYER', count: 8 });
  s = gameReducer(s, { type: 'RESET' });
  assert.equal(s.wordsPerPlayer, 8, 'woorden per speler blijft staan voor het volgende spel');
});
check('EXIT gaat naar het hoofdmenu en onthoudt teams', () => {
  const seeded = withWords(seededSetup());
  let s = gameReducer(seeded, { type: 'START_GAME', startTeamIndex: 0 });
  s = gameReducer(s, { type: 'START_ROUND', round: 1 });
  s = gameReducer(s, { type: 'EXIT' });
  assert.equal(s.phase, 'menu', 'stoppen gaat naar het hoofdmenu');
  assert.deepEqual(s.teams, seeded.teams, 'teams en spelers blijven bewaard');
  assert.equal(s.gameId, null, 'het potje is afgelopen');
});
check('NEW_GAME houdt teams en begint meteen bij team 1', () => {
  const seeded = withWords(seededSetup());
  let s = gameReducer(seeded, { type: 'START_GAME', startTeamIndex: 0 });
  s = gameReducer(s, { type: 'START_ROUND', round: 1 });
  s = guessWholePot(s);
  s = gameReducer(s, { type: 'NEW_GAME' });
  assert.equal(s.phase, 'wordEntry', 'opnieuw spelen gaat direct woorden invullen');
  assert.equal(s.currentTeamIndex, 0, 'begint bij het eerste team');
  assert.equal(s.currentPlayerIndex, 0);
  assert.deepEqual(s.teams, seeded.teams, 'alle teams, spelers, namen en kleuren blijven staan');
  assert.equal(s.wordEntries.length, 0, 'woorden worden opnieuw gekozen');
  assert.equal(s.totalWords, 0);
  assert.equal(Object.keys(s.scores).length, 0);
  assert.equal(s.winners.length, 0);
  assert.equal(s.roundResults.length, 0);
});

console.log('\nrandomizer');
check('woordenbank bevat alleen bruikbare woorden', () => {
  assert.ok(WORD_BANK.length > 250, `verwacht een volle woordenbank, kreeg ${WORD_BANK.length}`);
  assert.equal(new Set(WORD_BANK).size, WORD_BANK.length, 'geen dubbele woorden');
  for (const word of WORD_BANK) {
    assert.equal(word, word.trim().toLowerCase(), `"${word}" moet schoon en zonder hoofdletters zijn`);
  }
});
check('rollen levert een woord uit de bank', () => {
  const word = pickRandomWord();
  assert.ok(WORD_BANK.includes(word), `"${word}" staat niet in de woordenbank`);
});
check('rollen slaat gebruikte woorden over', () => {
  const used = WORD_BANK.slice(0, 40);
  for (let i = 0; i < 60; i++) {
    const word = pickRandomWord(used);
    assert.ok(!used.includes(word), `"${word}" was al in gebruik`);
    assert.ok(WORD_BANK.includes(word));
  }
});
check('opnieuw rollen levert een ander woord op', () => {
  const used = ['aardappel', 'aardbei', 'accordeon', 'agenda', 'alarm'];
  const results = new Set(Array.from({ length: 40 }, () => pickRandomWord(used)));
  assert.ok(results.size > 1, 'herhaald rollen levert verschillende woorden op');
  for (const word of results) assert.ok(!used.includes(word));
});
check('elke taal heeft een eigen, schone woordenbank', () => {
  const banks = { en: EN_WORD_BANK, de: DE_WORD_BANK, fr: FR_WORD_BANK };
  for (const [lang, bank] of Object.entries(banks)) {
    assert.ok(bank.length > 250, `${lang} heeft te weinig woorden (${bank.length})`);
    assert.equal(new Set(bank).size, bank.length, `${lang} bevat dubbele woorden`);
    for (const word of bank) {
      assert.equal(word, word.trim().toLowerCase(), `"${word}" in ${lang} moet schoon en zonder hoofdletters zijn`);
    }
  }
});
check('rollen gebruikt de woordenbank van de gekozen taal', () => {
  for (const [lang, bank] of Object.entries({ nl: WORD_BANK, en: EN_WORD_BANK, de: DE_WORD_BANK, fr: FR_WORD_BANK })) {
    const word = pickRandomWord([], lang as 'nl' | 'en' | 'de' | 'fr');
    assert.ok(bank.includes(word), `"${word}" staat niet in de ${lang}-bank`);
  }
});

console.log('\ncategories');
check('elke categorie heeft schone woorden in elke taal', () => {
  for (const id of WORD_CATEGORY_IDS) {
    for (const lang of ['nl', 'en', 'de', 'fr'] as const) {
      const words = categoryWords(id, lang);
      assert.ok(words.length >= 20, `${id}/${lang} heeft te weinig woorden (${words.length})`);
      assert.equal(new Set(words).size, words.length, `${id}/${lang} bevat dubbele woorden`);
      for (const word of words) {
        assert.equal(word, word.trim().toLowerCase(), `"${word}" in ${id}/${lang} moet schoon en in kleine letters zijn`);
      }
    }
  }
});
check('starten met een categorie slaat de woordinvoer over', () => {
  const setup = seededSetup();
  const next = gameReducer(setup, { type: 'START_CATEGORY_GAME', language: 'nl', category: 'animals' });
  assert.equal(next.phase, 'roundIntro');
  assert.equal(next.currentRound, 1);
  const expected = next.teams.reduce((sum, team) => sum + team.players.length * next.wordsPerPlayer, 0);
  assert.equal(next.wordEntries.length, expected, 'elke spelersplek krijgt woorden');
  assert.ok(allWords(next).length > 0, 'de pot heeft woorden');
  const round = gameReducer(next, { type: 'START_ROUND', round: 1 });
  assert.equal(round.phase, 'handoff');
  assert.ok(round.pot.length > 0, 'de pot is gevuld bij de ronde-start');
});
check('nieuw spel met een categorie vult de woorden opnieuw', () => {
  let s = gameReducer(seededSetup(), { type: 'START_CATEGORY_GAME', language: 'fr', category: 'food' });
  s = gameReducer(s, { type: 'NEW_GAME', language: 'fr' });
  assert.equal(s.phase, 'roundIntro');
  assert.ok(s.wordEntries.length > 0);
});
check('zonder categorie blijft nieuw spel bij handmatige invoer', () => {
  const s = gameReducer(seededSetup(), { type: 'NEW_GAME' });
  assert.equal(s.phase, 'wordEntry');
  assert.equal(s.wordEntries.length, 0);
});

console.log('\nstandings');
check('rangschikking deelt gelijke scores', () => {
  const rows = [
    { teamId: 'a', name: 'A', color: '#fff', score: 5 },
    { teamId: 'b', name: 'B', color: '#fff', score: 3 },
    { teamId: 'c', name: 'C', color: '#fff', score: 3 },
    { teamId: 'd', name: 'D', color: '#fff', score: 0 },
  ];
  const ranked = rankStandings(rows);
  assert.deepEqual(ranked.map((r) => `${r.rank}:${r.name}`), ['1:A', '2:B', '2:C', '4:D']);
  assert.deepEqual(ranked.filter((r) => r.isWinner).map((r) => r.name), ['A']);
});
check('teamScoresOf gebruikt teamkleuren en scores', () => {
  const s = seededSetup();
  const rows = teamScoresOf(s.teams, { [s.teams[0].id]: 7, [s.teams[1].id]: 2 });
  assert.equal(rows[0].score, 7);
  assert.equal(rows[1].score, 2);
  assert.equal(rows[2].score, 0, 'ontbrekende score telt als 0');
  assert.equal(rows[0].color, '#60A5FA');
  assert.equal(rows[1].color, '#FB923C');
});

console.log('\nprofile names');
check('standaardnamen zijn gereserveerd', () => {
  for (const name of ['Speler', 'Speler 1', ' speler 12 ', 'Player 2', 'Spieler 3', 'Joueur 4']) {
    assert.equal(isReservedProfileName(name), true, name);
    assert.equal(isProfileNameFormatValid(name), false, name);
  }
});
check('gewone namen blijven beschikbaar', () => {
  for (const name of ['Sanne', 'San ne', 'Spelers', 'Speler 1x']) {
    assert.equal(isReservedProfileName(name), false, name);
    assert.equal(isProfileNameFormatValid(name), true, name);
  }
});
check('naamlimiet blijft maximaal 10 tekens', () => {
  assert.equal(MAX_PROFILE_NAME_LENGTH, 10);
  assert.equal(isProfileNameFormatValid('1234567890'), true);
  assert.equal(isProfileNameFormatValid('12345678901'), false);
});
check('alleen bevestigde metadata geldt als gekozen naam', () => {
  assert.equal(hasConfirmedProfileName(null), false);
  assert.equal(hasConfirmedProfileName({}), false);
  assert.equal(hasConfirmedProfileName({ user_metadata: { name_confirmed: false } }), false);
  assert.equal(hasConfirmedProfileName({ user_metadata: { name_confirmed: true } }), true);
});

console.log(failures === 0 ? '\nAlles slaagt\n' : `\n${failures} test(s) gefaald\n`);
process.exit(failures === 0 ? 0 : 1);
