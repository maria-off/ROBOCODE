import { LevelData } from './types';

export const LEVELS: LevelData[] = [
  {
    id: 'easy-1',
    difficulty: 'Fácil',
    name: '1. Linha Reta',
    description: 'Mova o robô em linha reta para alcançar a bandeira de chegada! Use o comando simples de movimento.',
    instructions: 'Chame o comando moveForward() duas vezes para vencer.',
    gridSize: { r: 5, c: 5 },
    startPos: { x: 1, y: 2, dir: 0 }, // 0=Right, 1=Down, 2=Left, 3=Up
    goalPos: { x: 3, y: 2 },
    coins: [{ x: 2, y: 2 }],
    walls: [
      { x: 1, y: 1 }, { x: 2, y: 1 }, { x: 3, y: 1 },
      { x: 1, y: 3 }, { x: 2, y: 3 }, { x: 3, y: 3 }
    ],
    targetLines: 2,
    targetSteps: 2,
    tips: [
      'robot.moveForward() faz o robô avançar uma célula na direção apontada.',
      'A moeda dourada no meio concede 100 pontos bônus automáticos ao passar por cima!'
    ],
    defaultCodeJS: `// Escreva seu código aqui\nrobot.moveForward();\nrobot.moveForward();`,
    defaultCodePY: `# Escreva seu código em Python aqui\nrobot.move_forward()\nrobot.move_forward()`
  },
  {
    id: 'easy-2',
    difficulty: 'Fácil',
    name: '2. Curva à Direita',
    description: 'O detector aponta um desvio angular largo. Você precisará girar à direita para alcançar a saída.',
    instructions: 'Ande para frente, mude a direção à direita e siga em frente!',
    gridSize: { r: 5, c: 5 },
    startPos: { x: 1, y: 1, dir: 0 },
    goalPos: { x: 3, y: 3 },
    coins: [{ x: 3, y: 1 }],
    walls: [
      { x: 0, y: 0 }, { x: 1, y: 0 }, { x: 2, y: 0 }, { x: 3, y: 0 }, { x: 4, y: 0 },
      { x: 0, y: 2 }, { x: 1, y: 2 }, { x: 2, y: 2 }, { x: 4, y: 2 },
      { x: 0, y: 4 }, { x: 1, y: 4 }, { x: 2, y: 4 }, { x: 3, y: 4 }, { x: 4, y: 4 }
    ],
    targetLines: 5,
    targetSteps: 5,
    tips: [
      'robot.turnRight() gira o robô em 90° no sentido horário.',
      'Nota: Girar não faz o robô mudar de posição, apenas altera a direção de seu sensor de movimentos.'
    ],
    defaultCodeJS: `robot.moveForward();\nrobot.moveForward();\nrobot.turnRight();\nrobot.moveForward();\nrobot.moveForward();`,
    defaultCodePY: `robot.move_forward()\nrobot.move_forward()\nrobot.turn_right()\nrobot.move_forward()\nrobot.move_forward()`
  },
  {
    id: 'easy-3',
    difficulty: 'Fácil',
    name: '3. Zigue-Zague Rápido',
    description: 'Evite a parede divisória central cruzando o corredor alternadamente usando curvas corretas.',
    instructions: 'Zigue-zagueie até o topo coletando moedas!',
    gridSize: { r: 5, c: 5 },
    startPos: { x: 1, y: 3, dir: 3 }, // Up
    goalPos: { x: 3, y: 1 },
    coins: [{ x: 1, y: 1 }, { x: 3, y: 3 }],
    walls: [
      { x: 2, y: 1 }, { x: 2, y: 2 }, { x: 2, y: 3 }
    ],
    targetLines: 6,
    targetSteps: 6,
    tips: [
      'Use turnLeft() para manobrar para a esquerda.',
      'Planeje cada degrau calculando mentalmente onde o robô parará antes do próximo comando.'
    ],
    defaultCodeJS: `robot.moveForward();\nrobot.turnRight();\nrobot.moveForward();\nrobot.moveForward();\nrobot.turnLeft();\nrobot.moveForward();`,
    defaultCodePY: `robot.move_forward()\nrobot.turn_right()\nrobot.move_forward()\nrobot.move_forward()\nrobot.turn_left()\nrobot.move_forward()`
  },
  {
    id: 'medium-1',
    difficulty: 'Médio',
    name: '4. Loop Eficiente',
    description: 'Aprenda loops "for"! Loops evitam código repetido cansativo.',
    instructions: 'Insira um laço de repetição para andar longos trechos.',
    gridSize: { r: 6, c: 6 },
    startPos: { x: 1, y: 4, dir: 3 },
    goalPos: { x: 4, y: 1 },
    coins: [{ x: 1, y: 1 }, { x: 4, y: 4 }],
    walls: [
      { x: 2, y: 2 }, { x: 3, y: 2 }, { x: 2, y: 3 }, { x: 3, y: 3 }
    ],
    targetLines: 6,
    targetSteps: 8,
    tips: [
      'Em JS: use for (let i = 0; i < N; i++) { código }',
      'Em Python: use for i in range(N): com recuo de espaço.'
    ],
    defaultCodeJS: `for (let i = 0; i < 3; i++) {\n  robot.moveForward();\n}\nrobot.turnRight();\nfor (let i = 0; i < 3; i++) {\n  robot.moveForward();\n}`,
    defaultCodePY: `for i in range(3):\n    robot.move_forward()\nrobot.turn_right()\nfor i in range(3):\n    robot.move_forward()`
  },
  {
    id: 'medium-2',
    difficulty: 'Médio',
    name: '5. Desvio de Obstáculos',
    description: 'O algoritmo agora contém trechos dinâmicos. Use condicionais "if" com o sensor "isPathClear()".',
    instructions: 'Verifique se há obstáculos antes de andar para automatizar a inteligência!',
    gridSize: { r: 6, c: 6 },
    startPos: { x: 1, y: 1, dir: 0 },
    goalPos: { x: 4, y: 4 },
    coins: [{ x: 4, y: 1 }, { x: 1, y: 4 }],
    walls: [
      { x: 1, y: 3 }, { x: 2, y: 1 }, { x: 3, y: 3 }, { x: 4, y: 2 }
    ],
    targetLines: 8,
    targetSteps: 12,
    tips: [
      'robot.isPathClear() analisa a célula diretamente em frente e retorna verdadeiro se livre.',
      'Use else para desviar virando para outros lados livremente.'
    ],
    defaultCodeJS: `for (let i = 0; i < 6; i++) {\n  if (robot.isPathClear()) {\n    robot.moveForward();\n  } else {\n    robot.turnRight();\n  }\n}`,
    defaultCodePY: `for i in range(6):\n    if robot.is_path_clear():\n        robot.move_forward()\n    else:\n        robot.turn_right()`
  },
  {
    id: 'medium-3',
    difficulty: 'Médio',
    name: '6. Escadaria de Metal',
    description: 'Suba o emaranhado metálico de blocos alternados repetindo uma sequência cíclica precisa.',
    instructions: 'Identifique o padrão de movimento e encapsule em um loop estruturado.',
    gridSize: { r: 6, c: 6 },
    startPos: { x: 1, y: 4, dir: 0 },
    goalPos: { x: 4, y: 1 },
    coins: [{ x: 2, y: 3 }, { x: 3, y: 2 }],
    walls: [
      { x: 1, y: 1 }, { x: 2, y: 1 }, { x: 3, y: 1 },
      { x: 1, y: 5 }, { x: 2, y: 5 }, { x: 3, y: 5 }
    ],
    targetLines: 6,
    targetSteps: 10,
    tips: [
      'A sequência é: andar, virar à esquerda, andar, virar à direita.',
      'Atravesse colecionando as duas moedas para somar conquistas extras!'
    ],
    defaultCodeJS: `for (let i = 0; i < 3; i++) {\n  robot.moveForward();\n  robot.turnLeft();\n  robot.moveForward();\n  robot.turnRight();\n}`,
    defaultCodePY: `for i in range(3):\n    robot.move_forward()\n    robot.turn_left()\n    robot.move_forward()\n    robot.turn_right()`
  },
  {
    id: 'hard-1',
    difficulty: 'Difícil',
    name: '7. Seguidor de Parede',
    description: 'Insira um algoritmo complexo de desvio: analisar se a lateral está livre e virar para navegar no labirinto denso.',
    instructions: 'Use isPathRightClear() ou isPathLeftClear() com prioridade de caminho!',
    gridSize: { r: 8, c: 8 },
    startPos: { x: 1, y: 6, dir: 3 },
    goalPos: { x: 6, y: 1 },
    coins: [{ x: 3, y: 4 }, { x: 5, y: 2 }],
    walls: [
      { x: 2, y: 2 }, { x: 2, y: 3 }, { x: 2, y: 4 }, { x: 2, y: 5 }, { x: 2, y: 6 },
      { x: 4, y: 1 }, { x: 4, y: 2 }, { x: 4, y: 3 }, { x: 4, y: 4 }, { x: 4, y: 5 },
      { x: 6, y: 3 }, { x: 6, y: 4 }, { x: 6, y: 5 }, { x: 6, y: 6 }
    ],
    targetLines: 12,
    targetSteps: 30,
    tips: [
      'Verifique se a direita está livre. Se livre, mude a rota para lá e avance.',
      'Se bloqueado, siga em frente se livre. Caso contrário, rotacione à esquerda!'
    ],
    defaultCodeJS: `// Algoritmo clássico de desvio\nfor (let i = 0; i < 40; i++) {\n  if (robot.isPathRightClear()) {\n    robot.turnRight();\n    robot.moveForward();\n  } else if (robot.isPathClear()) {\n    robot.moveForward();\n  } else {\n    robot.turnLeft();\n  }\n}`,
    defaultCodePY: `# Seguidor de parede à direita\nfor i in range(40):\n    if robot.is_path_right_clear():\n        robot.turn_right()\n        robot.move_forward()\n    elif robot.is_path_clear():\n        robot.move_forward()\n    else:\n        robot.turn_left()`
  },
  {
    id: 'hard-2',
    difficulty: 'Difícil',
    name: '8. Espiral de Silício',
    description: 'Ande em espiral concêntrica para dentro do núcleo de dados. Gire quando colidir de frente.',
    instructions: 'Identifique o bloqueio frontal e mude o rumo para a direita!',
    gridSize: { r: 8, c: 8 },
    startPos: { x: 1, y: 1, dir: 0 },
    goalPos: { x: 4, y: 4 },
    coins: [{ x: 6, y: 1 }, { x: 6, y: 6 }, { x: 1, y: 6 }, { x: 3, y: 3 }],
    walls: [
      { x: 0, y: 0 }, { x: 1, y: 0 }, { x: 2, y: 0 }, { x: 3, y: 0 }, { x: 4, y: 0 }, { x: 5, y: 0 }, { x: 6, y: 0 }, { x: 7, y: 0 },
      { x: 0, y: 7 }, { x: 1, y: 7 }, { x: 2, y: 7 }, { x: 3, y: 7 }, { x: 4, y: 7 }, { x: 5, y: 7 }, { x: 6, y: 7 }, { x: 7, y: 7 },
      { x: 0, y: 1 }, { x: 0, y: 2 }, { x: 0, y: 3 }, { x: 0, y: 4 }, { x: 0, y: 5 }, { x: 0, y: 6 },
      { x: 7, y: 1 }, { x: 7, y: 2 }, { x: 7, y: 3 }, { x: 7, y: 4 }, { x: 7, y: 5 }, { x: 7, y: 6 },
      { x: 1, y: 5 }, { x: 2, y: 5 }, { x: 3, y: 5 }, { x: 4, y: 5 }, { x: 5, y: 5 },
      { x: 5, y: 2 }, { x: 5, y: 3 }, { x: 5, y: 4 },
      { x: 2, y: 2 }, { x: 3, y: 2 }, { x: 4, y: 2 },
      { x: 2, y: 3 }
    ],
    targetLines: 8,
    targetSteps: 40,
    tips: [
      'Rode em loops contínuos (ex: 50 vezes) testando se a rota está livre.',
      'Colete as 4 moedas da espiral para mostrar controle supremo de variáveis.'
    ],
    defaultCodeJS: `for (let i = 0; i < 50; i++) {\n  if (robot.isPathClear()) {\n    robot.moveForward();\n  } else {\n    robot.turnRight();\n  }\n}`,
    defaultCodePY: `for i in range(50):\n    if robot.is_path_clear():\n        robot.move_forward()\n    else:\n        robot.turn_right()`
  },
  {
    id: 'hard-3',
    difficulty: 'Difícil',
    name: '9. Labirinto Final',
    description: 'A rede do mainframe está fraturada com barreiras densas. Implemente um desbravador inteligente combinando checagens de sensores bilaterais.',
    instructions: 'Use todos os recursos aprendidos no desafio decisivo de lógica!',
    gridSize: { r: 8, c: 8 },
    startPos: { x: 1, y: 1, dir: 0 },
    goalPos: { x: 6, y: 6 },
    coins: [{ x: 3, y: 1 }, { x: 1, y: 5 }, { x: 6, y: 3 }],
    walls: [
      { x: 2, y: 1 }, { x: 2, y: 2 }, { x: 2, y: 3 },
      { x: 4, y: 3 }, { x: 4, y: 4 }, { x: 4, y: 5 }, { x: 4, y: 6 },
      { x: 1, y: 3 }, { x: 2, y: 3 }, { x: 3, y: 3 },
      { x: 5, y: 1 }, { x: 6, y: 1 }, { x: 5, y: 5 }, { x: 6, y: 5 }
    ],
    targetLines: 15,
    targetSteps: 50,
    tips: [
      'Um loop "while" simulável ou de alta contagem lhe guiará até a meta com seguidor de parede esquerda/direita recursivo.',
      'Mantenha as curvas limpas e a depuração de sintaxe ligada.'
    ],
    defaultCodeJS: `for (let i = 0; i < 60; i++) {\n  if (robot.isPathLeftClear()) {\n    robot.turnLeft();\n    robot.moveForward();\n  } else if (robot.isPathClear()) {\n    robot.moveForward();\n  } else {\n    robot.turnRight();\n  }\n}`,
    defaultCodePY: `for i in range(60):\n    if robot.is_path_left_clear():\n        robot.turn_left()\n        robot.move_forward()\n    elif robot.is_path_clear():\n        robot.move_forward()\n    else:\n        robot.turn_right()`
  }
];

