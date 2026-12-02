import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { 
  ExamCategory, 
  DuelPowerUpType, 
  DuelState, 
  DuelPlayer,
  DuelRound 
} from '../types';
import { 
  createDuelSession, 
  calculateDuelScore, 
  simulateBotResponse, 
  pickRandomQuestions, 
  generateClueForQuestion, 
  generateEliminatedOptions, 
  BOT_PROFILES, 
  DEFAULT_POWER_UPS
} from '../lib/duelEngine';
import { 
  DuelRealtimeManager, 
  DuelRoomPlayer, 
  PlayerAnswerPayload, 
  PlayerPowerUpPayload, 
  MatchStartPayload 
} from '../lib/duelRealtime';
import { safeGetItem, safeSetItem } from '../lib/backend';
import { getAllLocalQuestions } from '../lib/localQuestionBank';
import { DuelLobby } from '../components/duel/DuelLobby';
import { DuelGameBoard } from '../components/duel/DuelGameBoard';
import { DuelPowerUps } from '../components/duel/DuelPowerUps';
import { DuelResultsModal } from '../components/duel/DuelResultsModal';

const AVATAR_OPTIONS = [
  'bolt',
  'target',
  'rocket_launch',
  'psychology',
  'shield',
  'workspace_premium',
  'school',
  'star',
  'analytics',
  'military_tech',
];

