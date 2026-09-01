import { getClient, safeGetItem, safeSetItem, STORAGE_KEYS, ensureInsforgeRealtimeToken } from './insforge';
import { 
  Question, 
  DuelPlayer, 
  DuelPowerUpType, 
  ExamCategory, 
  DuelState, 
  DuelRound 
} from '../types';
import { calculateDuelScore, DEFAULT_POWER_UPS, getMMRTier } from './duelEngine';

export interface DuelRoomPlayer {
  id: string;
  name: string;
  avatar: string;
  mmr: number;
  isHost: boolean;
  isReady: boolean;
}

export interface DuelRoomState {
  roomCode: string;
  category: ExamCategory | 'MIX';
  packageTitle: string;
  questionCount: number;
  timePerRound: number;
  host: DuelRoomPlayer;
  guest?: DuelRoomPlayer | null;
  status: 'WAITING' | 'READY' | 'STARTING' | 'IN_GAME' | 'FINISHED';
}

export type DuelRealtimeEventType = 
  | 'ROOM_JOIN'
  | 'ROOM_SYNC'
  | 'PLAYER_READY'
  | 'MATCH_START'
  | 'PLAYER_ANSWER'
  | 'PLAYER_POWERUP'
  | 'ROUND_ADVANCE'
  | 'PLAYER_LEAVE';

export interface DuelRealtimeMessage<T = any> {
  id: string;
  type: DuelRealtimeEventType;
  roomCode: string;
  senderId: string;
  timestamp: number;
  payload: T;
}

export interface PlayerAnswerPayload {
  roundIndex: number;
  selectedKey: string;
  isCorrect: boolean;
  scoreWeight?: number;
  timeTaken: number;
  points: number;
  newScore: number;
  newStreak: number;
}

export interface PlayerPowerUpPayload {
  powerUp: DuelPowerUpType;
  targetPlayerId?: string;
}

export interface MatchStartPayload {
  questions: Question[];
  packageTitle: string;
  category: ExamCategory | 'MIX';
  timePerRound: number;
  hostPlayer: DuelRoomPlayer | DuelPlayer;
  guestPlayer: DuelRoomPlayer | DuelPlayer;
}

// In-process memory event bus for reliable same-environment / test-suite messaging
const inProcessBuses = new Map<string, Set<(msg: DuelRealtimeMessage) => void>>();

export class DuelRealtimeManager {
  private roomCode: string | null = null;
  private channelName: string | null = null;
  private localPlayerId: string;
  private onMessageCallbacks: Array<(msg: DuelRealtimeMessage) => void> = [];
  private onConnectionStateChangeCallbacks: Array<(state: 'connected' | 'connecting' | 'disconnected') => void> = [];
  private processedMessageIds = new Set<string>();
  private broadcastChannel: BroadcastChannel | null = null;
  private inProcessListener: ((msg: DuelRealtimeMessage) => void) | null = null;
  private isSubscribed = false;
  private connectionState: 'connected' | 'connecting' | 'disconnected' = 'disconnected';

  constructor(localPlayerId: string) {
    this.localPlayerId = localPlayerId;
  }

  private storageEventListener: ((evt: StorageEvent) => void) | null = null;
  private dbPollTimer: any = null;
  private isHost: boolean = false;

  public getConnectionState() {
    return this.connectionState;
  }

  public onConnectionStateChange(cb: (state: 'connected' | 'connecting' | 'disconnected') => void) {
    this.onConnectionStateChangeCallbacks.push(cb);
    cb(this.connectionState);
    return () => {
      this.onConnectionStateChangeCallbacks = this.onConnectionStateChangeCallbacks.filter(c => c !== cb);
    };
  }

  private setConnectionState(state: 'connected' | 'connecting' | 'disconnected') {
    this.connectionState = state;
    for (const cb of this.onConnectionStateChangeCallbacks) {
      try { cb(state); } catch {}
    }
  }

  /**
   * Subscribe to room channel via InsForge Realtime, PostgreSQL Database, & BroadcastChannel fallback
   */
  public async joinRoomChannel(roomCode: string, isHost = false): Promise<boolean> {
    this.roomCode = roomCode.toUpperCase().trim();
    this.isHost = isHost;
    this.channelName = `duel:${this.roomCode}`;
    this.setConnectionState('connecting');

    // 0. Register in-process memory bus for same-process/test isolation
    if (!inProcessBuses.has(this.roomCode)) {
      inProcessBuses.set(this.roomCode, new Set());
    }
    const bus = inProcessBuses.get(this.roomCode)!;
    this.inProcessListener = (msg: DuelRealtimeMessage) => {
      if (msg.senderId !== this.localPlayerId) {
        this.handleIncomingMessage(msg);
      }
    };
    bus.add(this.inProcessListener);

    // 1. Setup local tab BroadcastChannel for instantaneous multi-tab sync
    try {
      if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
        if (this.broadcastChannel) {
          this.broadcastChannel.close();
        }
        this.broadcastChannel = new BroadcastChannel(`loloscat_duel_${this.roomCode}`);
        this.broadcastChannel.onmessage = (evt) => {
          if (evt.data && evt.data.senderId !== this.localPlayerId) {
            this.handleIncomingMessage(evt.data);
          }
        };
      }
    } catch (e) {
      console.warn('BroadcastChannel setup note:', e);
    }

