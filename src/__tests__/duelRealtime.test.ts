import { describe, it, expect } from 'vitest';
import { 
  DuelRealtimeManager, 
  validateDuelMatchResult, 
  DuelRealtimeMessage 
} from '../lib/duelRealtime';
import { Question, DuelPlayer, DuelRound } from '../types';

describe('Duel Realtime Multiplayer Engine', () => {
  it('manages channel subscriptions and message handling', async () => {
    const manager1 = new DuelRealtimeManager('player-1');
    const manager2 = new DuelRealtimeManager('player-2');

    let receivedByP2: DuelRealtimeMessage | null = null;
    manager2.onMessage((msg) => {
      receivedByP2 = msg;
    });

    await manager1.joinRoomChannel('CAT888');
    await manager2.joinRoomChannel('CAT888');

    await manager1.publish('ROOM_JOIN', {
      player: {
        id: 'player-1',
        name: 'Player One',
        avatar: 'bolt',
        mmr: 800,
        isHost: true,
        isReady: true,
      },
    });

    // Verify manager connection states
    expect(manager1.getConnectionState()).toBe('connected');
    expect(manager2.getConnectionState()).toBe('connected');

    manager1.leaveRoom();
    manager2.leaveRoom();
    expect(manager1.getConnectionState()).toBe('disconnected');
  });

  it('correctly unpacks and delivers messages in various socket/payload envelope formats', async () => {
    const manager = new DuelRealtimeManager('local-player');
    await manager.joinRoomChannel('CAT777');

    const received: DuelRealtimeMessage[] = [];
    manager.onMessage((msg) => {
      received.push(msg);
    });

    // 1. Direct message format
    (manager as any).handleRealtimeSocketMessage({
      id: 'msg-direct-1',
      type: 'ROOM_JOIN',
      roomCode: 'CAT777',
      senderId: 'remote-player',
      timestamp: Date.now(),
      payload: { player: { name: 'Player Remote' } },
    });

    // 2. Wrapped in .payload format (Realtime Broadcast envelope)
    (manager as any).handleRealtimeSocketMessage({
      payload: {
        id: 'msg-wrapped-2',
        type: 'ROOM_SYNC',
        roomCode: 'CAT777',
        senderId: 'remote-player',
        timestamp: Date.now(),
        payload: { category: 'SKD' },
      },
    });

    // 3. Wrapped in .data format
    (manager as any).handleRealtimeSocketMessage({
      data: {
        id: 'msg-data-3',
        type: 'PLAYER_ANSWER',
        roomCode: 'CAT777',
        senderId: 'remote-player',
        timestamp: Date.now(),
        payload: { selectedKey: 'A' },
      },
    });

    // 4. Message from same localPlayerId should be filtered out
    (manager as any).handleRealtimeSocketMessage({
      id: 'msg-self-4',
      type: 'ROOM_JOIN',
      roomCode: 'CAT777',
      senderId: 'local-player',
      timestamp: Date.now(),
      payload: {},
    });

    // 5. Message for different room should be filtered out
    (manager as any).handleRealtimeSocketMessage({
      id: 'msg-diff-5',
      type: 'ROOM_JOIN',
      roomCode: 'CAT999',
      senderId: 'remote-player',
      timestamp: Date.now(),
      payload: {},
    });

    expect(received.length).toBe(3);
    expect(received[0].id).toBe('msg-direct-1');
    expect(received[1].id).toBe('msg-wrapped-2');
    expect(received[2].id).toBe('msg-data-3');

    manager.leaveRoom();
  });

  it('validates duel match results authoritatively without trusting arbitrary client inputs', () => {
    const mockQuestion1: Question = {
      id: 'q1',
      category: 'TWK',
      text: 'Bhinneka Tunggal Ika berasal dari kitab?',
      options: [
        { key: 'A', text: 'Sutasoma' },
        { key: 'B', text: 'Negarakertagama' },
      ],
      correct_answer: 'A',
    };

    const mockQuestion2: Question = {
      id: 'q2',
      category: 'TIU',
      text: '2, 4, 8, ...',
      options: [
        { key: 'A', text: '16' },
        { key: 'B', text: '12' },
      ],
      correct_answer: 'A',
    };

    const rounds: DuelRound[] = [
      { roundNumber: 1, question: mockQuestion1 },
      { roundNumber: 2, question: mockQuestion2 },
    ];

    const player1: DuelPlayer = {
      id: 'p1',
      name: 'Alpha',
      avatar: 'bolt',
      isBot: false,
      score: 999999, // Attempted forged score
      streak: 2,
      maxStreak: 2,
      shieldActive: false,
      isFrozen: false,
      doubleScoreActive: false,
      powerUps: [],
      answers: {
        0: { selected: 'A', isCorrect: true, timeTaken: 5, points: 140 },
        1: { selected: 'A', isCorrect: true, timeTaken: 3, points: 150 },
      },
    };

    const player2: DuelPlayer = {
      id: 'p2',
      name: 'Beta',
      avatar: 'track_changes',
      isBot: false,
      score: 50,
      streak: 0,
      maxStreak: 1,
      shieldActive: false,
      isFrozen: false,
      doubleScoreActive: false,
      powerUps: [],
      answers: {
        0: { selected: 'B', isCorrect: false, timeTaken: 8, points: 0 },
        1: { selected: 'A', isCorrect: true, timeTaken: 10, points: 110 },
      },
    };

    const result = validateDuelMatchResult({
      rounds,
      player1,
      player2,
      localPlayerId: 'p1',
    });

    // Verified scores must be sum of valid round points (140 + 150 = 290)
    expect(result.verifiedP1Score).toBe(290);
    expect(result.verifiedP2Score).toBe(110);
    expect(result.winner).toBe('player1');
    expect(result.mmrDelta).toBe(45);
  });

  it('correctly handles draw and defeat validations', () => {
    const mockQuestion: Question = {
      id: 'q-draw',
      category: 'TWK',
      text: 'Test',
      options: [{ key: 'A', text: 'Opt' }],
      correct_answer: 'A',
    };

    const rounds: DuelRound[] = [{ roundNumber: 1, question: mockQuestion }];

    const player1: DuelPlayer = {
      id: 'p1',
      name: 'Alpha',
      avatar: 'bolt',
      isBot: false,
      score: 100,
      streak: 1,
      maxStreak: 1,
      shieldActive: false,
      isFrozen: false,
      doubleScoreActive: false,
      powerUps: [],
      answers: {
        0: { selected: 'A', isCorrect: true, timeTaken: 5, points: 100 },
      },
    };

    const player2: DuelPlayer = {
      id: 'p2',
      name: 'Beta',
      avatar: 'track_changes',
      isBot: false,
      score: 100,
      streak: 1,
      maxStreak: 1,
      shieldActive: false,
      isFrozen: false,
      doubleScoreActive: false,
      powerUps: [],
      answers: {
        0: { selected: 'A', isCorrect: true, timeTaken: 5, points: 100 },
      },
    };

    const drawResult = validateDuelMatchResult({
      rounds,
      player1,
      player2,
      localPlayerId: 'p1',
    });

    expect(drawResult.winner).toBe('draw');
    expect(drawResult.mmrDelta).toBe(10);

    // Defeat
    player1.answers[0] = { selected: 'B', isCorrect: false, timeTaken: 5, points: 0 };
    const defeatResult = validateDuelMatchResult({
      rounds,
      player1,
      player2,
      localPlayerId: 'p1',
    });
    expect(defeatResult.winner).toBe('player2');
    expect(defeatResult.mmrDelta).toBe(-15);
  });
});
