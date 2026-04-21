'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';

// Block types and shapes
const SHAPES = {
  I: [[1, 1, 1, 1]],
  J: [[1, 0, 0], [1, 1, 1]],
  L: [[0, 0, 1], [1, 1, 1]],
  O: [[1, 1], [1, 1]],
  S: [[0, 1, 1], [1, 1, 0]],
  T: [[0, 1, 0], [1, 1, 1]],
  Z: [[1, 1, 0], [0, 1, 1]],
};

const COLORS = {
  I: '#00f2ff', // Cyan
  J: '#0044ff', // Blue
  L: '#ff9100', // Orange
  O: '#ffee00', // Yellow
  S: '#00ff44', // Green
  T: '#b300ff', // Purple
  Z: '#ff0044', // Red
};

const COLS = 10;
const ROWS = 20;
const BLOCK_SIZE = 32;

type Piece = {
  shape: number[][];
  color: string;
  x: number;
  y: number;
  type: keyof typeof SHAPES;
};

type GameState = 'START' | 'PLAYING' | 'GAMEOVER' | 'CLEAR';

export default function TetrisGame() {
  const [gameState, setGameState] = useState<GameState>('START');
  const [userName, setUserName] = useState('');
  
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [grid, setGrid] = useState<string[][]>(Array.from({ length: ROWS }, () => Array(COLS).fill('')));
  const [activePiece, setActivePiece] = useState<Piece | null>(null);
  const [nextPiece, setNextPiece] = useState<Piece | null>(null);
  const [score, setScore] = useState(0);
  const [lineCount, setLineCount] = useState(0);
  const [playTime, setPlayTime] = useState(0); // Time in seconds
  const [isPaused, setIsPaused] = useState(false);
  const [leaderboard, setLeaderboard] = useState<any[]>([]);
  const gameLoopRef = useRef<any>(null);
  const timerRef = useRef<any>(null);
  const activePieceRef = useRef<Piece | null>(null);
  const moveDownRef = useRef<() => void>(() => {});
  const gameStateRef = useRef(gameState);
  const isPausedRef = useRef(isPaused);

  // Sync refs with state
  useEffect(() => { activePieceRef.current = activePiece; }, [activePiece]);
  useEffect(() => { gameStateRef.current = gameState; }, [gameState]);
  useEffect(() => { isPausedRef.current = isPaused; }, [isPaused]);

  const fetchLeaderboard = useCallback(() => {
    const SCRIPT_URL = process.env.NEXT_PUBLIC_SCRIPT_URL;
    if (SCRIPT_URL && SCRIPT_URL.startsWith("http")) {
      fetch(SCRIPT_URL)
        .then(res => res.json())
        .then(data => {
          if (Array.isArray(data)) setLeaderboard(data.slice(0, 3));
        })
        .catch(err => console.error("Leaderboard fetch error:", err));
    }
  }, []);

  // Initial fetch on mount
  useEffect(() => {
    fetchLeaderboard();
  }, [fetchLeaderboard]);

  const createPiece = useCallback((x = 3, y = 0): Piece => {
    const keys = Object.keys(SHAPES) as (keyof typeof SHAPES)[];
    const type = keys[Math.floor(Math.random() * keys.length)];
    return {
      shape: SHAPES[type],
      color: COLORS[type],
      x,
      y: y - SHAPES[type].length,
      type,
    };
  }, []);

  const hasCollision = useCallback((piece: Piece, newX: number, newY: number, newShape: number[][] = piece.shape) => {
    for (let r = 0; r < newShape.length; r++) {
      for (let c = 0; c < newShape[r].length; c++) {
        if (newShape[r][c]) {
          const targetX = newX + c;
          const targetY = newY + r;
          if (targetX < 0 || targetX >= COLS || targetY >= ROWS || (targetY >= 0 && grid[targetY][targetX] !== '')) {
            return true;
          }
        }
      }
    }
    return false;
  }, [grid]);

  const rotatePiece = useCallback((piece: Piece) => {
    const newShape = piece.shape[0].map((_, i) => piece.shape.map(row => row[i]).reverse());
    if (!hasCollision(piece, piece.x, piece.y, newShape)) {
      setActivePiece({ ...piece, shape: newShape });
    }
  }, [hasCollision]);

  const lockPiece = useCallback((piece: Piece) => {
    const newGrid = grid.map(row => [...row]);
    let gameOverCheck = false;
    piece.shape.forEach((row, r) => {
      row.forEach((value, c) => {
        if (value) {
          const targetY = piece.y + r;
          const targetX = piece.x + c;
          if (targetY < 0) gameOverCheck = true;
          else newGrid[targetY][targetX] = piece.color;
        }
      });
    });
    if (gameOverCheck) {
      setGameState('GAMEOVER');
      return;
    }
    let currentLinesCleared = 0;
    const finalGrid = newGrid.filter(row => {
      const isFull = row.every(cell => cell !== '');
      if (isFull) currentLinesCleared++;
      return !isFull;
    });
    while (finalGrid.length < ROWS) finalGrid.unshift(Array(COLS).fill(''));
    setGrid(finalGrid);
    const newScore = score + (currentLinesCleared * 100);
    const newLineCount = lineCount + currentLinesCleared;
    setScore(newScore);
    setLineCount(newLineCount);
    if (newLineCount >= 3) {
      setGameState('CLEAR');
      const SCRIPT_URL = process.env.NEXT_PUBLIC_SCRIPT_URL; 
      const finalTime = formatTime(playTime);
      
      // Save and Fetch Top Records
      if (SCRIPT_URL && SCRIPT_URL.startsWith("http")) {
        fetch(`${SCRIPT_URL}?name=${encodeURIComponent(userName)}&finishTime=${encodeURIComponent(finalTime)}`)
          .then(async (res) => {
            const text = await res.text();
            try {
              // 만약 응답이 JSON이 아니면([]) 반환
              return JSON.parse(text);
            } catch (e) {
              console.log("Not a JSON response:", text);
              return [];
            }
          })
          .then(data => {
            setLeaderboard(Array.isArray(data) ? data.slice(0, 3) : []);
          })
          .catch(err => {
            console.error("Leaderboard error:", err);
            setLeaderboard([]);
          });
      }
      return;
    }
    setActivePiece(nextPiece);
    setNextPiece(createPiece());
  }, [grid, nextPiece, createPiece, score, lineCount, userName, playTime]);

  const moveDown = useCallback(() => {
    if (!activePiece || gameState !== 'PLAYING' || isPaused) return;
    if (!hasCollision(activePiece, activePiece.x, activePiece.y + 1)) {
      setActivePiece({ ...activePiece, y: activePiece.y + 1 });
    } else {
      lockPiece(activePiece);
    }
  }, [activePiece, gameState, isPaused, hasCollision, lockPiece]);

  // Keep moveDownRef updated with the latest moveDown callback
  useEffect(() => {
    moveDownRef.current = moveDown;
  }, [moveDown]);

  const handleStartGame = () => {
    if (userName.trim() === '') return;
    setGrid(Array.from({ length: ROWS }, () => Array(COLS).fill('')));
    setScore(0);
    setLineCount(0);
    setPlayTime(0);
    setActivePiece(createPiece());
    setNextPiece(createPiece());
    setGameState('PLAYING');
    setIsPaused(false);
  };

  useEffect(() => {
    if (gameState === 'PLAYING' && !isPaused) {
      timerRef.current = setInterval(() => setPlayTime(prev => prev + 1), 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [gameState, isPaused]);

  const hardDrop = useCallback(() => {
    if (!activePiece || gameState !== 'PLAYING' || isPaused) return;
    let dropY = activePiece.y;
    while (!hasCollision(activePiece, activePiece.x, dropY + 1)) dropY++;
    const finalPiece = { ...activePiece, y: dropY };
    setActivePiece(finalPiece);
    lockPiece(finalPiece);
  }, [activePiece, gameState, isPaused, hasCollision, lockPiece]);

  useEffect(() => {
    if (gameState !== 'PLAYING' || isPaused) return;
    
    // Constant fall interval that NEVER resets on piece moves
    gameLoopRef.current = setInterval(() => {
      if (gameStateRef.current === 'PLAYING' && !isPausedRef.current) {
        moveDownRef.current();
      }
    }, 800);
    
    return () => { if (gameLoopRef.current) clearInterval(gameLoopRef.current); };
  }, [gameState, isPaused]); // No moveDown dependency here

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Prevent browser default behavior for game keys
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', ' '].includes(e.key)) {
        e.preventDefault();
      }

      if (gameState !== 'PLAYING' || !activePiece || isPaused) return;

      switch (e.key) {
        case 'ArrowLeft':
          if (!hasCollision(activePiece, activePiece.x - 1, activePiece.y)) {
            setActivePiece({ ...activePiece, x: activePiece.x - 1 });
          }
          break;
        case 'ArrowRight':
          if (!hasCollision(activePiece, activePiece.x + 1, activePiece.y)) {
            setActivePiece({ ...activePiece, x: activePiece.x + 1 });
          }
          break;
        case 'ArrowDown':
          moveDown();
          break;
        case 'ArrowUp':
        case 'PageUp':
          rotatePiece(activePiece);
          break;
        case 'PageDown':
          // Optionally add counter-clockwise rotation if needed
          break;
        case ' ':
          hardDrop();
          break;
        case 'p':
        case 'P':
          setIsPaused(prev => !prev);
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activePiece, gameState, isPaused, hasCollision, moveDown, rotatePiece, hardDrop]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || gameState === 'START') return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = '#1a1a3a';
    ctx.lineWidth = 1;
    for (let x = 0; x <= COLS; x++) { ctx.beginPath(); ctx.moveTo(x * BLOCK_SIZE, 0); ctx.lineTo(x * BLOCK_SIZE, canvas.height); ctx.stroke(); }
    for (let y = 0; y <= ROWS; y++) { ctx.beginPath(); ctx.moveTo(0, y * BLOCK_SIZE); ctx.lineTo(canvas.width, y * BLOCK_SIZE); ctx.stroke(); }
    grid.forEach((row, r) => row.forEach((color, c) => { if (color) drawBlock(ctx, c, r, color); }));
    if (activePiece) activePiece.shape.forEach((row, r) => row.forEach((value, c) => { if (value) drawBlock(ctx, activePiece.x + c, activePiece.y + r, activePiece.color); }));
    function drawBlock(ctx: CanvasRenderingContext2D, x: number, y: number, color: string) {
      if (y < 0) return;
      const px = x * BLOCK_SIZE;
      const py = y * BLOCK_SIZE;
      ctx.shadowBlur = 10;
      ctx.shadowColor = color;
      ctx.fillStyle = color;
      ctx.fillRect(px + 1, py + 1, BLOCK_SIZE - 2, BLOCK_SIZE - 2);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
      ctx.fillRect(px + 1, py + 1, BLOCK_SIZE - 2, 4);
      ctx.fillRect(px + 1, py + 1, 4, BLOCK_SIZE - 2);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
      ctx.fillRect(px + 1, py + BLOCK_SIZE - 5, BLOCK_SIZE - 2, 4);
      ctx.fillRect(px + BLOCK_SIZE - 5, py + 1, 4, BLOCK_SIZE - 2);
      ctx.shadowBlur = 0;
    }
  }, [grid, activePiece, gameState]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-[#050505] text-white font-sans p-4 relative overflow-hidden">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-[#7000ff] opacity-10 blur-[120px] rounded-full"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-[#00f2ff] opacity-10 blur-[120px] rounded-full"></div>
      </div>

      {gameState === 'START' && (
        <div className="flex flex-col items-center justify-center w-full max-w-lg gap-16 z-20 animate-in fade-in zoom-in duration-700 py-16">
          <div className="text-center">
            <h1 className="text-8xl font-black mb-4 tracking-tighter drop-shadow-[0_0_30px_rgba(0,242,255,0.7)] text-white font-sans">RHO <span className="text-secondary text-transparent bg-clip-text bg-gradient-to-r from-secondary to-primary">TETRIS</span></h1>
          </div>

          <div className="w-full space-y-20 relative flex flex-col items-stretch px-4">
            <div className="space-y-10">
              <div className="space-y-5">
                <label className="text-[11px] font-black text-zinc-500 uppercase tracking-[0.6em] ml-1 block text-center">User Access Token</label>
                <input 
                  type="text" 
                  value={userName} 
                  onChange={(e) => setUserName(e.target.value)} 
                  placeholder="이름을 입력하세요" 
                  className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-6 text-2xl font-black focus:border-primary/50 outline-none transition-all placeholder:text-zinc-800 text-white uppercase tracking-widest text-center shadow-lg" 
                  onKeyDown={(e) => e.key === 'Enter' && handleStartGame()} 
                />
              </div>
              <button 
                onClick={handleStartGame} 
                className="w-full py-7 bg-primary hover:bg-primary-hover text-black font-black rounded-[2.5rem] transition-all active:scale-95 shadow-[0_0_50px_rgba(0,183,255,0.4)] text-3xl tracking-tighter"
              >
                GAME START
              </button>
            </div>

            {/* Main Screen Leaderboard - Fully Transparent List */}
            <div className="pt-16 border-t border-white/5">
              <h3 className="text-[11px] font-black text-zinc-600 uppercase tracking-[0.5em] mb-12 text-center">Hall of Fame Results</h3>
              <div className="space-y-0 text-white">
                {leaderboard.length > 0 ? leaderboard.map((record, index) => (
                  <div key={index} className="flex items-center justify-between py-8 px-2 border-b border-white/5 last:border-0 group transition-all">
                    <div className="flex items-center gap-10">
                      <span className={`text-5xl font-black italic tracking-tighter ${index === 0 ? 'text-yellow-400' : index === 1 ? 'text-zinc-300' : 'text-orange-500 opacity-80'}`}>
                        0{index + 1}
                      </span>
                      <span className="font-black text-3xl tracking-tighter group-hover:text-primary transition-colors">{record.name}</span>
                    </div>
                    <div className="text-right">
                      <span className="text-primary font-mono text-4xl font-black block leading-none">{record.finishTime}</span>
                      <span className="text-[10px] text-zinc-700 font-black uppercase tracking-[0.2em] mt-2 block">Records Hall</span>
                    </div>
                  </div>
                )) : (
                  <p className="text-zinc-600 text-sm text-center italic py-20 uppercase tracking-widest opacity-50 font-black">Syncing Hall of Fame Records...</p>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-col items-center gap-3 opacity-60 text-center">
            <div className="text-[12px] leading-relaxed font-semibold text-zinc-400">
              <p>과목명: AI코딩을 활용한 창의적 앱개발 | 학과: 신소재공학과</p>
              <p className="font-bold tracking-[0.2em] uppercase">이름: 노현우</p>
            </div>
          </div>
        </div>
      )}

      {gameState !== 'START' && (
        <div className="flex flex-col items-center animate-in fade-in slide-in-from-bottom-8 duration-700">
          <div className="flex justify-between items-end w-full max-w-4xl mb-4 px-2">
            <h1 className="text-4xl font-black tracking-tighter drop-shadow-[0_0_15px_rgba(0,242,255,0.5)]">RHO <span className="text-secondary">TETRIS</span></h1>
            <div className="flex items-center gap-3 bg-white/5 backdrop-blur-md border border-white/10 px-6 py-2 rounded-full">
              <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Time</span>
              <span className="text-2xl font-mono font-bold text-primary">{formatTime(playTime)}</span>
            </div>
          </div>

          <div className="flex flex-col md:flex-row items-start gap-8 relative z-10 w-full max-w-5xl justify-center flex-wrap">
            <div className="flex flex-col gap-4 w-full md:w-56 order-2 md:order-1">
              <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl p-4 shadow-2xl relative overflow-hidden group">
                <div className="absolute top-0 left-0 w-1 h-full bg-primary opacity-50"></div>
                <p className="text-[10px] uppercase tracking-widest text-zinc-500 mb-0.5 font-black">Active Player</p>
                <p className="text-lg font-black text-white truncate">{userName}</p>
              </div>

              {/* In-Game Leaderboard */}
              <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl p-4 shadow-2xl">
                <p className="text-[10px] uppercase tracking-widest text-zinc-500 mb-2 font-black underline decoration-primary underline-offset-4">Hall of Fame</p>
                <div className="space-y-2">
                  {leaderboard.length > 0 ? leaderboard.map((record, index) => (
                    <div key={index} className="flex items-center justify-between border-b border-white/5 pb-1 last:border-0 group">
                      <div className="flex items-center gap-2">
                        <span className={`text-xs font-black ${index === 0 ? 'text-yellow-400' : index === 1 ? 'text-zinc-300' : 'text-orange-400'}`}>{index + 1}</span>
                        <span className="text-[11px] font-bold text-white/70 truncate max-w-[80px] group-hover:text-white transition-colors">{record.name}</span>
                      </div>
                      <span className="text-[10px] font-mono font-black text-primary">{record.finishTime}</span>
                    </div>
                  )) : (
                    <p className="text-[9px] text-zinc-600 italic">Connecting...</p>
                  )}
                </div>
              </div>

              <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl p-4 shadow-2xl">
                <p className="text-[10px] uppercase tracking-widest text-zinc-500 mb-0.5 font-black">Mission Progress</p>
                <div className="flex items-center justify-between border-b border-white/5 pb-1 mb-1">
                  <p className="text-2xl font-mono font-black text-accent">{lineCount}</p>
                  <p className="text-[10px] text-zinc-600 font-black">/ 3 Lines</p>
                </div>
                <div className="w-full h-1.5 bg-black/40 rounded-full overflow-hidden">
                  <div className="h-full bg-accent transition-all duration-500 shadow-[0_0_10px_rgba(255,0,102,0.5)]" style={{ width: `${(lineCount / 3) * 100}%` }} />
                </div>
              </div>

              <button onClick={() => setIsPaused(true)} disabled={gameState !== 'PLAYING' || isPaused} className={`p-4 rounded-2xl border flex items-center justify-center gap-2 font-black transition-all active:scale-95 ${gameState === 'PLAYING' && !isPaused ? 'bg-zinc-800/80 border-zinc-700 hover:bg-zinc-700 hover:border-white/20 text-white' : 'bg-zinc-900 border-zinc-800 text-zinc-600 cursor-not-allowed'}`}>
                <div className="flex gap-1.5"><div className="w-1.5 h-4 bg-current rounded-full" /><div className="w-1.5 h-4 bg-current rounded-full" /></div>
                <span className="text-sm tracking-widest text-[11px]">PAUSE</span>
              </button>
            </div>

            <div className="relative group order-1 md:order-2">
              <div className="absolute -inset-1 bg-gradient-to-r from-primary via-secondary to-accent rounded-lg blur opacity-20 group-hover:opacity-40 transition duration-1000"></div>
              <canvas ref={canvasRef} width={COLS * BLOCK_SIZE} height={ROWS * BLOCK_SIZE} className="relative bg-black rounded-lg border-2 border-white/10 shadow-[0_0_50px_rgba(0,0,0,0.5)]" />
              {gameState === 'GAMEOVER' && (
                <div className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center rounded-lg backdrop-blur-sm z-30">
                  <h2 className="text-4xl font-black text-red-500 mb-4 tracking-tighter">GAME OVER</h2>
                  <div className="space-y-1 text-center mb-6"><p className="text-white font-bold">Final Score: {score}</p><p className="text-zinc-400 text-sm">Play Time: {formatTime(playTime)}</p></div>
                  <button onClick={() => setGameState('START')} className="px-8 py-3 bg-red-600 hover:bg-red-500 text-white font-bold rounded-full transition-transform active:scale-95 shadow-lg shadow-red-900/40">BACK TO MENU</button>
                </div>
              )}
              {gameState === 'CLEAR' && (
                <div className="absolute inset-0 bg-black/90 flex flex-col items-center justify-center rounded-lg backdrop-blur-md z-30 border-2 border-green-500/30 p-8 overflow-y-auto">
                  <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-green-500/10 blur-[80px] rounded-full -z-10"></div>
                  <h2 className="text-5xl font-black text-green-400 mb-2 tracking-tighter drop-shadow-[0_0_15px_rgba(74,222,128,0.5)]">GAME CLEAR!</h2>
                  <p className="text-white/70 text-sm font-black mb-8 italic tracking-widest">RANKING UPDATED IN HALL OF FAME</p>
                  
                  <div className="flex flex-col items-center gap-4 mb-8 w-full max-w-[280px]">
                    <div className="w-full p-4 bg-white/5 rounded-2xl text-center border border-white/10 shadow-lg">
                      <p className="text-[10px] text-zinc-500 uppercase tracking-[0.3em] mb-1 font-black">My Final Time</p>
                      <p className="text-4xl font-mono font-black text-accent drop-shadow-[0_0_10px_rgba(255,0,102,0.3)]">{formatTime(playTime)}</p>
                    </div>
                  </div>

                  {/* Leaderboard Section */}
                  <div className="w-full max-w-[320px] mb-8 animate-in fade-in slide-in-from-top-4 duration-1000 delay-500">
                    <h3 className="text-xs font-black text-primary uppercase tracking-[0.2em] mb-4 text-center border-b border-primary/20 pb-2 italic">Hall of Fame</h3>
                    <div className="space-y-2">
                      {leaderboard.length > 0 ? leaderboard.map((record, index) => (
                        <div key={index} className={`flex items-center justify-between p-3 rounded-lg border ${index === 0 ? 'bg-primary/10 border-primary/30' : 'bg-white/5 border-white/10'}`}>
                          <div className="flex items-center gap-3 overflow-hidden">
                            <span className={`text-lg font-black w-5 flex-shrink-0 ${index === 0 ? 'text-yellow-400' : index === 1 ? 'text-zinc-300' : 'text-orange-400'}`}>{index + 1}</span>
                            <span className="font-bold text-sm text-white/90 truncate">{record.name}</span>
                          </div>
                          <span className="font-mono font-black text-primary text-sm flex-shrink-0 ml-4">{record.finishTime}</span>
                        </div>
                      )) : (
                        <p className="text-center text-zinc-500 text-xs py-4">🏆 No records yet...</p>
                      )}
                    </div>
                  </div>

                  <button 
                    onClick={() => setGameState('START')}
                    className="w-full max-w-[320px] py-4 bg-green-600 hover:bg-green-500 text-white font-black rounded-xl transition-all active:scale-95 shadow-lg shadow-green-900/40 uppercase tracking-widest"
                  >
                    Play Again
                  </button>
                </div>
              )}
              {isPaused && gameState === 'PLAYING' && (
                <div className="absolute inset-0 bg-black/60 flex flex-col items-center justify-center rounded-lg backdrop-blur-sm z-30">
                  <h2 className="text-4xl font-black text-yellow-500 mb-6 tracking-tighter">일시정지</h2>
                  <div className="flex flex-col gap-3 w-full max-w-[200px]">
                    <div className="flex gap-2">
                      <button onClick={() => setIsPaused(false)} className="flex-1 py-3 bg-yellow-600 hover:bg-yellow-500 text-white font-bold rounded-xl transition-transform active:scale-95 shadow-lg shadow-yellow-900/40 text-sm">이어하기</button>
                      <button onClick={() => setGameState('START')} className="flex-1 py-3 bg-red-600/80 hover:bg-red-500 text-white font-bold rounded-xl transition-transform active:scale-95 shadow-lg shadow-red-900/20 text-sm border border-red-500/30">다시 시작</button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="flex flex-col gap-4 w-full md:w-48 order-3">
              <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl p-6 shadow-2xl">
                <p className="text-xs uppercase tracking-widest text-zinc-400 mb-4">Next Piece</p>
                <div className="flex items-center justify-center h-20">{nextPiece && <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${nextPiece.shape[0].length}, 20px)`, gridTemplateRows: `repeat(${nextPiece.shape.length}, 20px)` }}>{nextPiece.shape.flat().map((val, i) => <div key={i} style={{ backgroundColor: val ? nextPiece.color : 'transparent', boxShadow: val ? `0 0 10px ${nextPiece.color}` : 'none' }} className="w-5 h-5 rounded-sm" />)}</div>}</div>
              </div>
              <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl p-6 shadow-2xl">
                <p className="text-xs uppercase tracking-widest text-zinc-400 mb-4">Goal</p>
                <div className="space-y-1"><p className="text-[10px] text-zinc-500 font-bold">CLEAR 3 LINES</p><div className="h-1.5 w-full bg-zinc-800 rounded-full overflow-hidden"><div className="h-full bg-accent transition-all duration-500" style={{ width: `${Math.min((lineCount / 3) * 100, 100)}%` }}></div></div></div>
              </div>
              <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl p-6 shadow-2xl">
                <p className="text-xs uppercase tracking-widest text-zinc-400 mb-4">Controls</p>
                <div className="text-[10px] space-y-2 opacity-60 font-medium">
                  <div className="flex justify-between"><span>MOVE</span> <span className="text-white">← →</span></div>
                  <div className="flex justify-between"><span>ROTATE</span> <span className="text-white">↑</span></div>
                  <div className="flex justify-between"><span>SOFT DROP</span> <span className="text-white">↓</span></div>
                  <div className="flex justify-between"><span>HARD DROP</span> <span className="text-white">SPACE</span></div>
                  <div className="flex justify-between"><span>PAUSE</span> <span className="text-white">P</span></div>
                </div>
              </div>
            </div>
          </div>
          <footer className="mt-12 opacity-40 text-[10px] font-medium tracking-wide text-zinc-500 space-y-1 text-center">
            <p>과목명: AI코딩을 활용한 창의적 앱개발 | 학과: 신소재공학과 | 이름: 노현우</p>
            <p>ENGINEERED BY <span className="text-zinc-300">ANTIGRAVITY</span></p>
          </footer>
        </div>
      )}
    </div>
  );
}
