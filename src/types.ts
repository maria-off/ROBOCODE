export interface Position {
  x: number;
  y: number;
}

export interface RobotState {
  x: number;
  y: number;
  dir: number; // 0=Right, 1=Down, 2=Left, 3=Up
}

export interface LevelData {
  id: string;
  difficulty: 'Fácil' | 'Médio' | 'Difícil' | string;
  name: string;
  description: string;
  instructions: string;
  gridSize: { r: number; c: number };
  startPos: RobotState;
  goalPos: Position;
  coins: Position[];
  walls: Position[];
  targetLines: number;
  targetSteps: number;
  tips: string[];
  defaultCodeJS: string;
  defaultCodePY: string;
}

export interface Achievement {
  id: string;
  title: string;
  desc: string;
  points: number;
  date?: string;
}

export interface LeaderboardUser {
  name: string;
  score: number;
  level: string;
}

export interface SimAction {
  type: 'move' | 'turn' | 'crash' | 'win';
  x: number;
  y: number;
  dir: number;
  targetX?: number;
  targetY?: number;
  coinCollected?: string | null;
  message?: string;
}