export const ACHIEVEMENT_DEFINITIONS = [
  { id: 'first_step', title: 'Primeiras Linhas 🤖', desc: 'Completou a primeira fase no labirinto com sucesso.', points: 100 },
  { id: 'mestre_loop', title: 'Mestre dos Loops 🔁', desc: 'Escreveu um laço de repetição "for" em qualquer código.', points: 150 },
  { id: 'pensamento_logico', title: 'Pensamento Lógico 🧠', desc: 'Utilizou uma condicional "if" para analisar barreiras.', points: 150 },
  { id: 'ouro_puro', title: 'Ostentação de Ouro 🪙', desc: 'Coletou todas as moedas de qualquer fase desafiadora.', points: 200 },
  { id: 'codigo_eficiente', title: 'Mestre de Eficiência ⚡', desc: 'Resolveu uma fase usando menos linhas que a meta sugerida.', points: 250 },
  { id: 'poliglota', title: 'Piloto Poliglota 🌐', desc: 'Executou códigos em JavaScript e Python na sua jornada.', points: 200 },
  { id: 'sobrevivente', title: 'Sobrevivente Supremo 🏆', desc: 'Completou qualquer fase das rotinas de nível Difícil.', points: 300 },
  { id: 'desbravador_semanal', title: 'Desbravador Semanal 📅', desc: 'Resolveu o desafio semanal gerado pela matriz celular.', points: 300 }
];