export const DuelArena: React.FC = () => {
  const { packages } = useApp();
  const { user } = useAuth();

  const localPlayerId = useMemo(() => {
    let pid = sessionStorage.getItem('loloscat_duel_pid');
    if (!pid) {
      pid = 'player-' + Math.random().toString(36).substring(2, 9);
      try { sessionStorage.setItem('loloscat_duel_pid', pid); } catch {}
    }
    return pid;
  }, []);

  const [userMMR, setUserMMR] = useState<number>(() => {
    const saved = safeGetItem('loloscat_duel_mmr');
    return saved ? parseInt(saved, 10) : 750;
  });

  const [playerName, setPlayerName] = useState(user?.name || 'Calon ASN Tangguh');
  const [selectedAvatar, setSelectedAvatar] = useState('bolt');
  const [gameMode, setGameMode] = useState<'BOT' | 'ROOM'>('BOT');
  const [botDifficulty, setBotDifficulty] = useState<'EASY' | 'MEDIUM' | 'HARD'>('MEDIUM');
  const [selectedCategory, setSelectedCategory] = useState<ExamCategory | 'MIX'>('MIX');
  const [selectedPackageId, setSelectedPackageId] = useState<string>('');
  const [questionCount, setQuestionCount] = useState<number>(5);
  const [inputRoomCode, setInputRoomCode] = useState('');

  const [inRoomLobby, setInRoomLobby] = useState(false);
  const [activeRoomCode, setActiveRoomCode] = useState<string>('');
  const [isHost, setIsHost] = useState(false);
  const [isLocalReady, setIsLocalReady] = useState(false);
  const [opponentInLobby, setOpponentInLobby] = useState<DuelRoomPlayer | null>(null);
  const [realtimeConnState, setRealtimeConnState] = useState<'connected' | 'connecting' | 'disconnected'>('disconnected');
  const [copiedRoomCode, setCopiedRoomCode] = useState(false);
  const [roomAlert, setRoomAlert] = useState<string | null>(null);

  const [duelState, setDuelState] = useState<DuelState | null>(null);
  const [timeLeft, setTimeLeft] = useState<number>(18);
  const [activeClue, setActiveClue] = useState<string | null>(null);
  const [eliminatedKeys, setEliminatedKeys] = useState<string[]>([]);
  const [hasAnswered, setHasAnswered] = useState(false);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [botStatusText, setBotStatusText] = useState<string>('Menganalisis soal...');
  const [roundFeedback, setRoundFeedback] = useState<{
    p1Gained: number;
    p2Gained: number;
    correctAnswer: string;
  } | null>(null);

  const realtimeManagerRef = useRef<DuelRealtimeManager | null>(null);

  useEffect(() => {
    const manager = new DuelRealtimeManager(localPlayerId);
    realtimeManagerRef.current = manager;

    const unsubConn = manager.onConnectionStateChange((state) => {
      setRealtimeConnState(state);
    });

    return () => {
      unsubConn();
      manager.leaveRoom();
    };
  }, [localPlayerId]);

  const startMatchFromPayload = useCallback((matchPayload: MatchStartPayload) => {
    const isMeHost = isHost;

    const myPlayer: DuelPlayer = {
      id: localPlayerId,
      name: isMeHost ? matchPayload.hostPlayer.name : matchPayload.guestPlayer.name,
      avatar: isMeHost ? matchPayload.hostPlayer.avatar : matchPayload.guestPlayer.avatar,
      isBot: false,
      score: 0,
      streak: 0,
      maxStreak: 0,
      shieldActive: false,
      isFrozen: false,
      doubleScoreActive: false,
      powerUps: DEFAULT_POWER_UPS.map((p) => ({ ...p })),
      answers: {},
    };

    const opp = isMeHost ? matchPayload.guestPlayer : matchPayload.hostPlayer;
    const rivalPlayer: DuelPlayer = {
      id: opp.id,
      name: opp.name,
      avatar: opp.avatar || 'target',
      isBot: false,
      score: 0,
      streak: 0,
      maxStreak: 0,
      shieldActive: false,
      isFrozen: false,
      doubleScoreActive: false,
      powerUps: DEFAULT_POWER_UPS.map((p) => ({ ...p })),
      answers: {},
    };

    const rounds: DuelRound[] = matchPayload.questions.map((q, idx) => ({
      roundNumber: idx + 1,
      question: q,
    }));

    const session: DuelState = {
      id: 'duel-' + Math.random().toString(36).substring(2, 9),
      mode: 'ROOM',
      roomCode: activeRoomCode,
      packageTitle: matchPayload.packageTitle,
      category: matchPayload.category,
      totalRounds: rounds.length,
      currentRoundIndex: 0,
      timePerRound: matchPayload.timePerRound || 18,
      player1: myPlayer,
      player2: rivalPlayer,
      rounds,
      status: 'IN_GAME',
    };

    setInRoomLobby(false);
    setDuelState(session);
    setTimeLeft(session.timePerRound);
    setHasAnswered(false);
    setSelectedKey(null);
    setActiveClue(null);
    setEliminatedKeys([]);
    setRoundFeedback(null);
    setBotStatusText('Menunggu respon lawan...');
  }, [isHost, localPlayerId, activeRoomCode]);

  const triggerRoundSummary = useCallback((
    p1Gained: number, 
    correctAnswer: string, 
    p2Gained: number
  ) => {
    setRoundFeedback({ p1Gained, p2Gained, correctAnswer });

    setTimeout(() => {
      setDuelState((prev) => {
        if (!prev) return null;
        const nextIndex = prev.currentRoundIndex + 1;
        if (nextIndex >= prev.totalRounds) {
          const isWinner = prev.player1.score > prev.player2.score;
          const isDraw = prev.player1.score === prev.player2.score;
          const delta = isWinner ? 25 : isDraw ? 5 : -18;
          const updatedMMR = Math.max(100, userMMR + delta);
          setUserMMR(updatedMMR);
          safeSetItem('loloscat_duel_mmr', updatedMMR.toString());

          return {
            ...prev,
            status: 'FINISHED',
            winner: isWinner ? 'player1' : isDraw ? 'draw' : 'player2',
          };
        }

        return {
          ...prev,
          currentRoundIndex: nextIndex,
          player1: { ...prev.player1, doubleScoreActive: false, isFrozen: false },
          player2: { ...prev.player2, doubleScoreActive: false, isFrozen: false },
        };
      });

      setTimeLeft(18);
      setHasAnswered(false);
      setSelectedKey(null);
      setActiveClue(null);
      setEliminatedKeys([]);
      setRoundFeedback(null);
      setBotStatusText('Menganalisis soal...');
    }, 2500);
  }, [userMMR]);

  useEffect(() => {
    const manager = realtimeManagerRef.current;
    if (!manager) return;

    const unsubMsg = manager.onMessage((msg) => {
      const { type, payload } = msg;

      switch (type) {
        case 'ROOM_JOIN': {
          if (isHost && payload?.player) {
            setOpponentInLobby(payload.player);
            setRoomAlert(`${payload.player.name} telah bergabung!`);
          }
          break;
        }
        case 'ROOM_SYNC': {
          if (!isHost && payload?.hostPlayer) {
            setOpponentInLobby(payload.hostPlayer);
            setRoomAlert(`Terhubung dengan Host: ${payload.hostPlayer.name}`);
          }
          break;
        }
        case 'PLAYER_READY': {
          setOpponentInLobby((prev) => prev ? { ...prev, isReady: payload.isReady } : null);
          break;
        }
        case 'MATCH_START': {
          startMatchFromPayload(payload as MatchStartPayload);
          break;
        }
        case 'PLAYER_ANSWER': {
          const ansPayload = payload as PlayerAnswerPayload;
          setDuelState((prev) => {
            if (!prev || prev.status !== 'IN_GAME') return prev;
            return {
              ...prev,
              player2: {
                ...prev.player2,
                score: ansPayload.newScore,
                streak: ansPayload.newStreak,
                answers: {
                  ...prev.player2.answers,
                  [ansPayload.roundIndex]: {
                    selected: ansPayload.selectedKey,
                    isCorrect: ansPayload.isCorrect,
                    timeTaken: ansPayload.timeTaken,
                    points: ansPayload.points,
                  },
                },
              },
            };
          });
          break;
        }
        case 'PLAYER_POWERUP': {
          const pPayload = payload as PlayerPowerUpPayload;
          if (pPayload.powerUp === 'FREEZE') {
            setDuelState((prev) => prev ? { ...prev, player1: { ...prev.player1, isFrozen: true } } : null);
          }
          break;
        }
        case 'PLAYER_LEAVE': {
          if (duelState && duelState.status === 'IN_GAME') {
            setDuelState((prev) => prev ? { ...prev, status: 'FINISHED', winner: 'player1' } : null);
          }
          break;
        }
      }
    });

    return () => {
      unsubMsg();
    };
  }, [isHost, localPlayerId, duelState, startMatchFromPayload]);

  const handleSelectAnswer = useCallback((key: string) => {
    if (!duelState || hasAnswered || duelState.player1.isFrozen) return;
    setHasAnswered(true);
    setSelectedKey(key);

    const currentRound = duelState.rounds[duelState.currentRoundIndex];
    if (!currentRound) return;
    const currentQ = currentRound.question;
    const timeTaken = Math.max(1, duelState.timePerRound - timeLeft);
    const isCorrect = key === currentQ.correct_answer;
    const selectedOpt = currentQ.options?.find((o) => o.key === key);
    const scoreWeight = selectedOpt?.score;

    const scoreResult = calculateDuelScore({
      isCorrect,
      scoreWeight,
      category: currentQ.category || 'TWK',
      timeTaken,
      timeLimit: duelState.timePerRound,
      currentStreak: duelState.player1.streak,
      doubleScoreActive: duelState.player1.doubleScoreActive,
    });

    const newStreak = isCorrect
      ? duelState.player1.streak + 1
      : duelState.player1.shieldActive
      ? duelState.player1.streak
      : 0;

    const newScore = duelState.player1.score + scoreResult.points;

    setDuelState((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        player1: {
          ...prev.player1,
          score: newScore,
          streak: newStreak,
          maxStreak: Math.max(prev.player1.maxStreak, newStreak),
          shieldActive: false,
          doubleScoreActive: false,
          answers: {
            ...prev.player1.answers,
            [prev.currentRoundIndex]: {
              selected: key,
              isCorrect,
              timeTaken,
              points: scoreResult.points,
            },
          },
        },
      };
    });

    if (duelState.mode === 'ROOM') {
      const manager = realtimeManagerRef.current;
      if (manager) {
        manager.publish('PLAYER_ANSWER', {
          roundIndex: duelState.currentRoundIndex,
          selectedKey: key,
          isCorrect,
          timeTaken,
          points: scoreResult.points,
          newScore,
          newStreak,
        });
      }

      const rivalAns = duelState.player2.answers[duelState.currentRoundIndex];
      if (rivalAns) {
        setTimeout(() => {
          triggerRoundSummary(scoreResult.points, currentQ.correct_answer, rivalAns.points);
        }, 500);
      } else {
        setBotStatusText('Menunggu lawan menjawab...');
      }
    } else {
      // BOT Mode
      setTimeout(() => {
        const p2Ans = duelState.player2.answers[duelState.currentRoundIndex];
        triggerRoundSummary(scoreResult.points, currentQ.correct_answer, p2Ans ? p2Ans.points : 0);
      }, 600);
    }
  }, [duelState, hasAnswered, timeLeft, triggerRoundSummary]);

  // Round Timer Tick
  useEffect(() => {
    if (!duelState || duelState.status !== 'IN_GAME') return;

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          if (!hasAnswered) {
            handleSelectAnswer('-');
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [duelState, hasAnswered, handleSelectAnswer]);

  // Simulate Bot in BOT mode
  useEffect(() => {
    if (!duelState || duelState.status !== 'IN_GAME' || duelState.mode !== 'BOT') return;
    if (hasAnswered) return;

    const currentRound = duelState.rounds[duelState.currentRoundIndex];
    if (!currentRound) return;
    const botResponse = simulateBotResponse(currentRound.question, botDifficulty, duelState.player2.streak);
    const delayMs = Math.min(botResponse.timeTaken * 1000, (duelState.timePerRound - 2) * 1000);

    const botTimer = setTimeout(() => {
      setDuelState((prev) => {
        if (!prev || prev.status !== 'IN_GAME') return prev;
        const newStreak = botResponse.isCorrect ? prev.player2.streak + 1 : 0;
        const botPoints = botResponse.points;
        return {
          ...prev,
          player2: {
            ...prev.player2,
            score: prev.player2.score + botPoints,
            streak: newStreak,
            answers: {
              ...prev.player2.answers,
              [prev.currentRoundIndex]: {
                selected: botResponse.selectedAnswer,
                isCorrect: botResponse.isCorrect,
                timeTaken: botResponse.timeTaken,
                points: botPoints,
              },
            },
          },
        };
      });
      setBotStatusText(`Bot telah memilih jawaban.`);
    }, delayMs);

    return () => clearTimeout(botTimer);
  }, [duelState?.currentRoundIndex, duelState?.status, hasAnswered, botDifficulty]);

  const combinedPackagesPool = useMemo(() => {
    const localQuestions = getAllLocalQuestions();
    if (localQuestions.length === 0) return packages;
    return [
      ...packages,
      {
        id: 'local-bank-pool',
        title: 'Bank Soal Lokal LolosCAT',
        category: 'SKD' as ExamCategory,
        total_questions: localQuestions.length,
        time_limit_minutes: 100,
        questions: localQuestions,
      },
    ];
  }, [packages]);

  const handleStartBotDuel = useCallback(() => {
    const questions = pickRandomQuestions(combinedPackagesPool, questionCount, selectedCategory, selectedPackageId || undefined);
    if (questions.length === 0) {
      alert('Tidak ada soal tersedia untuk kategori ini.');
      return;
    }

    const session = createDuelSession(
      'BOT',
      playerName,
      selectedAvatar,
      botDifficulty,
      questions,
      selectedCategory,
      'Simulasi Duel Bot'
    );
    setDuelState(session);
    setTimeLeft(session.timePerRound);
    setHasAnswered(false);
    setSelectedKey(null);
    setActiveClue(null);
    setEliminatedKeys([]);
    setRoundFeedback(null);
  }, [combinedPackagesPool, selectedCategory, questionCount, selectedPackageId, playerName, selectedAvatar, botDifficulty]);

  const handleCreateRoom = useCallback(async () => {
    const code = 'CAT-' + Math.floor(1000 + Math.random() * 9000);
    setActiveRoomCode(code);
    setIsHost(true);
    setIsLocalReady(true);
    setInRoomLobby(true);
    realtimeManagerRef.current?.createRoom(code, {
      id: localPlayerId,
      name: playerName,
      avatar: selectedAvatar,
      isHost: true,
      isReady: true,
    });
  }, [localPlayerId, playerName, selectedAvatar]);

  const handleJoinRoom = useCallback(async () => {
    if (!inputRoomCode.trim()) return;
    const code = inputRoomCode.trim().toUpperCase();
    setActiveRoomCode(code);
    setIsHost(false);
    setIsLocalReady(false);
    setInRoomLobby(true);
    realtimeManagerRef.current?.joinRoom(code, {
      id: localPlayerId,
      name: playerName,
      avatar: selectedAvatar,
      isHost: false,
      isReady: false,
    });
  }, [inputRoomCode, localPlayerId, playerName, selectedAvatar]);

  const handleLeaveRoom = useCallback(() => {
    realtimeManagerRef.current?.leaveRoom();
    setInRoomLobby(false);
    setActiveRoomCode('');
    setIsHost(false);
    setOpponentInLobby(null);
  }, []);

  const handleStartRoomMatch = useCallback(() => {
    const questions = pickRandomQuestions(combinedPackagesPool, questionCount, selectedCategory, selectedPackageId || undefined);
    const matchPayload: MatchStartPayload = {
      packageTitle: 'Multiplayer Duel',
      category: selectedCategory,
      timePerRound: 18,
      questions,
      hostPlayer: { id: localPlayerId, name: playerName, avatar: selectedAvatar, mmr: userMMR, isHost: true, isReady: true },
      guestPlayer: { id: opponentInLobby?.id || 'guest', name: opponentInLobby?.name || 'Lawan', avatar: opponentInLobby?.avatar || 'target', mmr: opponentInLobby?.mmr || 750, isHost: false, isReady: true },
    };

    realtimeManagerRef.current?.publish('MATCH_START', matchPayload);
    startMatchFromPayload(matchPayload);
  }, [combinedPackagesPool, selectedCategory, questionCount, selectedPackageId, localPlayerId, playerName, selectedAvatar, userMMR, opponentInLobby, startMatchFromPayload]);

  const handleToggleReady = useCallback(() => {
    const nextReady = !isLocalReady;
    setIsLocalReady(nextReady);
    realtimeManagerRef.current?.publish('PLAYER_READY', { playerId: localPlayerId, isReady: nextReady });
  }, [isLocalReady, localPlayerId]);

  const handleCopyRoomCode = useCallback(() => {
    navigator.clipboard.writeText(activeRoomCode);
    setCopiedRoomCode(true);
    setTimeout(() => setCopiedRoomCode(false), 2000);
  }, [activeRoomCode]);

  const handleUsePowerUp = useCallback((type: DuelPowerUpType) => {
    if (!duelState || hasAnswered || duelState.player1.isFrozen) return;
    const currentRound = duelState.rounds[duelState.currentRoundIndex];
    if (!currentRound) return;

    const updatedPowerUps = duelState.player1.powerUps.map((p) =>
      (p.type || p.id) === type ? { ...p, isUsed: true, usesLeft: (p.usesLeft || 1) - 1 } : p
    );
    let updatedP1 = { ...duelState.player1, powerUps: updatedPowerUps };

    if (type === 'AI_CLUE') setActiveClue(generateClueForQuestion(currentRound.question));
    else if (type === 'FIFTY_FIFTY') setEliminatedKeys(generateEliminatedOptions(currentRound.question));
    else if (type === 'SHIELD') updatedP1.shieldActive = true;
    else if (type === 'DOUBLE_SCORE') updatedP1.doubleScoreActive = true;
    else if (type === 'ICE_DEBUFF') realtimeManagerRef.current?.publish('PLAYER_POWERUP', { powerUp: 'FREEZE', playerId: localPlayerId });

    setDuelState((prev) => prev ? { ...prev, player1: updatedP1 } : null);
  }, [duelState, hasAnswered, localPlayerId]);

  const handleRematch = useCallback(() => {
    if (duelState?.mode === 'BOT') {
      handleStartBotDuel();
    } else {
      setDuelState(null);
      setInRoomLobby(true);
    }
  }, [duelState?.mode, handleStartBotDuel]);

  const handleBackToLobby = useCallback(() => {
    setDuelState(null);
    setInRoomLobby(false);
    setRoundFeedback(null);
  }, []);

  const currentRound = duelState?.rounds[duelState?.currentRoundIndex || 0];

  return (
    <div className="p-4 md:p-container-padding max-w-max-width-content mx-auto space-y-6">
      {/* 1. LOBBY SCREEN */}
      {!duelState && (
        <DuelLobby
          userMMR={userMMR}
          playerName={playerName}
          setPlayerName={setPlayerName}
          selectedAvatar={selectedAvatar}
          setSelectedAvatar={setSelectedAvatar}
          avatarOptions={AVATAR_OPTIONS}
          gameMode={gameMode}
          setGameMode={setGameMode}
          botDifficulty={botDifficulty}
          setBotDifficulty={setBotDifficulty}
          selectedCategory={selectedCategory}
          setSelectedCategory={setSelectedCategory}
          selectedPackageId={selectedPackageId}
          setSelectedPackageId={setSelectedPackageId}
          packages={packages}
          questionCount={questionCount}
          setQuestionCount={setQuestionCount}
          inRoomLobby={inRoomLobby}
          activeRoomCode={activeRoomCode}
          isHost={isHost}
          isLocalReady={isLocalReady}
          setIsLocalReady={setIsLocalReady}
          opponentInLobby={opponentInLobby}
          inputRoomCode={inputRoomCode}
          setInputRoomCode={setInputRoomCode}
          copiedRoomCode={copiedRoomCode}
          roomAlert={roomAlert}
          realtimeConnState={realtimeConnState}
          onStartBotDuel={handleStartBotDuel}
          onCreateRoom={handleCreateRoom}
          onJoinRoom={handleJoinRoom}
          onLeaveRoom={handleLeaveRoom}
          onStartRoomMatch={handleStartRoomMatch}
          onToggleReady={handleToggleReady}
          onCopyRoomCode={handleCopyRoomCode}
        />
      )}

      {/* 2. IN-GAME BOARD */}
      {duelState && duelState.status === 'IN_GAME' && currentRound && (
        <div className="max-w-3xl mx-auto space-y-4 animate-in fade-in duration-200">
          <DuelGameBoard
            currentRoundIndex={duelState.currentRoundIndex}
            totalRounds={duelState.totalRounds}
            timeLeft={timeLeft}
            timePerRound={duelState.timePerRound}
            player1={duelState.player1}
            player2={duelState.player2}
            currentQuestion={currentRound.question}
            selectedKey={selectedKey}
            eliminatedKeys={eliminatedKeys}
            hasAnswered={hasAnswered}
            onSelectAnswer={handleSelectAnswer}
            botStatusText={botStatusText}
            roundFeedback={roundFeedback}
          />

          <DuelPowerUps
            powerUps={duelState.player1.powerUps}
            onUsePowerUp={handleUsePowerUp}
            disabled={hasAnswered || !!roundFeedback}
            activeClue={activeClue}
            onDismissClue={() => setActiveClue(null)}
          />
        </div>
      )}

      {/* 3. FINISHED RESULTS MODAL */}
      {duelState && duelState.status === 'FINISHED' && (
        <DuelResultsModal
          player1={duelState.player1}
          player2={duelState.player2}
          rounds={duelState.rounds}
          userMMR={userMMR}
          onRematch={handleRematch}
          onBackToLobby={handleBackToLobby}
        />
      )}
    </div>
  );
};
