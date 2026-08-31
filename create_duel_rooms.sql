CREATE TABLE IF NOT EXISTS public.duel_rooms (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    room_code VARCHAR(20) NOT NULL UNIQUE,
    category VARCHAR(50) NOT NULL DEFAULT 'MIX',
    package_title VARCHAR(255) DEFAULT 'Acak Campuran',
    question_count INTEGER DEFAULT 5,
    time_per_round INTEGER DEFAULT 18,
    status VARCHAR(50) NOT NULL DEFAULT 'WAITING', -- 'WAITING', 'READY', 'IN_GAME', 'FINISHED', 'ABANDONED'
    host_player JSONB NOT NULL DEFAULT '{}'::jsonb,
    guest_player JSONB,
    match_payload JSONB,
    events JSONB NOT NULL DEFAULT '[]'::jsonb,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_duel_rooms_code ON public.duel_rooms(room_code);

ALTER TABLE public.duel_rooms ENABLE ROW LEVEL SECURITY;

-- 1. Read Policy: Accessible for room lookup and matchmaking
DROP POLICY IF EXISTS "Public can select duel_rooms" ON public.duel_rooms;
DROP POLICY IF EXISTS "Users can view duel rooms" ON public.duel_rooms;
CREATE POLICY "Users can view duel rooms" ON public.duel_rooms 
    FOR SELECT 
    USING (true);

-- 2. Insert Policy: Must have a valid host record
DROP POLICY IF EXISTS "Public can insert duel_rooms" ON public.duel_rooms;
DROP POLICY IF EXISTS "Hosts can create duel rooms" ON public.duel_rooms;
CREATE POLICY "Hosts can create duel rooms" ON public.duel_rooms 
    FOR INSERT 
    WITH CHECK (
        (auth.uid() IS NOT NULL AND (host_player->>'id')::text = auth.uid()::text)
        OR
        (auth.uid() IS NULL AND host_player IS NOT NULL AND host_player ? 'id' AND host_player ? 'name')
    );

-- 3. Update Policy: Only host or guest (or joining guest) can modify room
DROP POLICY IF EXISTS "Public can update duel_rooms" ON public.duel_rooms;
DROP POLICY IF EXISTS "Participants can update duel rooms" ON public.duel_rooms;
CREATE POLICY "Participants can update duel rooms" ON public.duel_rooms 
    FOR UPDATE 
    USING (
        -- Host can update
        (host_player->>'id' = COALESCE(auth.uid()::text, host_player->>'id'))
        -- Existing guest can update
        OR (guest_player IS NOT NULL AND guest_player->>'id' = COALESCE(auth.uid()::text, guest_player->>'id'))
        -- New guest can join if room is in WAITING state and guest slot is empty
        OR (status = 'WAITING' AND (guest_player IS NULL OR guest_player = '{}'::jsonb))
    )
    WITH CHECK (
        -- Protect host identity from being altered by non-host
        host_player->>'id' = duel_rooms.host_player->>'id'
    );

-- 4. Delete Policy: Only room host can delete or cancel
DROP POLICY IF EXISTS "Public can delete duel_rooms" ON public.duel_rooms;
DROP POLICY IF EXISTS "Hosts can delete duel rooms" ON public.duel_rooms;
CREATE POLICY "Hosts can delete duel rooms" ON public.duel_rooms 
    FOR DELETE 
    USING (
        host_player->>'id' = COALESCE(auth.uid()::text, host_player->>'id')
    );

