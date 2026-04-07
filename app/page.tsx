"use client";

import React, { useState, useEffect, useCallback, useRef } from 'react';

// --- Zero-Dependency SVGs (mimicking Lucide) ---
const Icons = {
  Play: () => <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="5 3 19 12 5 21 5 3"></polygon></svg>,
  Pause: () => <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="6" y="4" width="4" height="16"></rect><rect x="14" y="4" width="4" height="16"></rect></svg>,
  Reset: () => <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"></path><path d="M3 3v5h5"></path></svg>,
  Home: () => <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path><polyline points="9 22 9 12 15 12 15 22"></polyline></svg>,
  Trophy: ({className}:any) => <svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"></path><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"></path><path d="M4 22h16"></path><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"></path><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"></path><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"></path></svg>,
  Sound: () => <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 5 6 9H2v6h4l5 4V5Z"></path><path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path></svg>,
  Mute: () => <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 5 6 9H2v6h4l5 4V5Z"></path><line x1="22" y1="9" x2="16" y2="15"></line><line x1="16" y1="9" x2="22" y2="15"></line></svg>,
};

// --- Constants ---
const COLS = 10;
const ROWS = 20;
type TetrominoType = 'I' | 'O' | 'T' | 'S' | 'Z' | 'L' | 'J';
interface Tetromino { type: TetrominoType; shape: number[][]; color: string; }

const TETROMINOS: Record<TetrominoType, Tetromino> = {
  I: { type: 'I', shape: [[0,0,0,0], [1,1,1,1], [0,0,0,0], [0,0,0,0]], color: 'bg-cyan-400' },
  O: { type: 'O', shape: [[1,1], [1,1]], color: 'bg-yellow-400' },
  T: { type: 'T', shape: [[0,1,0], [1,1,1], [0,0,0]], color: 'bg-purple-400' },
  S: { type: 'S', shape: [[0,1,1], [1,1,0], [0,0,0]], color: 'bg-green-400' },
  Z: { type: 'Z', shape: [[1,1,0], [0,1,1], [0,0,0]], color: 'bg-red-400' },
  L: { type: 'L', shape: [[0,0,1], [1,1,1], [0,0,0]], color: 'bg-orange-400' },
  J: { type: 'J', shape: [[1,0,0], [1,1,1], [0,0,0]], color: 'bg-blue-400' },
};

type GameStatus = 'START' | 'PLAYING' | 'PAUSED' | 'FINISHED' | 'FAILED';

import { GradientBackground } from '@/components/gradient-background';
import { FlowButton } from '@/components/flow-button';
import { getRankings, saveRecord } from '@/lib/actions';
import { cn } from '@/lib/utils';
import { motion } from 'framer-motion';
import confetti from 'canvas-confetti';