export const BOT_PLAYERS_INITIAL = [
  { name: 'ByteCommander 🚀', score: 4800, level: 'Pro' },
  { name: 'Lovelace99 👑', score: 4100, level: 'Pro' },
  { name: 'TuringBot 🦾', score: 3500, level: 'Expert' },
  { name: 'PyKing 🐍', score: 3000, level: 'Expert' },
  { name: 'JsNinja 🥷', score: 2500, level: 'Senior' },
  { name: 'MazeMaster99 🌀', score: 1800, level: 'Senior' },
  { name: 'CyberCoder ⛓️', score: 1200, level: 'Mid' },
  { name: 'AlgorithmArt 🎨', score: 800, level: 'Junior' },
  { name: 'NoobBot 👶', score: 300, level: 'Iniciante' }
];

/**
 * DETERMINISTIC WEEK-BASED CHALLENGE GENERATOR
 */
export function getWeeklyChallenge(date: Date): LevelData {
  const year = date.getFullYear();
  const start = new Date(year, 0, 1);
  const diff = date.getTime() - start.getTime();
  const oneDay = 1000 * 60 * 60 * 24;
  const dayOfYear = Math.floor(diff / oneDay);
  const weekNumber = Math.ceil((dayOfYear + start.getDay() + 1) / 7);

  // Simple pseudo-random layout based on the week number
  const mod2 = weekNumber % 2 === 0;
  const mod3 = weekNumber % 3;

  const challengeLevel: LevelData = {
    id: `weekly-${year}-w${weekNumber}`,
    difficulty: mod2 ? 'Médio' : 'Difícil',
    name: `📅 Desafio Semanal W${weekNumber}`,
    description: `Desafio Rotativo da semana ${weekNumber} do ano ${year}. Supere este circuito para desbloquear conquistas exclusivas!`,
    instructions: 'Crie uma estratégia que analise as direções ou trace um caminho determinístico eficiente.',
    gridSize: { r: 7, c: 7 },
    startPos: { x: 1, y: 5, dir: 3 }, // Head Up
    goalPos: { x: 5, y: 1 },
    coins: [
      { x: 3, y: 3 },
      { x: mod3 === 0 ? 1 : 5, y: 3 }
    ],
    walls: [
      { x: 2, y: 1 }, { x: 2, y: 2 }, { x: 2, y: 3 },
      { x: 4, y: 3 }, { x: 4, y: 4 }, { x: 4, y: 5 },
      { x: 1, y: 3 }, { x: 5, y: 3 }
    ],
    targetLines: 10,
    targetSteps: 25,
    tips: [
      'Este é um desafio efêmero. O layout se altera a cada semana civil.',
      'Você pode desviar de obstáculos usando loops e verificações de sensores robot.'
    ],
    defaultCodeJS: `for (let i = 0; i < 30; i++) {\n  if (robot.isPathClear()) {\n    robot.moveForward();\n  } else {\n    robot.turnRight();\n  }\n}`,
    defaultCodePY: `for i in range(30):\n    if robot.is_path_clear():\n        robot.move_forward()\n    else:\n        robot.turn_right()`
  };

  return challengeLevel;
}