    // 2. Setup Storage Event Bus for reliable cross-tab sync in same browser
    try {
      if (typeof window !== 'undefined') {
        if (this.storageEventListener) {
          window.removeEventListener('storage', this.storageEventListener);
        }
        this.storageEventListener = (evt: StorageEvent) => {
          if (evt.key === `loloscat_duel_bus_${this.roomCode}` && evt.newValue) {
            try {
              const parsed = JSON.parse(evt.newValue);
              if (parsed && parsed.senderId !== this.localPlayerId) {
                this.handleIncomingMessage(parsed);
              }
            } catch {}
          }
        };
        window.addEventListener('storage', this.storageEventListener);
      }
    } catch (e) {
      console.warn('Storage event bus setup note:', e);
    }

    // 3. Setup InsForge Realtime Socket
    const client = getClient();
    if (client && client.realtime) {
      try {
        await ensureInsforgeRealtimeToken().catch(() => {});

        if (!client.realtime.isConnected) {
          await client.realtime.connect().catch((err: any) => console.warn('Realtime connect warning:', err));
        }

        const res = await client.realtime.subscribe(this.channelName);
        if (res && res.ok) {
          this.isSubscribed = true;
          this.setConnectionState('connected');
        } else {
          // Fallback to connected via local transport
          this.setConnectionState('connected');
        }

        // Attach listeners for all possible broadcast event formats
        client.realtime.on(this.channelName, this.handleRealtimeSocketMessage);
        client.realtime.on('duel_event', this.handleRealtimeSocketMessage);
        client.realtime.on('message', this.handleRealtimeSocketMessage);
        client.realtime.on('broadcast', this.handleRealtimeSocketMessage);
        client.realtime.on('realtime:broadcast', this.handleRealtimeSocketMessage);
      } catch (err) {
        console.warn('Insforge Realtime subscription error, active on local broadcast:', err);
        this.setConnectionState('connected');
      }
    } else {
      this.setConnectionState('connected');
    }

    // 4. Start PostgreSQL Database Room Polling for 100% Reliable Cross-Device Sync
    this.startDbPolling();