export default function TetrisGame() {
  const [status, setStatus] = useState<GameStatus>('START');
  const [playerName, setPlayerName] = useState('');
  const [board, setBoard] = useState(() => Array.from({ length: ROWS }, () => Array(COLS).fill(0)));
  const [currPiece, setCurrPiece] = useState<any>(null);
  const [nextPiece, setNextPiece] = useState<any>(null);
  const [linesCleared, setLinesCleared] = useState(0);
  const [score, setScore] = useState(0);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [isSoundOn, setIsSoundOn] = useState(true);
  const [rankings, setRankings] = useState<any[]>([]);
  
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const gameLoopRef = useRef<NodeJS.Timeout | null>(null);
  const statusRef = useRef<GameStatus>('START');
  const touchStartRef = useRef<{ x: number, y: number, time: number } | null>(null);
  const touchLastMoveRef = useRef<{ x: number, y: number } | null>(null);
  const musicRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const audio = new Audio('/music.mp3');
      audio.loop = true;
      musicRef.current = audio;
    }
    return () => {
      if (musicRef.current) {
        musicRef.current.pause();
        musicRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!musicRef.current) return;
    if (status === 'PLAYING' && isSoundOn) {
      musicRef.current.play().catch(e => console.error("Background music play failed:", e));
    } else if (status === 'PAUSED' || status === 'FINISHED' || status === 'FAILED' || status === 'START' || !isSoundOn) {
      musicRef.current.pause();
    }
  }, [status, isSoundOn]);

  useEffect(() => { statusRef.current = status; }, [status]);

  const getRandomTetromino = useCallback(() => {
    // Increase weight for I and O blocks (3 entries each vs 1 for others)
    const types: TetrominoType[] = ['I', 'I', 'I', 'O', 'O', 'O', 'T', 'S', 'Z', 'L', 'J'];
    const type = types[Math.floor(Math.random() * types.length)];
    return { ...TETROMINOS[type], pos: { x: 3, y: 0 } };
  }, []);

  const startGame = () => {
    if (!playerName.trim()) return;
    setBoard(Array.from({ length: ROWS }, () => Array(COLS).fill(0)));
    setLinesCleared(0); setScore(0); setElapsedTime(0);
    setCurrPiece(getRandomTetromino());
    setNextPiece(getRandomTetromino());
    setStatus('PLAYING');
  };

  const checkCollision = useCallback((piece: any, newPos: { x: number, y: number }, newShape?: number[][], currentBoard?: any[][]) => {
    const shape = newShape || piece.shape;
    const b = currentBoard || board;
    for (let y = 0; y < shape.length; y++) {
      for (let x = 0; x < shape[y].length; x++) {
        if (shape[y][x] !== 0) {
          const boardX = newPos.x + x;
          const boardY = newPos.y + y;
          if (boardX < 0 || boardX >= COLS || boardY >= ROWS || (boardY >= 0 && b[boardY][boardX] !== 0)) return true;
        }
      }
    }
    return false;
  }, [board]);

  const movePiece = useCallback((dx: number, dy: number) => {
    if (statusRef.current !== 'PLAYING' || !currPiece) return false;
    const newPos = { x: currPiece.pos.x + dx, y: currPiece.pos.y + dy };
    if (!checkCollision(currPiece, newPos)) {
      setCurrPiece((p: any) => ({ ...p, pos: newPos }));
      return true;
    }
    return false;
  }, [currPiece, checkCollision]);

  const rotate = (m: number[][]) => m[0].map((_, i) => m.map(col => col[i]).reverse());
  const rotatePiece = useCallback(() => {
    if (statusRef.current !== 'PLAYING' || !currPiece) return;
    const newShape = rotate(currPiece.shape);
    if (!checkCollision(currPiece, currPiece.pos, newShape)) setCurrPiece((p: any) => ({ ...p, shape: newShape }));
  }, [currPiece, checkCollision]);

  const lockPiece = useCallback((pieceToLock: any, currentBoardState: any[][]) => {
    if (!pieceToLock) return;
    const newBoard = currentBoardState.map(row => [...row]);
    pieceToLock.shape.forEach((arr: number[], y: number) => {
        arr.forEach((val, x) => {
            if (val !== 0) {
                const by = pieceToLock.pos.y + y; const bx = pieceToLock.pos.x + x;
                if (by >= 0 && by < ROWS) newBoard[by][bx] = pieceToLock.color;
            }
        });
    });
    if (pieceToLock.pos.y <= 0) { 
        setStatus('FAILED'); 
        if (isSoundOn) {
            const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(220, ctx.currentTime);
            osc.frequency.linearRampToValueAtTime(110, ctx.currentTime + 0.5);
            gain.gain.setValueAtTime(0.1, ctx.currentTime);
            gain.gain.linearRampToValueAtTime(0.01, ctx.currentTime + 0.5);
            osc.connect(gain); gain.connect(ctx.destination);
            osc.start(); osc.stop(ctx.currentTime + 0.5);
        }
        return; 
    }

    const playClearSound = () => {
        if (!isSoundOn) return;
        const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(880, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(1320, ctx.currentTime + 0.1);
        gain.gain.setValueAtTime(0.1, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3);
        osc.connect(gain); gain.connect(ctx.destination);
        osc.start(); osc.stop(ctx.currentTime + 0.3);
    };

    let lines = 0;
    const filtered = newBoard.filter(row => { const full = row.every(c => c !== 0); if (full) lines++; return !full; });
    if (lines > 0) {
        const uBoard = [...Array.from({length:lines}, ()=>Array(COLS).fill(0)), ...filtered];
        setBoard(uBoard); 
        setLinesCleared(l => { 
            const nl = l + lines; 
            if (nl >= 3) setStatus('FINISHED'); 
            return nl; 
        }); 
        setScore(s => s + lines * 100);
        playClearSound();
    } else setBoard(newBoard);


    setCurrPiece(nextPiece);
    setNextPiece(getRandomTetromino());
  }, [nextPiece, getRandomTetromino]);

  const playFireworkSound = useCallback(() => {
    if (!isSoundOn) return;
    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(150, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(40, ctx.currentTime + 0.1);
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3);
    osc.connect(gain); gain.connect(ctx.destination);
    osc.start(); osc.stop(ctx.currentTime + 0.3);
  }, [isSoundOn]);

  useEffect(() => {
    if (status === 'FINISHED' && isSoundOn) {
      const duration = 5 * 1000;
      const animationEnd = Date.now() + duration;
      const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 50 };

      const randomInRange = (min: number, max: number) => Math.random() * (max - min) + min;

      const interval: any = setInterval(() => {
        const timeLeft = animationEnd - Date.now();

        if (timeLeft <= 0) {
          return clearInterval(interval);
        }

        const particleCount = 50 * (timeLeft / duration);
        
        // Random firework origins
        const originLeft = { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 };
        const originRight = { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 };

        confetti({ ...defaults, particleCount, origin: originLeft });
        confetti({ ...defaults, particleCount, origin: originRight });
        
        playFireworkSound();
      }, 500);
      
      return () => clearInterval(interval);
    }
  }, [status, isSoundOn, playFireworkSound]);

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
        if (statusRef.current !== 'PLAYING' || !currPiece) return;
        if (e.key === 'ArrowLeft') movePiece(-1, 0); 
        if (e.key === 'ArrowRight') movePiece(1, 0);
        if (e.key === 'ArrowDown') movePiece(0, 1) || lockPiece(currPiece, board); 
        if (e.key === 'ArrowUp') rotatePiece();
        if (e.key === ' ') { 
            e.preventDefault(); 
            let ny = currPiece.pos.y; 
            while(!checkCollision(currPiece, {x:currPiece.pos.x, y:ny+1})) ny++; 
            lockPiece({...currPiece, pos: { ...currPiece.pos, y: ny }}, board); 
        }
    };
    window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h);
  }, [status, movePiece, rotatePiece, lockPiece, currPiece, checkCollision, board]);

  useEffect(() => {
    let t: NodeJS.Timeout | null = null;
    if (status === 'PLAYING') {
        t = setInterval(() => setElapsedTime(prev => prev + 1), 1000);
    } else if (t) {
        clearInterval(t);
    }
    return () => { if (t) clearInterval(t); };
  }, [status]);

  const hasSentRecord = useRef(false);

  useEffect(() => {
    if (status === 'FINISHED' && linesCleared >= 3 && !hasSentRecord.current) {
        hasSentRecord.current = true;
        saveRecord(playerName, formatTime(elapsedTime));
    } else if (status === 'START') {
        hasSentRecord.current = false;
    }
  }, [status, linesCleared, playerName, elapsedTime]);

  const fetchStanding = useCallback(async () => {
    const data = await getRankings();
    setRankings(data.slice(0, 3));
  }, []);

  useEffect(() => {
    if (status === 'FINISHED') fetchStanding();
  }, [status, fetchStanding]);

  const currPieceRef = useRef(currPiece);
  const boardRef = useRef(board);
  useEffect(() => { currPieceRef.current = currPiece; }, [currPiece]);
  useEffect(() => { boardRef.current = board; }, [board]);

  const tick = useCallback(() => {
    if (statusRef.current !== 'PLAYING') return;
    if (!movePiece(0, 1)) {
        lockPiece(currPieceRef.current, boardRef.current);
    }
  }, [movePiece, lockPiece]);

  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (status === 'PLAYING') {
        const speed = Math.max(100, 800 - (linesCleared * 50));
        interval = setInterval(tick, speed);
    }
    return () => { if (interval) clearInterval(interval); };
  }, [status, tick, linesCleared]);

  const getBoard = () => {
    const b = board.map(r => [...r]);
    if (currPiece && (status === 'PLAYING' || status === 'PAUSED')) {
        currPiece.shape.forEach((arr: number[], y: number) => {
            arr.forEach((v, x) => { if (v !== 0) { const by = currPiece.pos.y + y; const bx = currPiece.pos.x + x; if (by >= 0 && by < ROWS) b[by][bx] = currPiece.color; }});
        });
    }
    return b;
  };

  // --- Touch Controls ---
  const handleTouchStart = (e: React.TouchEvent) => {
    if (status !== 'PLAYING') return;
    const touch = e.touches[0];
    touchStartRef.current = { x: touch.clientX, y: touch.clientY, time: Date.now() };
    touchLastMoveRef.current = { x: touch.clientX, y: touch.clientY };
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!touchStartRef.current || !touchLastMoveRef.current || status !== 'PLAYING') return;
    
    // Prevent default scrolling
    if (e.cancelable) e.preventDefault();

    const touch = e.touches[0];
    const dx = touch.clientX - touchLastMoveRef.current.x;
    const dy = touch.clientY - touchLastMoveRef.current.y;

    const MOVE_THRESHOLD = 30; // Movement sensitivity

    // Horizontal Movement
    if (Math.abs(dx) > MOVE_THRESHOLD) {
      if (movePiece(dx > 0 ? 1 : -1, 0)) {
        touchLastMoveRef.current.x = touch.clientX;
      }
    }
    
    // Vertical Movement (Soft Drop)
    if (dy > MOVE_THRESHOLD) {
      if (movePiece(0, 1)) {
        touchLastMoveRef.current.y = touch.clientY;
      }
    }
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!touchStartRef.current || status !== 'PLAYING') return;
    
    const touch = e.changedTouches[0];
    const totalDX = touch.clientX - touchStartRef.current.x;
    const totalDY = touch.clientY - touchStartRef.current.y;
    const duration = Date.now() - touchStartRef.current.time;

    const FLICK_TIME_THRESHOLD = 250;
    const FLICK_DIST_THRESHOLD = 50;

    // Up Swipe -> Rotate
    if (totalDY < -FLICK_DIST_THRESHOLD && Math.abs(totalDX) < Math.abs(totalDY)) {
      rotatePiece();
    }
    // Fast Down Flick -> Hard Drop
    else if (totalDY > FLICK_DIST_THRESHOLD && duration < FLICK_TIME_THRESHOLD && Math.abs(totalDX) < Math.abs(totalDY)) {
      if (currPieceRef.current) {
        let ny = currPieceRef.current.pos.y; 
        while(!checkCollision(currPieceRef.current, {x:currPieceRef.current.pos.x, y:ny+1})) ny++; 
        lockPiece({...currPieceRef.current, pos: { ...currPieceRef.current.pos, y: ny }}, boardRef.current);
      }
    }

    touchStartRef.current = null;
    touchLastMoveRef.current = null;
  };

  const formatTime = (s: number) => `${Math.floor(s/60)}:${(s%60).toString().padStart(2,'0')}`;

  return (
    <GradientBackground className="min-h-screen font-sans overflow-hidden" overlay overlayOpacity={0.6}>
        <main 
            className="p-4 md:p-8 flex-1 flex flex-col justify-center select-none"
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
        >
            {status === 'START' && (
                <div className="flex flex-col items-center justify-center animate-in fade-in slide-in-from-bottom-4">
                    <div className="mb-12 space-y-4 text-center">
                        <div className="text-4xl font-black tracking-tighter text-white mb-1">
                           INU TETRIS
                        </div>
                        <h1 className="text-5xl font-black tracking-tight text-white/90">환영합니다!</h1>
                        <p className="text-white/60 text-lg max-w-md mx-auto">블록의 세계로 여러분을 초대합니다.<br/>시작하려면 이름을 입력하세요.</p>
                    </div>
                    <div className="w-full max-w-sm bg-white p-8 rounded-2xl border shadow-xl space-y-6">
                        <div className="space-y-2">
                            <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">플레이어 이름</label>
                            <input className="w-full h-12 px-4 rounded-lg border bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-900 transition-all font-bold text-lg" placeholder="Enter name" value={playerName} onChange={e=>setPlayerName(e.target.value)} autoFocus />
                        </div>
                        <FlowButton className="w-full" text="게임 시작 START" onClick={startGame} />
                    </div>
                </div>
            )}

            {(status === 'PLAYING' || status === 'PAUSED') && (
                <div className="flex flex-col md:flex-row items-center justify-center gap-8 py-8 animate-in fade-in duration-500">
                    {/* Left: Next Piece Preview */}
                    <div className="hidden lg:flex flex-col gap-4 w-40">
                        <div className="bg-slate-100/90 backdrop-blur-md p-6 rounded-2xl border shadow-xl">
                            <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-4">NEXT</p>
                            <div className="grid grid-cols-4 gap-1 aspect-square">
                                {Array.from({ length: 4 }).map((_, y) => 
                                    Array.from({ length: 4 }).map((_, x) => {
                                        const isBlock = nextPiece?.shape[y]?.[x];
                                        return (
                                            <div 
                                                key={`${x}-${y}`} 
                                                className={cn(
                                                    "w-full h-full rounded-sm transition-all duration-300",
                                                    isBlock ? nextPiece.color : "bg-transparent"
                                                )}
                                            />
                                        );
                                    })
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Center: Game Board */}
                    <div className="relative group touch-none">
                        <div className="absolute -inset-4 bg-white/10 blur-2xl rounded-full opacity-0 group-hover:opacity-100 transition-opacity"></div>
                        <div className="relative bg-slate-100 p-2 rounded-3xl border shadow-2xl overflow-hidden ring-1 ring-white/20">
                            <div className="grid grid-cols-10 gap-px bg-slate-200">
                                {getBoard().map((row, y) => row.map((cell, x) => (
                                    <div key={`${x}-${y}`} className={cn("w-6 h-6 md:w-8 md:h-8 transition-colors duration-200", cell || 'bg-slate-50')}></div>
                                )))}
                            </div>
                        </div>
                        {status === 'PAUSED' && (
                            <div className="absolute inset-0 bg-white/20 backdrop-blur-sm flex items-center justify-center">
                                <h2 className="text-4xl font-black text-slate-900 tracking-tighter">PAUSED</h2>
                            </div>
                        )}
                    </div>

                    <div className="flex flex-col gap-4 w-full md:w-80">
                        <div className="bg-slate-100/90 backdrop-blur-md p-6 rounded-2xl border shadow-xl">
                            <div className="flex justify-between items-center mb-4">
                                <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">LINES</p>
                                <p className="font-mono font-black text-slate-900">{linesCleared} / 3</p>
                            </div>
                            <div className="w-full bg-white/50 h-2 rounded-full overflow-hidden border">
                                <div className="bg-slate-900 h-full transition-all duration-500" style={{ width: `${(linesCleared/3)*100}%` }}></div>
                            </div>
                        </div>

                        <div className="bg-slate-100/90 backdrop-blur-md p-6 rounded-2xl border shadow-xl flex items-center justify-between">
                            <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">TIME</p>
                            <p className="font-mono text-3xl font-black text-slate-900">{formatTime(elapsedTime)}</p>
                        </div>

                        <div className="grid grid-cols-1 gap-2">
                            <FlowButton className="w-full px-4" text={status==='PAUSED'?'RESUME':'PAUSE'} icon={status==='PAUSED'?<Icons.Play/>:<Icons.Pause/>} onClick={()=>setStatus(s=>s==='PLAYING'?'PAUSED':'PLAYING')} />
                            <FlowButton className="w-full px-4" text="RESET" icon={<Icons.Reset/>} onClick={()=>{if(confirm('Reset?'))startGame()}} />
                        </div>
                        <div className="grid grid-cols-1 gap-2 mt-4">
                            <FlowButton className="w-full px-4" text={`SOUND ${isSoundOn ? 'ON' : 'OFF'}`} icon={isSoundOn ? <Icons.Sound/> : <Icons.Mute/>} onClick={()=>setIsSoundOn(!isSoundOn)} />
                            <FlowButton className="w-full px-4" text="종료 EXIT" icon={<Icons.Home/>} onClick={()=>setStatus('START')} />
                        </div>
                    </div>
                </div>
            )}

            {(status === 'FINISHED' || status === 'FAILED') && (
                <div className="flex flex-col items-center justify-center py-12 animate-in zoom-in-95 duration-300 relative">
                    {status === 'FINISHED' ? (
                        <>
                            <Icons.Trophy className="text-yellow-500 mb-6 relative z-10" />
                            <h1 className="text-5xl font-black mb-2 text-white drop-shadow-sm relative z-10">미션 완료!</h1>
                            <p className="text-white/80 mb-10 relative z-10">당신의 새로운 기록이 달성되었습니다.</p>
                        </>
                    ) : (
                        <>
                            <div className="w-20 h-20 bg-red-500/20 rounded-full flex items-center justify-center mb-6">
                                <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="text-red-500"><circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line></svg>
                            </div>
                            <h1 className="text-5xl font-black mb-2 text-white drop-shadow-sm">미션 실패</h1>
                            <p className="text-white/80 mb-10 text-center">블록이 너무 높이 쌓였습니다.<br/>다음 기회에 다시 도전해보세요!</p>
                        </>
                    )}
                    
                    <div className="grid grid-cols-1 gap-4 w-full max-w-[200px] mb-12 relative z-10">
                        <div className="bg-white p-6 rounded-xl border shadow-sm">
                            <p className="text-[10px] font-black text-slate-400 mb-1">TIME</p>
                            <p className="text-3xl font-black text-slate-900">{formatTime(elapsedTime)}</p>
                        </div>
                    </div>

                    {status === 'FINISHED' && (
                        <div className="w-full max-w-sm bg-white/10 backdrop-blur-md rounded-2xl border p-6 mb-8 relative z-10">
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest text-center mb-6">🏆 TOP 3 RANKING</p>
                            <div className="space-y-4">
                                {rankings.map((r, i) => (
                                    <div key={i} className="flex items-center justify-between p-3 bg-white/5 rounded-xl border border-white/10">
                                        <div className="flex items-center gap-4">
                                            <div className={`w-8 h-8 rounded-full flex items-center justify-center font-black text-xs ${i===0?'bg-yellow-500':i===1?'bg-slate-300':i===2?'bg-amber-600':'bg-slate-100'} text-slate-900`}>{i+1}</div>
                                            <p className="font-bold text-white">{r.name}</p>
                                        </div>
                                        <p className="font-mono font-bold text-white">{r.finishtime}</p>
                                    </div>
                                ))}
                                {rankings.length === 0 && <p className="text-white/40 text-center text-xs py-4">랭킹 데이터를 불러오는 중...</p>}
                            </div>
                        </div>
                    )}

                    <div className="flex flex-col gap-3 w-full max-w-sm relative z-10">
                        <FlowButton className="w-full" text={status === 'FINISHED' ? "다시 하기 RETRY" : "재도전 RETRY"} onClick={startGame} />
                        <FlowButton className="w-full" text="처음으로 HOME" onClick={()=>setStatus('START')} icon={<Icons.Home/>} />
                    </div>
                </div>
            )}
        </main>
    </GradientBackground>
  );
}
