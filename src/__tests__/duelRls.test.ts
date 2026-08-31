import { describe, it, expect } from 'vitest';

/**
  * Security test suite verifying authorization rules for PvP duel rooms.
  * Simulates Postgres RLS policy logic on room creation, joining, updating, and deletion.
  */

interface DuelRoomRecord {
  id: string;
  room_code: string;
  status: 'WAITING' | 'READY' | 'IN_GAME' | 'FINISHED' | 'ABANDONED';
  host_player: { id: string; name: string };
  guest_player: { id: string; name: string } | null;
  match_payload?: any;
}

// Logic mirror of SQL RLS policies for unit-level verification
function canInsertRoom(authUid: string | null, hostPlayer: any): boolean {
  if (authUid !== null) {
    return hostPlayer && hostPlayer.id === authUid;
  }
  return Boolean(hostPlayer && hostPlayer.id && hostPlayer.name);
}

function canUpdateRoom(
  authUid: string | null,
  room: DuelRoomRecord,
  patch: Partial<DuelRoomRecord>
): boolean {
  // Check target state host identity alteration
  if (patch.host_player && patch.host_player.id !== room.host_player.id) {
    return false; // Cannot hijack host
  }

  const callerId = authUid || patch.guest_player?.id || patch.host_player?.id;
  const isHost = callerId === room.host_player.id;
  const isExistingGuest = room.guest_player !== null && callerId === room.guest_player.id;
  const isGuestJoining = room.status === 'WAITING' && room.guest_player === null && Boolean(patch.guest_player);

  return isHost || isExistingGuest || isGuestJoining;
}

function canDeleteRoom(authUid: string | null, room: DuelRoomRecord): boolean {
  const callerId = authUid;
  return callerId === room.host_player.id;
}

describe('Duel Rooms RLS Security & Mutation Authorization', () => {
  const hostUser = { id: 'usr-host-123', name: 'Host Player' };
  const guestUser = { id: 'usr-guest-456', name: 'Guest Player' };
  const rogueUser = { id: 'usr-rogue-789', name: 'Attacker' };

  it('allows authenticated host to insert a room under their own ID', () => {
    expect(canInsertRoom(hostUser.id, hostUser)).toBe(true);
  });

  it('rejects inserting a room under a forged host ID when authenticated', () => {
    expect(canInsertRoom(rogueUser.id, hostUser)).toBe(false);
  });

  it('allows a guest to join a WAITING room when guest slot is empty', () => {
    const room: DuelRoomRecord = {
      id: 'room-1',
      room_code: 'LOLOS-101',
      status: 'WAITING',
      host_player: hostUser,
      guest_player: null,
    };

    const updateAllowed = canUpdateRoom(guestUser.id, room, {
      guest_player: guestUser,
      status: 'READY',
    });
    expect(updateAllowed).toBe(true);
  });

  it('rejects a rogue user from hijacking host_player ID on update', () => {
    const room: DuelRoomRecord = {
      id: 'room-1',
      room_code: 'LOLOS-101',
      status: 'WAITING',
      host_player: hostUser,
      guest_player: null,
    };

    const updateAllowed = canUpdateRoom(rogueUser.id, room, {
      host_player: rogueUser,
    });
    expect(updateAllowed).toBe(false);
  });

  it('allows host to delete their room', () => {
    const room: DuelRoomRecord = {
      id: 'room-1',
      room_code: 'LOLOS-101',
      status: 'WAITING',
      host_player: hostUser,
      guest_player: null,
    };

    expect(canDeleteRoom(hostUser.id, room)).toBe(true);
  });

  it('rejects non-host / rogue user from deleting a room', () => {
    const room: DuelRoomRecord = {
      id: 'room-1',
      room_code: 'LOLOS-101',
      status: 'WAITING',
      host_player: hostUser,
      guest_player: null,
    };

    expect(canDeleteRoom(rogueUser.id, room)).toBe(false);
    expect(canDeleteRoom(guestUser.id, room)).toBe(false);
  });
});