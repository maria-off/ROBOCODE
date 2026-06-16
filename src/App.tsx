import { useState, useEffect, useMemo } from 'react';
import { playSound } from './sound';
import { transpilePythonToJS, highlightCode } from './transpiler';
import { 
  LEVELS, 
  ACHIEVEMENT_DEFINITIONS, 
  BOT_PLAYERS_INITIAL, 
  getWeeklyChallenge 
} from './levels';
import { RobotState, SimAction, Achievement } from './types';

export default function App() {
  const [currentLevelIdx, setCurrentLevelIdx] = useState<number>(0);
  const [isWeeklySelected, setIsWeeklySelected] = useState<boolean>(false);
  const [language, setLanguage] = useState<'js' | 'py'>('js');
  const [code, setCode] = useState<string>(LEVELS[0].defaultCodeJS);
  
  // Simulation states
  const [robotState, setRobotState] = useState<RobotState>({ x: 1, y: 2, dir: 0 });
  const [runningActions, setRunningActions] = useState<SimAction[]>([]);
  const [currentActionIdx, setCurrentActionIdx] = useState<number>(-1);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [simulationSpeed, setSimulationSpeed] = useState<number>(500); 
  const [collectedCoins, setCollectedCoins] = useState<string[]>([]); 
  const [gameLogs, setGameLogs] = useState<string[]>(['[SISTEMA] CodeBot carregado com sucesso no modo offline!']);
  const [simulationStatus, setSimulationStatus] = useState<'idle' | 'running' | 'success' | 'crash' | 'error'>('idle');
  
  // Player Progress
  const [score, setScore] = useState<number>(() => {
    const s = localStorage.getItem('codebot_score');
    return s ? parseInt(s, 10) : 0;
  });
  const [solvedLevels, setSolvedLevels] = useState<string[]>(() => {
    const s = localStorage.getItem('codebot_solved');
    return s ? JSON.parse(s) : [];
  });
  const [unlockedAchievements, setUnlockedAchievements] = useState<Achievement[]>(() => {
    const a = localStorage.getItem('codebot_achievements');
    return a ? JSON.parse(a) : [];
  });
  const [playerUsername, setPlayerUsername] = useState<string>(() => {
    const u = localStorage.getItem('codebot_username');
    return u || 'Você (Piloto)';
  });
  
  const [soundsEnabled, setSoundsEnabled] = useState<boolean>(true);
  const [showHintModal, setShowHintModal] = useState<boolean>(false);

  // Weekly challenge setup
  const weeklyChallenge = useMemo(() => {
    return getWeeklyChallenge(new Date());
  }, []);

  // Active level data
  const activeLevelData = useMemo(() => {
    if (isWeeklySelected) return weeklyChallenge;
    return LEVELS[currentLevelIdx];
  }, [isWeeklySelected, currentLevelIdx, weeklyChallenge]);

  // Logging utility
  const addConsoleLog = (text: string) => {
    const time = new Date().toLocaleTimeString('pt-BR', { hour12: false });
    setGameLogs(prev => [`[${time}] ${text}`, ...prev.slice(0, 40)]);
  };

  const resetSimulation = () => {
    setIsPlaying(false);
    setRobotState({ 
      x: activeLevelData.startPos.x, 
      y: activeLevelData.startPos.y, 
      dir: activeLevelData.startPos.dir 
    });
    setRunningActions([]);
    setCurrentActionIdx(-1);
    setCollectedCoins([]);
    setSimulationStatus('idle');
  };

  // Sync default code when level or language changes
  useEffect(() => {
    const defaultCode = language === 'js' ? activeLevelData.defaultCodeJS : activeLevelData.defaultCodePY;
    setCode(defaultCode);
    resetSimulation();
    addConsoleLog(`[Fase] Carregada: ${activeLevelData.name}. Escreva seu código e clique em Executar.`);
  }, [currentLevelIdx, isWeeklySelected, language, activeLevelData]);

  // Compiled / Simulation runner sandbox
  const handleCompileAndRun = () => {
    playSound('click', soundsEnabled);
    resetSimulation();
    
    let cleanJS = code;
    if (language === 'py') {
      cleanJS = transpilePythonToJS(code);
      addConsoleLog(`[Compilador] Transpilando código Python para JS Sandbox...`);
    }

    let px = activeLevelData.startPos.x;
    let py = activeLevelData.startPos.y;
    let pdir = activeLevelData.startPos.dir; 
    const coinsInLevel = [...activeLevelData.coins];
    const simCoinsCollected: string[] = [];
    const actions: SimAction[] = [];
    let errorOccurred: string | null = null;
    let crashOccurred = false;
    let successOccurred = false;

    // Direction arrays
    const dx = [1, 0, -1, 0];
    const dy = [0, 1, 0, -1];

    const checkWall = (cx: number, cy: number) => {
      if (cx < 0 || cx >= activeLevelData.gridSize.c || cy < 0 || cy >= activeLevelData.gridSize.r) return true;
      return activeLevelData.walls.some(w => w.x === cx && w.y === cy);
    };

    const sandboxRobot = {
      moveForward: () => {
        if (crashOccurred || successOccurred) return;
        
        const nextX = px + dx[pdir];
        const nextY = py + dy[pdir];

        if (checkWall(nextX, nextY)) {
          crashOccurred = true;
          actions.push({
            type: 'crash',
            x: px, y: py, dir: pdir,
            targetX: nextX, targetY: nextY,
            message: 'Colisão com parede estrutural em (' + nextX + ',' + nextY + ')!'
          });
          return;
        }

        px = nextX;
        py = nextY;

        const coinIdx = coinsInLevel.findIndex(c => c.x === px && c.y === py);
        let compCoinId: string | null = null;
        if (coinIdx !== -1) {
          const coin = coinsInLevel[coinIdx];
          compCoinId = `${coin.x},${coin.y}`;
          simCoinsCollected.push(compCoinId);
          coinsInLevel.splice(coinIdx, 1);
        }

        actions.push({
          type: 'move',
          x: px, y: py, dir: pdir,
          coinCollected: compCoinId
        });

        if (px === activeLevelData.goalPos.x && py === activeLevelData.goalPos.y) {
          successOccurred = true;
          actions.push({ type: 'win', x: px, y: py, dir: pdir });
        }
      },

      turnRight: () => {
        if (crashOccurred || successOccurred) return;
        pdir = (pdir + 1) % 4;
        actions.push({ type: 'turn', x: px, y: py, dir: pdir });
      },

      turnLeft: () => {
        if (crashOccurred || successOccurred) return;
        pdir = (pdir + 3) % 4;
        actions.push({ type: 'turn', x: px, y: py, dir: pdir });
      },

      isPathClear: () => {
        const nx = px + dx[pdir];
        const ny = py + dy[pdir];
        return !checkWall(nx, ny);
      },

      isPathRightClear: () => {
        const rdir = (pdir + 1) % 4;
        const nx = px + dx[rdir];
        const ny = py + dy[rdir];
        return !checkWall(nx, ny);
      },

      isPathLeftClear: () => {
        const ldir = (pdir + 3) % 4;
        const nx = px + dx[ldir];
        const ny = py + dy[ldir];
        return !checkWall(nx, ny);
      },

      hasCoin: () => {
        return coinsInLevel.some(c => c.x === px && c.y === py);
      },

      hasReachedGoal: () => {
        return px === activeLevelData.goalPos.x && py === activeLevelData.goalPos.y;
      }
    };

    try {
      // Execute the user script in a safe evaluation container
      const runner = new Function('robot', `
        try {
          with (robot) {
            ${cleanJS}
          }
        } catch (e) {
          throw e;
        }
      `);

      let loopGuard = 0;
      const originalMove = sandboxRobot.moveForward;
      const originalTurnR = sandboxRobot.turnRight;
      const originalTurnL = sandboxRobot.turnLeft;

      const incrementGuard = () => {
        loopGuard++;
        if (loopGuard > 150) {
          throw new Error("Loop Infinito Detectado! O robô superaqueceu após 150 instruções constantes.");
        }
      };

      sandboxRobot.moveForward = () => { incrementGuard(); originalMove(); };
      sandboxRobot.turnRight = () => { incrementGuard(); originalTurnR(); };
      sandboxRobot.turnLeft = () => { incrementGuard(); originalTurnL(); };

      runner(sandboxRobot);
    } catch (e: unknown) {
      if (e instanceof Error) {
        errorOccurred = e.message;
      } else {
        errorOccurred = String(e);
      }
    }

    if (errorOccurred) {
      addConsoleLog(`[Erro de Código] ⚠️ ${errorOccurred}`);
      setSimulationStatus('error');
      return;
    }

    if (actions.length === 0) {
      addConsoleLog(`[Aviso] O código rodou, mas o robô não executou nenhuma ação física.`);
      setSimulationStatus('idle');
      return;
    }

    setRunningActions(actions);
    setCurrentActionIdx(0);
    setIsPlaying(true);
    setSimulationStatus('running');
    addConsoleLog(`[Motor] Compilação OK! Iniciando simulação de ${actions.length} movimentos...`);
  };

  // Playback timer effects
  useEffect(() => {
    if (!isPlaying || currentActionIdx < 0 || currentActionIdx >= runningActions.length) {
      if (isPlaying) setIsPlaying(false);
      return;
    }

    const timer = setTimeout(() => {
      const act = runningActions[currentActionIdx];
      
      if (act.type === 'move') {
        playSound('move', soundsEnabled);
        setRobotState({ x: act.x, y: act.y, dir: act.dir });
        if (act.coinCollected) {
          playSound('coin', soundsEnabled);
          setCollectedCoins(prev => [...prev, act.coinCollected as string]);
          addConsoleLog(`🪙 Moeda dourada capturada em (${act.x}, ${act.y})! (+100 pts)`);
        }
      } else if (act.type === 'turn') {
        playSound('move', soundsEnabled);
        setRobotState({ x: act.x, y: act.y, dir: act.dir });
      } else if (act.type === 'crash') {
        playSound('crash', soundsEnabled);
        setSimulationStatus('crash');
        setIsPlaying(false);
        addConsoleLog(`💥 COLISÃO! O robô bateu na parede em (${act.x}, ${act.y}). Melhore sua lógica!`);
      } else if (act.type === 'win') {
        playSound('success', soundsEnabled);
        setSimulationStatus('success');
        setIsPlaying(false);
        addConsoleLog(`🎉 VITÓRIA! O robô chegou à bandeira final em (${act.x}, ${act.y})!`);
        handleLevelCompleted();
      }

      setCurrentActionIdx(prev => prev + 1);
    }, simulationSpeed);

    return () => clearTimeout(timer);
  }, [isPlaying, currentActionIdx, runningActions, simulationSpeed, soundsEnabled]);

  // Progression & Score handler
  const handleLevelCompleted = () => {
    const linesUsed = code.split('\n').filter(l => l.trim() !== '').length;
    const targetLines = activeLevelData.targetLines;
    
    let earnedScore = 500; 
    const coinPoints = collectedCoins.length * 100; 
    earnedScore += coinPoints;

    let efficientBonus = false;
    if (linesUsed <= targetLines) {
      earnedScore += 200; 
      efficientBonus = true;
    }

    const newSolved = [...solvedLevels];
    if (!newSolved.includes(activeLevelData.id)) {
      newSolved.push(activeLevelData.id);
      setSolvedLevels(newSolved);
      localStorage.setItem('codebot_solved', JSON.stringify(newSolved));
    }

    const currentTotalScore = score + earnedScore;
    setScore(currentTotalScore);
    localStorage.setItem('codebot_score', currentTotalScore.toString());

    addConsoleLog(`[Fim de Fase] Pontuação obtida: +${earnedScore} pts (Base: 500, Moedas: ${coinPoints}${efficientBonus ? ', Linhas Eficientes: 200' : ''})`);

    const newAchievements = [...unlockedAchievements];
    const checkUnlock = (id: string) => {
      if (!newAchievements.some(a => a.id === id)) {
        const def = ACHIEVEMENT_DEFINITIONS.find(a => a.id === id);
        if (def) {
          const completedDef = { ...def, date: new Date().toLocaleDateString('pt-BR') };
          newAchievements.push(completedDef);
          addConsoleLog(`🏆 CONQUISTA DESTRANCADA: "${def.title}"! +${def.points} XP de Ranking!`);
          
          setScore(prev => {
            const updated = prev + def.points;
            localStorage.setItem('codebot_score', updated.toString());
            return updated;
          });
          playSound('success', soundsEnabled);
        }
      }
    };

    checkUnlock('first_step');

    if (code.includes('for ') || code.includes('for(')) {
      checkUnlock('mestre_loop');
    }
    if (code.includes('if ') || code.includes('if(')) {
      checkUnlock('pensamento_logico');
    }
    if (collectedCoins.length === activeLevelData.coins.length && activeLevelData.coins.length > 0) {
      checkUnlock('ouro_puro');
    }
    if (efficientBonus) {
      checkUnlock('codigo_eficiente');
    }
    if (activeLevelData.difficulty === 'Difícil') {
      checkUnlock('sobrevivente');
    }
    if (language === 'py') {
      checkUnlock('poliglota');
    }
    if (isWeeklySelected) {
      checkUnlock('desbravador_semanal');
    }

    setUnlockedAchievements(newAchievements);
    localStorage.setItem('codebot_achievements', JSON.stringify(newAchievements));
  };

  const handleFullResetData = () => {
    if (confirm("Deseja realmente apagar todo o seu progresso de pontuação, fases salvas e conquistas?")) {
      localStorage.clear();
      setScore(0);
      setSolvedLevels([]);
      setUnlockedAchievements([]);
      setPlayerUsername('Você (Piloto)');
      resetSimulation();
      addConsoleLog("[SISTEMA] Todos os registros locais foram limpos!");
    }
  };

  const leaderboardData = useMemo(() => {
    const players = [...BOT_PLAYERS_INITIAL];
    players.push({ 
      name: `${playerUsername} (Você)`, 
      score: score, 
      level: score > 3500 ? 'Pro' : score > 2000 ? 'Expert' : score > 1000 ? 'Senior' : 'Iniciante' 
    });
    return players.sort((a, b) => b.score - a.score);
  }, [score, playerUsername]);

  const insertSnippet = (snippet: string) => {
    setCode(prev => {
      const startStr = prev.trim() ? prev + '\n' : '';
      return startStr + snippet;
    });
    playSound('click', soundsEnabled);
  };

  return (
    <div className="flex flex-col min-h-screen bg-[#0A0A0B] text-slate-200 font-sans pb-4">
      {/* HEADER BAR */}
      <header className="bg-[#121216] border-b border-white/10 h-16 sticky top-0 z-50 flex items-center justify-between px-6 shadow-md shadow-black/50">
        <div className="flex items-center gap-6">
          <h1 className="text-2xl font-black tracking-tighter text-[#00FF7F] uppercase flex items-center gap-2 select-none">
            Robot.Script <span className="text-[10px] bg-white/5 text-slate-400 px-2.5 py-1 rounded border border-white/10 font-mono tracking-widest uppercase font-bold">Stable Standalone</span>
          </h1>
          <nav className="hidden md:flex gap-4 text-[10px] font-black uppercase tracking-widest text-slate-500">
            <span className="text-[#00FF7F] border-b-2 border-[#00FF7F] pb-1 cursor-pointer">ACADEMY</span>
            <span className="text-slate-500 hover:text-white cursor-pointer transition-colors">ARENA</span>
            <span className="text-slate-500 hover:text-white cursor-pointer transition-colors">DOCS</span>
          </nav>
        </div>

        <div className="flex items-center gap-6 text-sm">
          {/* XP Score */}
          <div className="flex flex-col items-end">
            <span className="text-[9px] uppercase opacity-40 font-black tracking-[0.15em] text-slate-300">PONTUAÇÃO</span>
            <span className="text-sm font-mono font-bold text-white whitespace-nowrap">{score} <span className="text-[10px] uppercase text-[#00FF7F] font-mono leading-none">XP</span></span>
          </div>

          {/* Achievements */}
          <div className="flex flex-col items-end">
            <span className="text-[9px] uppercase opacity-40 font-black tracking-[0.15em] text-slate-300">CONQUISTAS</span>
            <span className="text-sm font-mono font-bold text-white">{unlockedAchievements.length} / 8</span>
          </div>

          {/* Standalone state status */}
          <div className="hidden sm:flex flex-col items-end">
            <span className="text-[9px] uppercase opacity-40 font-black tracking-[0.15em] text-slate-300">STATUS</span>
            <div className="flex items-center gap-1.5 text-xs text-[#00FF7F] font-mono uppercase font-black tracking-widest">
              <span className="w-2 h-2 bg-[#00FF7F] rounded-full animate-ping"></span>
              <span>ONLINE READY</span>
            </div>
          </div>

          {/* Sound Controls */}
          <button 
            onClick={() => setSoundsEnabled(!soundsEnabled)}
            className={`p-2 rounded border transition-all ${soundsEnabled ? 'bg-white/5 border-white/10 text-white hover:bg-white/10' : 'bg-transparent border-white/5 text-slate-600 hover:text-slate-400'}`}
            title={soundsEnabled ? 'Desativar Sons' : 'Ativar Sons'}
          >
            {soundsEnabled ? '🔊' : '🔇'}
          </button>
        </div>
      </header>

      {/* CORE LAYOUT */}
      <main className="max-w-7xl mx-auto px-4 md:px-6 mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 flex-1 w-full">
        
        {/* COLUMN LEFT: GRID & DIRECTORIES */}
        <section className="lg:col-span-5 flex flex-col gap-6">
          
          {/* Cell Matrix Grid */}
          <div className="bg-[#121216] border border-white/10 rounded-lg p-6 flex flex-col shadow-xl">
            {/* Map metadata */}
            <div className="flex justify-between items-center mb-4">
              <span className="text-[10px] uppercase font-black text-slate-500 tracking-[0.15em] font-mono">
                POS: [{robotState.x.toString().padStart(2, '0')}, {robotState.y.toString().padStart(2, '0')}]
              </span>
              <span className={`text-[9px] px-2.5 py-0.5 rounded font-black uppercase tracking-widest ${
                activeLevelData.difficulty === 'Fácil' ? 'bg-[#00FF7F]/10 text-[#00FF7F] border border-[#00FF7F]/20' :
                activeLevelData.difficulty === 'Médio' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' :
                'bg-[#FF0055]/10 text-[#FF0055] border border-[#FF0055]/20'
              }`}>
                {activeLevelData.difficulty}
              </span>
            </div>

            <div className="mb-4">
              <h3 className="text-xl font-black tracking-tight text-white uppercase">{activeLevelData.name}</h3>
              <p className="text-[11px] text-slate-400 mt-1">{activeLevelData.description}</p>
            </div>

            {/* Simulated Grid stage */}
            <div className="bg-[#0A0A0B] border border-white/5 rounded p-4 my-2 flex items-center justify-center min-h-[300px] shadow-inner">
              <div 
                className="grid gap-1 relative"
                style={{
                  gridTemplateColumns: `repeat(${activeLevelData.gridSize.c}, minmax(0, 1fr))`,
                  width: 'min(100%, 340px)',
                }}
              >
                {Array.from({ length: activeLevelData.gridSize.r }).map((_, rIdx) => {
                  return Array.from({ length: activeLevelData.gridSize.c }).map((__, cIdx) => {
                    const isWall = activeLevelData.walls.some(w => w.x === cIdx && w.y === rIdx);
                    const isGoal = activeLevelData.goalPos.x === cIdx && activeLevelData.goalPos.y === rIdx;
                    const isStart = activeLevelData.startPos.x === cIdx && activeLevelData.startPos.y === rIdx;
                    
                    const isRobotInCell = robotState.x === cIdx && robotState.y === rIdx;
                    const isCoinCollected = collectedCoins.includes(`${cIdx},${rIdx}`);
                    const isCoinAndVisible = activeLevelData.coins.some(c => c.x === cIdx && c.y === rIdx) && !isCoinCollected;

                    return (
                      <div 
                        key={`${rIdx}-${cIdx}`}
                        className={`rounded-sm flex items-center justify-center relative transition-all duration-300 aspect-square ${
                          isWall 
                            ? 'bg-[#121216] border border-white/10 text-slate-700' 
                            : isGoal 
                            ? 'bg-[#FF0055]/10 border border-[#FF0055]'
                            : isStart
                            ? 'bg-blue-500/10 border border-blue-500/30'
                            : 'bg-white/5 border border-white/5'
                        }`}
                      >
                        {/* Coin overlay */}
                        {isCoinAndVisible && (
                          <div className="coin-anim w-3.5 h-3.5 bg-amber-400 rounded-full shadow-[0_0_8px_rgba(251,191,36,0.8)] border border-amber-300 flex items-center justify-center text-[9px] text-black font-bold font-mono">
                            $
                          </div>
                        )}

                        {/* Goal Flag */}
                        {isGoal && !isRobotInCell && (
                          <span className="text-[10px] font-black text-[#FF0055]">GOAL</span>
                        )}

                        {/* Animated Hardware Robot */}
                        {isRobotInCell && (
                          <div className="absolute inset-0 bg-[#00FF7F]/20 border border-[#00FF7F] flex items-center justify-center rounded-sm">
                            <div 
                              className="w-6 h-6 flex items-center justify-center transition-transform duration-300"
                              style={{ transform: `rotate(${robotState.dir * 90}deg)` }}
                            >
                              <div className="w-3.5 h-3.5 bg-[#00FF7F] rounded-full shadow-[0_0_12px_#00FF7F] flex items-center justify-center">
                                <span className="text-[7px] text-black font-black select-none leading-none -mt-0.5">▲</span>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  });
                })}
              </div>
            </div>

            {/* Sandbox playback engine controllers */}
            <div className="bg-[#0F0F12] border border-white/5 rounded p-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex gap-2">
                <button 
                  onClick={handleCompileAndRun}
                  disabled={isPlaying}
                  className="px-4 py-2 bg-[#00FF7F] hover:bg-[#00e06d] disabled:opacity-40 text-black text-xs font-black uppercase tracking-widest rounded transition-all shadow-[0_0_20px_rgba(0,255,127,0.3)] hover:scale-105"
                >
                  ⚡ Executar
                </button>
                <button 
                  onClick={resetSimulation}
                  className="px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/10 text-xs text-white font-black uppercase tracking-widest rounded transition-all"
                >
                  🔄 Resetar
                </button>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-[10px] uppercase font-black text-slate-500 tracking-wider">Velocidade:</span>
                <select 
                  value={simulationSpeed}
                  onChange={(e) => setSimulationSpeed(Number(e.target.value))}
                  className="bg-[#0A0A0B] text-slate-300 border border-white/10 rounded py-1 px-2 text-[10px] font-mono focus:outline-none"
                >
                  <option value={800}>LENTA (0.8s)</option>
                  <option value={500}>NORMAL (0.5s)</option>
                  <option value={250}>RÁPIDA (0.25s)</option>
                  <option value={100}>FOGUETE (0.1s)</option>
                </select>
              </div>
            </div>
          </div>

          {/* Level Manager Directory */}
          <div className="bg-[#121216] border border-white/10 rounded-lg p-6 shadow-xl">
            <h3 className="text-[10px] uppercase font-black text-slate-500 tracking-[0.2em] mb-4">
              🗺️ Jornada de Aprendizado
            </h3>

            <div className="space-y-4">
              {/* Dynamic weekly challenge button */}
              <div 
                onClick={() => {
                  setIsWeeklySelected(true);
                  playSound('click', soundsEnabled);
                }}
                className={`p-4 rounded border duration-200 cursor-pointer transition-all ${
                  isWeeklySelected 
                    ? 'border-purple-500 bg-gradient-to-br from-purple-950/30 to-transparent shadow-[0_0_15px_rgba(168,85,247,0.15)]' 
                    : 'border-white/10 border-dashed bg-gradient-to-br from-purple-950/10 to-transparent hover:border-purple-500/40 text-slate-300'
                }`}
              >
                <div className="flex justify-between items-start mb-1">
                  <p className={`text-xs font-bold ${isWeeklySelected ? 'text-purple-300' : 'text-purple-400'} italic`}>
                    📅 Desafio Semanal Especial
                  </p>
                  {solvedLevels.includes(weeklyChallenge.id) && (
                    <span className="text-[8px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400 font-mono font-bold uppercase tracking-wider">✓ Concluído</span>
                  )}
                </div>
                <p className="text-[10px] opacity-60 leading-relaxed mb-3">Dificuldade dinâmica baseada no relógio interno!</p>
                <div className="flex justify-between items-center text-[9px]">
                  <span className="font-mono opacity-40 uppercase">Mapa de Desafio Rotativo</span>
                  <span className="font-bold text-white uppercase tracking-widest">{isWeeklySelected ? 'Ativo ●' : 'Jogar ➔'}</span>
                </div>
              </div>

              {/* Levels Grouped by Difficulties */}
              {(['Fácil', 'Médio', 'Difícil'] as const).map(diff => (
                <div key={diff} className="space-y-2">
                  <div className="text-[9px] font-black uppercase tracking-[0.15em] text-slate-500 px-1">Nível {diff}</div>
                  
                  <div className="grid grid-cols-1 gap-1.5 align-stretch">
                    {LEVELS.filter(l => l.difficulty === diff).map((levelData) => {
                      const mainIdx = LEVELS.findIndex(l => l.id === levelData.id);
                      const isSelected = !isWeeklySelected && currentLevelIdx === mainIdx;

                      return (
                        <button
                          key={levelData.id}
                          onClick={() => {
                            setIsWeeklySelected(false);
                            setCurrentLevelIdx(mainIdx);
                            playSound('click', soundsEnabled);
                          }}
                          className={`w-full text-left p-3 rounded border font-bold text-xs cursor-pointer transition-all flex justify-between items-center ${
                            isSelected 
                              ? 'bg-white/10 border-[#00FF7F] text-[#00FF7F]' 
                              : 'bg-white/5 border-white/5 hover:border-white/10 text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <span className={`w-1.5 h-1.5 rounded-full ${
                              diff === 'Fácil' ? 'bg-[#00FF7F]' :
                              diff === 'Médio' ? 'bg-amber-400' : 'bg-[#FF0055]'
                            }`} />
                            <span>{levelData.name}</span>
                          </div>

                          <div className="flex items-center gap-2">
                            {solvedLevels.includes(levelData.id) && (
                              <span className="text-[#00FF7F] font-bold text-[10px] font-mono tracking-wider">DONE ✓</span>
                            )}
                            <span className="opacity-40 font-mono text-[9px]">➔</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* COLUMN RIGHT: CODE EDITOR & MANUAL DIALOGUES (7 Colunas) */}
        <section className="lg:col-span-7 flex flex-col gap-6">
          
          {/* Custom syntax-highlighted IDE Code Editor */}
          <div className="bg-[#121216] border border-white/10 rounded-lg shadow-xl flex flex-col overflow-hidden">
            
            {/* Compiler Script Tab Header bar */}
            <div className="flex items-center justify-between px-4 py-2.5 bg-[#0F0F12] border-b border-white/10">
              <div className="flex gap-1.5">
                <button 
                  onClick={() => {
                    setLanguage('js');
                    playSound('click', soundsEnabled);
                  }}
                  className={`px-3 py-1 rounded text-[10px] font-black uppercase tracking-widest transition-all ${language === 'js' ? 'bg-[#00FF7F] text-black shadow-[0_0_10px_rgba(0,255,127,0.3)]' : 'text-slate-500 hover:text-white'}`}
                >
                  JavaScript
                </button>
                <button 
                  onClick={() => {
                    setLanguage('py');
                    playSound('click', soundsEnabled);
                  }}
                  className={`px-3 py-1 rounded text-[10px] font-black uppercase tracking-widest transition-all ${language === 'py' ? 'bg-[#00FF7F] text-black shadow-[0_0_10px_rgba(0,255,127,0.3)]' : 'text-slate-500 hover:text-white'}`}
                >
                  Python (Learn)
                </button>
              </div>

              <div className="flex gap-1.5 items-center">
                <span className="w-2.5 h-2.5 rounded-full bg-[#FF0055]"></span>
                <span className="w-2.5 h-2.5 rounded-full bg-yellow-500"></span>
                <span className="w-2.5 h-2.5 rounded-full bg-[#00FF7F]"></span>
              </div>
            </div>

            {/* Constraints & targets tracker bar */}
            <div className="bg-[#050507] px-4 py-3 border-b border-white/10 flex flex-wrap justify-between items-center text-[10px] font-mono text-slate-400 gap-2 uppercase tracking-widest">
              <div className="flex items-center gap-1">🎯 <span className="font-bold text-white">Alvo:</span> Saída</div>
              <div className="flex items-center gap-1">⚡ <span className="font-bold text-white">Eficiente:</span> &le; {activeLevelData.targetLines} Linhas</div>
              <div className="flex items-center gap-1">💡 <span className="font-bold text-white">Max Passos:</span> {activeLevelData.targetSteps}</div>
            </div>

            {/* Editor interface */}
            <div className="flex h-[300px] md:h-[340px] overflow-hidden font-mono text-xs bg-[#0A0A0B] relative">
              
              {/* Sidebar gutter margin for lines indexing */}
              <div className="w-10 bg-[#0F0F12] border-r border-white/5 text-right pr-2.5 py-3 text-slate-600 select-none overflow-hidden h-full">
                {Array.from({ length: Math.max(code.split('\n').length, 1) }).map((_, idx) => (
                  <div key={idx} className="h-5 leading-5">{idx + 1}</div>
                ))}
              </div>

              {/* Editor content block */}
              <div className="flex-1 relative h-full">
                {/* Syntax highlight shadow layer */}
                <pre 
                  className="absolute inset-0 p-3 pointer-events-none m-0 overflow-hidden text-slate-200 h-full whitespace-pre-wrap select-none"
                  style={{ lineHeight: '20px', fontFamily: '"JetBrains Mono", monospace' }}
                  dangerouslySetInnerHTML={{ __html: highlightCode(code, language) }}
                />
                
                {/* Real hidden textarea layer */}
                <textarea
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  className="absolute inset-0 bg-transparent text-transparent caret-white p-3 m-0 outline-none resize-none overflow-auto whitespace-pre-wrap w-full h-full font-mono text-xs focus:ring-0"
                  style={{ lineHeight: '20px', fontFamily: '"JetBrains Mono", monospace' }}
                  spellCheck="false"
                  placeholder={language === 'js' ? 'robot.moveForward();' : 'robot.move_forward()'}
                />
              </div>
            </div>

            {/* Quick 1-Click Code block builder selectors */}
            <div className="p-4 bg-[#0F0F12] border-t border-white/10">
              <div className="text-[9px] font-black text-slate-500 uppercase tracking-[0.15em] mb-3">CONSTRUTOR DE CÓDIGO (1-CLIQUE)</div>
              <div className="flex flex-wrap gap-2">
                {language === 'js' ? (
                  <>
                    <button onClick={() => insertSnippet('robot.moveForward();')} className="px-3 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 text-[10px] font-mono text-[#00FF7F] rounded transition-all font-bold uppercase">
                      moveForward()
                    </button>
                    <button onClick={() => insertSnippet('robot.turnRight();')} className="px-3 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 text-[10px] font-mono text-sky-400 rounded transition-all font-bold uppercase">
                      turnRight()
                    </button>
                    <button onClick={() => insertSnippet('robot.turnLeft();')} className="px-3 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 text-[10px] font-mono text-sky-400 rounded transition-all font-bold uppercase">
                      turnLeft()
                    </button>
                    <button onClick={() => insertSnippet('if (robot.isPathClear()) {\n  robot.moveForward();\n}')} className="px-3 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 text-[10px] font-mono text-amber-400 rounded transition-all font-bold uppercase">
                      if (pathClear)
                    </button>
                    <button onClick={() => insertSnippet('for (let i = 0; i < 4; i++) {\n  robot.moveForward();\n}')} className="px-3 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 text-[10px] font-mono text-pink-400 rounded transition-all font-bold uppercase">
                      loop for 4x
                    </button>
                  </>
                ) : (
                  <>
                    <button onClick={() => insertSnippet('robot.move_forward()')} className="px-3 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 text-[10px] font-mono text-[#00FF7F] rounded transition-all font-bold uppercase">
                      move_forward()
                    </button>
                    <button onClick={() => insertSnippet('robot.turn_right()')} className="px-3 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 text-[10px] font-mono text-sky-400 rounded transition-all font-bold uppercase">
                      turn_right()
                    </button>
                    <button onClick={() => insertSnippet('robot.turn_left()')} className="px-3 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 text-[10px] font-mono text-sky-400 rounded transition-all font-bold uppercase">
                      turn_left()
                    </button>
                    <button onClick={() => insertSnippet('if robot.is_path_clear():\n    robot.move_forward()')} className="px-3 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 text-[10px] font-mono text-amber-400 rounded transition-all font-bold uppercase">
                      if is_path_clear
                    </button>
                    <button onClick={() => insertSnippet('for i in range(4):\n    robot.move_forward()')} className="px-3 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 text-[10px] font-mono text-pink-400 rounded transition-all font-bold uppercase">
                      for i in range(4)
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Manual guidance tips panel */}
          <div className="bg-[#121216] border border-white/10 rounded-lg p-6 shadow-xl">
            <div className="flex justify-between items-center mb-3">
              <h3 className="text-[10px] uppercase font-black text-slate-400 tracking-[0.2em]">
                💡 Manual de Auxílio e Dicas
              </h3>
              <button 
                onClick={() => {
                  setShowHintModal(true);
                  playSound('click', soundsEnabled);
                }}
                className="text-[10px] text-amber-400 font-bold uppercase tracking-wider hover:underline cursor-pointer"
              >
                Ver Tudo ➔
              </button>
            </div>

            <ul className="space-y-2 text-xs text-slate-300">
              {activeLevelData.tips.map((tip, idx) => (
                <li key={idx} className="flex gap-2 leading-relaxed">
                  <span className="text-[#00FF7F] font-black font-mono">{idx + 1}.</span>
                  <span className="opacity-80">{tip}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Matrix interactive console output logs terminal */}
          <div className="bg-[#121216] border border-white/10 rounded-lg p-6 shadow-xl">
            <h3 className="text-[10px] uppercase font-black text-slate-400 tracking-[0.2em] mb-3 font-mono">
              🖥️ EXECUTION_LOG.SYS
            </h3>

            <div className="bg-black rounded p-3 h-[110px] overflow-y-auto font-mono text-[10px] text-slate-300 space-y-1.5 border border-white/5">
              {gameLogs.map((log, logIdx) => (
                <div key={logIdx} className={`${
                  log.includes('VITÓRIA!') ? 'text-[#00FF7F] font-bold' :
                  log.includes('COLISÃO') ? 'text-[#FF0055]' :
                  log.includes('Erro') ? 'text-[#FF0055] font-semibold' :
                  log.includes('[Fase]') ? 'text-blue-400' : 'text-slate-400'
                }`}>
                  &gt; {log}
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* LOWER SECTION: LOBBY SCORES AND TROPHIES ROOM */}
      <section className="max-w-7xl mx-auto px-4 md:px-6 mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 w-full">
        
        {/* Global Pilots Scoreboard */}
        <div className="lg:col-span-5 bg-[#121216] border border-white/10 rounded-lg p-6 shadow-xl">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-[10px] uppercase font-black text-slate-400 tracking-[0.2em]">
              🌌 Placar Global de Pilotos
            </h3>
            
            <button 
              onClick={() => {
                const newN = prompt("Digite seu apelido de piloto:", playerUsername);
                if (newN && newN.trim() !== '') {
                  setPlayerUsername(newN.trim());
                  localStorage.setItem('codebot_username', newN.trim());
                  addConsoleLog(`[Modo] Apelido atualizado para "${newN.trim()}"`);
                }
              }}
              className="text-[9px] font-bold uppercase tracking-wider bg-white/5 hover:bg-white/10 px-2.5 py-1.5 rounded border border-white/10 text-slate-300 hover:text-white"
            >
              Mudar Apelido
            </button>
          </div>

          <div className="space-y-1.5 max-h-[320px] overflow-y-auto pr-1 font-mono">
            {leaderboardData.map((plyr, pIdx) => {
              const isPlayer = plyr.name.includes('(Você)');
              return (
                <div 
                  key={pIdx}
                  className={`p-2.5 rounded border flex items-center justify-between text-xs transition-all ${
                    isPlayer 
                      ? 'bg-white/10 border-[#00FF7F] text-white font-bold' 
                      : 'bg-white/5 border-white/5 text-slate-400'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className={`${isPlayer ? 'text-[#00FF7F]' : 'text-slate-500'} font-bold w-4`}>
                      {(pIdx + 1).toString().padStart(2, '0')}
                    </span>
                    <span className="font-sans font-bold">{plyr.name}</span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <span className="text-[9px] uppercase font-mono tracking-widest opacity-40">{plyr.level}</span>
                    <span className="font-mono text-white whitespace-nowrap">{plyr.score} PTS</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Unlocked Achievements Medals room */}
        <div className="lg:col-span-7 bg-[#121216] border border-white/10 rounded-lg p-6 shadow-xl">
          <h3 className="text-[10px] uppercase font-black text-slate-400 tracking-[0.2em] mb-4">
            🏆 Conquistas e Medalhas Unlocked
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[320px] overflow-y-auto pr-1">
            {ACHIEVEMENT_DEFINITIONS.map(acDef => {
              const matchedUnlock = unlockedAchievements.find(ua => ua.id === acDef.id);
              const isUnlocked = !!matchedUnlock;

              return (
                <div 
                  key={acDef.id}
                  className={`p-3 rounded border flex gap-3 transition-all ${
                    isUnlocked 
                      ? 'bg-gradient-to-br from-purple-950/20 to-transparent border-purple-800/80 text-white shadow-sm' 
                      : 'bg-white/5 border-white/5 opacity-50'
                  }`}
                >
                  <div className="text-xl mt-0.5 select-none animate-pulse">
                    {isUnlocked ? '🌟' : '🔒'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-bold text-xs flex justify-between items-center gap-2 text-white">
                      <span className="truncate">{acDef.title}</span>
                      {isUnlocked && (
                        <span className="text-[8px] font-mono text-purple-400 bg-purple-500/10 px-1 py-0.5 rounded border border-purple-500/20 whitespace-nowrap">{matchedUnlock.date}</span>
                      )}
                    </div>
                    <div className="text-[10px] text-slate-400 mt-0.5 leading-relaxed">{acDef.desc}</div>
                    <div className="text-[9px] font-mono text-amber-500 font-bold mt-1">+{acDef.points} XP POINTS</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* DETAILED MANUAL MODAL */}
      {showHintModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-[#121216] border border-white/10 rounded-lg max-w-lg w-full p-6 animate-fade-in text-slate-300">
            <div className="flex justify-between items-center border-b border-white/10 pb-3 mb-4">
              <h3 className="text-sm font-black text-white flex items-center gap-2 uppercase tracking-wider">
                🎓 Manual de Engenharia do Robô
              </h3>
              <button 
                onClick={() => setShowHintModal(false)}
                className="text-slate-500 hover:text-white font-mono text-xl font-bold leading-none cursor-pointer"
              >
                &times;
              </button>
            </div>

            <div className="space-y-4 text-xs overflow-y-auto max-h-[380px] pr-1 leading-relaxed">
              <div>
                <h4 className="font-extrabold text-white text-xs mb-1 uppercase tracking-wider text-[#00FF7F]">1. Interface de Controle (API)</h4>
                <p className="mb-2">Você interage com o robô escrevendo comandos normais de programação. Os métodos expostos para controle de hardware são:</p>
                
                <div className="space-y-1 bg-black p-3 rounded border border-white/5 font-mono text-[11px] text-sky-400">
                  <div>• robot.moveForward() / robot.move_forward()</div>
                  <div>• robot.turnRight() / robot.turn_right()</div>
                  <div>• robot.turnLeft() / robot.turn_left()</div>
                  <div>• robot.isPathClear() / robot.is_path_clear()</div>
                  <div>• robot.isPathLeftClear() / robot.is_path_left_clear()</div>
                  <div>• robot.isPathRightClear() / robot.is_path_right_clear()</div>
                  <div>• robot.hasCoin() / robot.has_coin()</div>
                  <div>• robot.hasReachedGoal() / robot.has_reached_goal()</div>
                </div>
              </div>

              <div>
                <h4 className="font-extrabold text-white text-xs mb-1 uppercase tracking-wider text-[#00FF7F]">2. Sandboxing Seguro</h4>
                <p>O navegador pre-calcula e valida suas ações de lógica em um ambiente virtual restrito. Caso o robô colida ou execute loops infinitos (+150 ações sem atingir o alvo), o motor de físicas interrompe a carga imediatamente para proteger o browser.</p>
              </div>

              <div>
                <h4 className="font-extrabold text-white text-xs mb-1 uppercase tracking-wider text-[#00FF7F]">3. Linguagem de Apoio</h4>
                <p>O suporte ao Python traduz comandos em tempo de execução para JavaScript, permitindo a você aprender as variações do recuo por espaços (identação) de forma 100% dinâmica.</p>
              </div>

              <div>
                <h4 className="font-extrabold text-[#FF0055] text-xs mb-1 uppercase tracking-wider">4. Limpar Dados e Progresso</h4>
                <button 
                  onClick={handleFullResetData}
                  className="mt-2 px-3 py-1.5 bg-[#FF0055]/10 hover:bg-[#FF0055]/20 text-[#FF0055] border border-[#FF0055]/30 text-[10px] font-black uppercase tracking-wider rounded cursor-pointer"
                >
                  Resetar Todo o Jogo (Apagar LocalStorage)
                </button>
              </div>
            </div>

            <div className="mt-5 text-right">
              <button 
                onClick={() => setShowHintModal(false)}
                className="px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/10 text-white rounded text-xs font-black uppercase tracking-wider cursor-pointer"
              >
                Fechar Manual
              </button>
            </div>
          </div>
        </div>
      )}

      {/* FOOTER BAR */}
      <footer className="max-w-7xl mx-auto px-4 text-center mt-12 text-[10px] text-slate-500 font-mono uppercase tracking-wider">
        <p>Robot.Script - 100% Offline | Construído com React, Tailwind CSS e Web Audio API.</p>
      </footer>
    </div>
  );
}
