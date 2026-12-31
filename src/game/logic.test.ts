import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TANGLISH_WORDS,
  isGuessClose,
  isGuessCorrect,
  maskSecretWord,
  normalizeGuess,
  pickRandomWord,
} from './words';
import {
  DRAWER_CHAT_BLOCKED_MESSAGE,
  calculateTimeBasedScore,
  canPlayerSubmitChatOrGuess,
  canStartRoom,
  computeRankings,
  computeTeamRankings,
  formatQuestionLabel,
  formatScoreNotification,
  getPlayerRole,
  getTotalRoomCapacity,
  pickBestTeamId,
  validateNickname,
  validateRoomCode,
} from './scoring';
import {
  compressStrokePoints,
  createDefaultTeams,
  generateRoomCode,
  parseRoomCodeFromInput,
  sanitizeTeams,
} from './roomState';
import type { RoomPlayer } from './types';

test('word database contains the exact 30 unique Tanglish words without English translations', () => {
  const expected = [
    'Naai', 'Poonai', 'Yaanai', 'Puli', 'Maadu',
    'Biryani', 'Idli', 'Dosai', 'Apple', 'Maambazham',
    'Spoon', 'Knife', 'Bucket', 'Panthu', 'Bat',
    'Maram', 'Ilai', 'Poo', 'Nila', 'Mazhai',
    'Kallu', 'Mann', 'Kudam', 'Thoppi', 'Puthagam',
    'Pen', 'Pencil', 'Car', 'Bike', 'Veedu',
  ];
  assert.equal(TANGLISH_WORDS.length, 30);
  assert.deepEqual(TANGLISH_WORDS.map((w) => w.word), expected);
  const unique = new Set(TANGLISH_WORDS.map((w) => normalizeGuess(w.word)));
  assert.equal(unique.size, 30);
});

test('pickRandomWord never repeats a word within a 10-question match', () => {
  const used: string[] = [];
  for (let i = 0; i < 30; i++) {
    const picked = pickRandomWord('easy', used);
    assert.equal(used.includes(picked.word), false, `Repeated word: ${picked.word}`);
    used.push(picked.word);
  }
  assert.equal(new Set(used).size, 30);
});

test('time-based scoring gives 100, 98, 96, 94, 92 and floors at 0', () => {
  const t0 = 1_000_000;
  assert.deepEqual(calculateTimeBasedScore(null, t0), { points: 100, elapsedSeconds: 0 });
  assert.deepEqual(calculateTimeBasedScore(t0, t0 + 1000), { points: 98, elapsedSeconds: 1 });
  assert.deepEqual(calculateTimeBasedScore(t0, t0 + 2000), { points: 96, elapsedSeconds: 2 });
  assert.deepEqual(calculateTimeBasedScore(t0, t0 + 3000), { points: 94, elapsedSeconds: 3 });
  assert.deepEqual(calculateTimeBasedScore(t0, t0 + 4000), { points: 92, elapsedSeconds: 4 });
  assert.deepEqual(calculateTimeBasedScore(t0, t0 + 60000), { points: 0, elapsedSeconds: 60 });
  assert.equal(formatScoreNotification(1, 100), 'Super! Unakku 100 Points!');
  assert.equal(formatScoreNotification(2, 98), 'Correct! Unakku 98 Points!');
  assert.equal(formatScoreNotification(3, 96), 'Nice! Unakku 96 Points!');
});

test('question labels format with leading zero up to 10', () => {
  assert.equal(formatQuestionLabel(1, 10), 'QUESTION 01 / 10');
  assert.equal(formatQuestionLabel(10, 10), 'QUESTION 10 / 10');
});

test('team customization supports 2 to 6 teams and 1 to 10 players per team', () => {
  const twoTeams = createDefaultTeams(2, 4);
  assert.equal(twoTeams.length, 2);
  assert.equal(getTotalRoomCapacity(true, twoTeams), 8);

  const sixTeams = createDefaultTeams(6, 10);
  assert.equal(sixTeams.length, 6);
  assert.equal(getTotalRoomCapacity(true, sixTeams), 60);

  const sanitized = sanitizeTeams([
    { id: 't1', name: 'Pirates', color: '#8B5CF6', maxPlayers: 15, leaderId: null, order: 0 },
    { id: 't2', name: 'Sharks', color: '#06B6D4', maxPlayers: 0, leaderId: null, order: 1 },
  ]);
  assert.equal(sanitized[0].maxPlayers, 10);
  assert.equal(sanitized[1].maxPlayers, 1);
});

test('computeTeamRankings aggregates member scores and sorts highest first', () => {
  const teams = createDefaultTeams(3, 5);
  const mk = (id: string, name: string, teamId: string, score: number, correctAnswers: number): RoomPlayer => ({
    playerId: id,
    guestId: id,
    nickname: name,
    avatarId: 'tiger',
    teamId,
    isHost: false,
    isReady: true,
    connected: true,
    score,
    roundPoints: 0,
    correctAnswers,
    questionsPlayed: 3,
    hasGuessedCurrent: false,
    guessRank: null,
    streak: 0,
  });
  const players = [
    mk('1', 'A', 'team_1', 100, 1),
    mk('2', 'B', 'team_2', 98, 1),
    mk('3', 'C', 'team_2', 100, 1),
    mk('4', 'D', 'team_3', 96, 1),
  ];
  const rankings = computeTeamRankings(teams, players);
  assert.deepEqual(rankings.map((t) => t.name), ['Team 2', 'Team 1', 'Team 3']);
  assert.equal(rankings[0].score, 198);
  assert.equal(rankings[0].correctAnswers, 2);

  const nextTeam = pickBestTeamId(teams, players);
  assert.equal(nextTeam, 'team_1');
});