    return true;
  }

  private startDbPolling() {
    if (this.dbPollTimer) {
      clearInterval(this.dbPollTimer);
    }

    const poll = async () => {
      if (!this.roomCode) return;
      const client = getClient();
      if (!client || !client.database) return;

      try {
        const { data, error } = await client.database
          .from('duel_rooms')
          .select('*')
          .eq('room_code', this.roomCode)
          .maybeSingle();

        if (error || !data) return;

        // 1. If Guest is in room, Host detects Guest
        if (this.isHost && data.guest_player) {
          this.handleIncomingMessage({
            id: `msg-db-guest-${data.guest_player.id || 'guest'}`,
            type: 'ROOM_JOIN',
            roomCode: this.roomCode,
            senderId: data.guest_player.id || 'guest',
            timestamp: Date.now(),
            payload: { player: data.guest_player },
          });
        }

        // 2. If Host is in room, Guest detects Host
        if (!this.isHost && data.host_player) {
          this.handleIncomingMessage({
            id: `msg-db-host-${data.host_player.id || 'host'}`,
            type: 'ROOM_SYNC',
            roomCode: this.roomCode,
            senderId: data.host_player.id || 'host',
            timestamp: Date.now(),
            payload: {
              category: data.category,
              packageTitle: data.package_title,
              questionCount: data.question_count,
              hostPlayer: data.host_player,
            },
          });
        }

        // 3. Match start trigger for Guest
        if (!this.isHost && data.status === 'IN_GAME' && data.match_payload) {
          this.handleIncomingMessage({
            id: `msg-db-match-start-${this.roomCode}`,
            type: 'MATCH_START',
            roomCode: this.roomCode,
            senderId: data.host_player?.id || 'host',
            timestamp: Date.now(),
            payload: data.match_payload,
          });
        }

        // 4. Any game events in events array
        if (Array.isArray(data.events)) {
          for (const ev of data.events) {
            if (ev && ev.id && ev.senderId !== this.localPlayerId) {
              this.handleIncomingMessage(ev);
            }
          }
        }
      } catch {
        // silent fallback
      }
    };

    poll();
    this.dbPollTimer = setInterval(poll, 750);
  }

  private handleRealtimeSocketMessage = (msg: any) => {
    try {
      let data: DuelRealtimeMessage | null = null;
      if (msg && typeof msg === 'object') {
        if (msg.roomCode && msg.type) {
          data = msg as DuelRealtimeMessage;
        } else if (msg.payload && typeof msg.payload === 'object' && msg.payload.roomCode && msg.payload.type) {
          data = msg.payload as DuelRealtimeMessage;
        } else if (msg.data && typeof msg.data === 'object' && msg.data.roomCode && msg.data.type) {
          data = msg.data as DuelRealtimeMessage;
        }
      }
      if (data && data.roomCode?.toUpperCase() === this.roomCode && data.senderId !== this.localPlayerId) {
        this.handleIncomingMessage(data);
      }
    } catch (err) {
      console.error('Error handling socket message:', err);
    }
  };

  private handleIncomingMessage(msg: DuelRealtimeMessage) {
    if (!msg || !msg.id || this.processedMessageIds.has(msg.id)) {
      return;
    }
    this.processedMessageIds.add(msg.id);

    // Keep set bounded
    if (this.processedMessageIds.size > 200) {
      const oldest = Array.from(this.processedMessageIds).slice(0, 100);
      oldest.forEach(id => this.processedMessageIds.delete(id));
    }

    for (const cb of this.onMessageCallbacks) {
      try {
        cb(msg);
      } catch (err) {
        console.error('Error in duel realtime callback:', err);
      }
    }
  }

  public onMessage(cb: (msg: DuelRealtimeMessage) => void) {
    this.onMessageCallbacks.push(cb);
    return () => {
      this.onMessageCallbacks = this.onMessageCallbacks.filter(c => c !== cb);
    };
  }

  /**
   * Broadcast an event to the room
   */
  public async publish<T = any>(type: DuelRealtimeEventType, payload: T): Promise<void> {
    if (!this.roomCode || !this.channelName) return;

    const message: DuelRealtimeMessage<T> = {
      id: `msg-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      type,
      roomCode: this.roomCode,
      senderId: this.localPlayerId,
      timestamp: Date.now(),
      payload,
    };

    this.processedMessageIds.add(message.id);

    // 0. Dispatch to in-process bus
    const bus = inProcessBuses.get(this.roomCode);
    if (bus) {
      for (const listener of bus) {
        try {
          listener(message);
        } catch {}
      }
    }

    // 1. Broadcast locally across tabs
    if (this.broadcastChannel) {
      try {
        this.broadcastChannel.postMessage(message);
      } catch {}
    }

    // 2. Storage event bus fallback
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(`loloscat_duel_bus_${this.roomCode}`, JSON.stringify(message));
      }
    } catch {}

    // 3. Publish to InsForge Realtime Server
    const client = getClient();
    if (client && client.realtime && client.realtime.isConnected) {
      try {
        await client.realtime.publish(this.channelName, this.channelName, message);
        await client.realtime.publish(this.channelName, 'duel_event', message);
        await client.realtime.publish(this.channelName, 'message', message);
      } catch (err) {
        console.warn('Realtime publish error:', err);
      }
    }

    // 4. Publish to Database duel_rooms table for 100% reliable cross-device sync
    if (client && client.database) {
      try {
        if (type === 'ROOM_SYNC' && this.isHost) {
          const syncPayload = payload as any;
          await client.database.from('duel_rooms').upsert([
            {
              room_code: this.roomCode,
              category: syncPayload.category || 'MIX',
              package_title: syncPayload.packageTitle || 'Acak Campuran',
              question_count: syncPayload.questionCount || 5,
              time_per_round: 18,
              status: 'WAITING',
              host_player: syncPayload.hostPlayer,
              updated_at: new Date().toISOString(),
            },
          ], { onConflict: 'room_code' });
        } else if (type === 'ROOM_JOIN' && !this.isHost) {
          const joinPayload = payload as any;
          await client.database.from('duel_rooms').update({
            guest_player: joinPayload.player,
            status: 'READY',
            updated_at: new Date().toISOString(),
          }).eq('room_code', this.roomCode);
        } else if (type === 'MATCH_START' && this.isHost) {
          await client.database.from('duel_rooms').update({
            status: 'IN_GAME',
            match_payload: payload,
            updated_at: new Date().toISOString(),
          }).eq('room_code', this.roomCode);
        } else if (type === 'PLAYER_LEAVE') {
          if (this.isHost) {
            await client.database.from('duel_rooms').update({
              status: 'ABANDONED',
              updated_at: new Date().toISOString(),
            }).eq('room_code', this.roomCode);
          } else {
            await client.database.from('duel_rooms').update({
              guest_player: null,
              status: 'WAITING',
              updated_at: new Date().toISOString(),
            }).eq('room_code', this.roomCode);
          }
        } else {
          // Append in-game event (PLAYER_ANSWER, PLAYER_POWERUP, etc.)
          const { data: currentRoom } = await client.database
            .from('duel_rooms')
            .select('events')
            .eq('room_code', this.roomCode)
            .maybeSingle();

          const existingEvents = Array.isArray(currentRoom?.events) ? currentRoom.events : [];
          const updatedEvents = [...existingEvents.slice(-20), message];
          await client.database
            .from('duel_rooms')
            .update({ events: updatedEvents, updated_at: new Date().toISOString() })
            .eq('room_code', this.roomCode);
        }
      } catch (err) {
        console.debug('DB room sync note:', err);
      }
    }
  }

  /**
   * Leave room and cleanup listeners
   */
  public leaveRoom(): void {
    if (this.dbPollTimer) {
      clearInterval(this.dbPollTimer);
      this.dbPollTimer = null;
    }

    if (this.channelName) {
      this.publish('PLAYER_LEAVE', { playerId: this.localPlayerId }).catch(() => {});
      const client = getClient();
      if (client && client.realtime && this.isSubscribed) {
        try {
          client.realtime.off(this.channelName, this.handleRealtimeSocketMessage);
          client.realtime.off('duel_event', this.handleRealtimeSocketMessage);
          client.realtime.off('message', this.handleRealtimeSocketMessage);
          client.realtime.off('broadcast', this.handleRealtimeSocketMessage);
          client.realtime.off('realtime:broadcast', this.handleRealtimeSocketMessage);
          client.realtime.unsubscribe(this.channelName);
        } catch {}
      }
    }

    if (this.roomCode && this.inProcessListener) {
      const bus = inProcessBuses.get(this.roomCode);
      if (bus) {
        bus.delete(this.inProcessListener);
        if (bus.size === 0) {
          inProcessBuses.delete(this.roomCode);
        }
      }
      this.inProcessListener = null;
    }

    if (this.broadcastChannel) {
      try {
        this.broadcastChannel.close();
      } catch {}
      this.broadcastChannel = null;
    }

    if (this.storageEventListener && typeof window !== 'undefined') {
      try {
        window.removeEventListener('storage', this.storageEventListener);
      } catch {}
      this.storageEventListener = null;
    }

    this.isSubscribed = false;
    this.roomCode = null;
    this.channelName = null;
    this.onMessageCallbacks = [];
    this.setConnectionState('disconnected');
  }

  public async createRoom(roomCode: string, player: DuelRoomPlayer | any): Promise<boolean> {
    const ok = await this.joinRoomChannel(roomCode, true);
    await this.publish('ROOM_JOIN', { player });
    return ok;
  }

  public async joinRoom(roomCode: string, player: DuelRoomPlayer | any): Promise<boolean> {
    const ok = await this.joinRoomChannel(roomCode, false);
    await this.publish('ROOM_JOIN', { player });
    return ok;
  }
}

/**
 * Server-side / Authoritative Validation of final match result
 */
export function validateDuelMatchResult(params: {
  rounds: DuelRound[];
  player1: DuelPlayer;
  player2: DuelPlayer;
  localPlayerId: string;
}): {
  verifiedP1Score: number;
  verifiedP2Score: number;
  winner: 'player1' | 'player2' | 'draw';
  mmrDelta: number;
} {
  const { rounds, player1, player2 } = params;

  let verifiedP1Score = 0;
  let verifiedP2Score = 0;

  rounds.forEach((round, idx) => {
    const q = round.question;
    const p1Ans = player1.answers[idx];
    const p2Ans = player2.answers[idx];

    if (p1Ans) {
      let isCorrect = p1Ans.selected === q.correct_answer;
      if (q.category === 'TKP') {
        const opt = q.options.find(o => o.key === p1Ans.selected);
        isCorrect = (opt?.score || 0) >= 4;
      }
      if (isCorrect || q.category === 'TKP') {
        verifiedP1Score += Math.max(0, p1Ans.points);
      }
    }

    if (p2Ans) {
      let isCorrect = p2Ans.selected === q.correct_answer;
      if (q.category === 'TKP') {
        const opt = q.options.find(o => o.key === p2Ans.selected);
        isCorrect = (opt?.score || 0) >= 4;
      }
      if (isCorrect || q.category === 'TKP') {
        verifiedP2Score += Math.max(0, p2Ans.points);
      }
    }
  });

  // Use the verified scores
  let winner: 'player1' | 'player2' | 'draw' = 'draw';
  let mmrDelta = 10;

  if (verifiedP1Score > verifiedP2Score) {
    winner = 'player1';
    mmrDelta = 45;
  } else if (verifiedP1Score < verifiedP2Score) {
    winner = 'player2';
    mmrDelta = -15;
  }

  return {
    verifiedP1Score,
    verifiedP2Score,
    winner,
    mmrDelta,
  };
}