test('guess matching, masking, validators, and stroke compression work cleanly', () => {
  assert.equal(isGuessCorrect('  MAAMBAZHAM!! ', 'Maambazham'), true);
  assert.equal(isGuessClose('dosaa', 'Dosai'), true);
  assert.equal(isGuessClose('car', 'Biryani'), false);
  assert.equal(maskSecretWord('Dosai', 0), '_ _ _ _ _');
  assert.equal(maskSecretWord('Dosai', 0.3).startsWith('D'), true);

  assert.equal(validateNickname(' ').valid, false);
  assert.equal(validateNickname('Karthik').valid, true);
  assert.equal(validateRoomCode('abc').valid, false);
  assert.equal(validateRoomCode('ab12cd').code, 'AB12CD');

  const host: RoomPlayer = {
    playerId: 'h', guestId: 'FA-1', nickname: 'Host', avatarId: 'crown', teamId: 'team_1',
    isHost: true, isReady: true, connected: true, score: 0, roundPoints: 0,
    correctAnswers: 0, questionsPlayed: 0, hasGuessedCurrent: false, guessRank: null, streak: 0,
  };
  assert.equal(canStartRoom([host], false).ok, false);
  assert.equal(canStartRoom([host], true).ok, true);

  const ranked = computeRankings([
    { ...host, playerId: 'a', nickname: 'A', score: 96 },
    { ...host, playerId: 'b', nickname: 'B', score: 100 },
  ]);
  assert.equal(ranked[0].nickname, 'B');

  assert.equal(generateRoomCode().length, 6);
  assert.equal(parseRoomCodeFromInput('https://friendsarena.app/?room=ab12cd'), 'AB12CD');
  assert.equal(
    compressStrokePoints([
      { x: 0.1, y: 0.1 },
      { x: 0.1001, y: 0.1001 },
      { x: 0.45, y: 0.55 },
    ], 0.01).length,
    2,
  );
});

test('drawer role blocks chat and guesses while guessers can submit normally across role rotation', () => {
  // Question 1: p1 is DRAWER, p2 & p3 are GUESSER
  assert.equal(getPlayerRole('p1', 'p1', 'playing'), 'DRAWER');
  assert.equal(getPlayerRole('p2', 'p1', 'playing'), 'GUESSER');
  assert.equal(getPlayerRole('p1', 'p1', 'round_summary'), 'GUESSER');

  const drawerAttempt = canPlayerSubmitChatOrGuess({
    expectedRoomCode: 'ABC123',
    providedRoomCode: 'ABC123',
    expectedQuestionId: 'ABC123_Q01',
    providedQuestionId: 'ABC123_Q01',
    playerId: 'p1',
    drawerId: 'p1',
    phase: 'playing',
  });
  assert.equal(drawerAttempt.allowed, false);
  assert.equal(drawerAttempt.role, 'DRAWER');
  assert.equal(drawerAttempt.code, 'DRAWER_CHAT_BLOCKED');
  assert.equal(drawerAttempt.reason, DRAWER_CHAT_BLOCKED_MESSAGE);

  const guesserAttempt = canPlayerSubmitChatOrGuess({
    expectedRoomCode: 'ABC123',
    providedRoomCode: 'ABC123',
    expectedQuestionId: 'ABC123_Q01',
    providedQuestionId: 'ABC123_Q01',
    playerId: 'p2',
    drawerId: 'p1',
    phase: 'playing',
  });
  assert.equal(guesserAttempt.allowed, true);
  assert.equal(guesserAttempt.role, 'GUESSER');

  // Wrong room or stale question must be rejected
  assert.equal(
    canPlayerSubmitChatOrGuess({
      expectedRoomCode: 'ABC123',
      providedRoomCode: 'OTHER9',
      expectedQuestionId: 'ABC123_Q01',
      providedQuestionId: 'ABC123_Q01',
      playerId: 'p2',
      drawerId: 'p1',
      phase: 'playing',
    }).code,
    'ROOM_MISMATCH',
  );
  assert.equal(
    canPlayerSubmitChatOrGuess({
      expectedRoomCode: 'ABC123',
      providedRoomCode: 'ABC123',
      expectedQuestionId: 'ABC123_Q02',
      providedQuestionId: 'ABC123_Q01',
      playerId: 'p2',
      drawerId: 'p1',
      phase: 'playing',
    }).code,
    'QUESTION_MISMATCH',
  );

  // Question 2 rotation: p2 becomes DRAWER (blocked), p1 becomes GUESSER (allowed)
  assert.equal(
    canPlayerSubmitChatOrGuess({
      expectedRoomCode: 'ABC123',
      providedRoomCode: 'ABC123',
      expectedQuestionId: 'ABC123_Q02',
      providedQuestionId: 'ABC123_Q02',
      playerId: 'p2',
      drawerId: 'p2',
      phase: 'playing',
    }).allowed,
    false,
  );
  assert.equal(
    canPlayerSubmitChatOrGuess({
      expectedRoomCode: 'ABC123',
      providedRoomCode: 'ABC123',
      expectedQuestionId: 'ABC123_Q02',
      providedQuestionId: 'ABC123_Q02',
      playerId: 'p1',
      drawerId: 'p2',
      phase: 'playing',
    }).allowed,
    true,
  );
});
