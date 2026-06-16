/**
 * TRADUTOR EXCLUSIVO DE PYTHON PARA JAVASCRIPT
 */
export function transpilePythonToJS(py: string): string {
  const lines = py.split('\n');
  let js = '';
  const indentLevels = [0];
  
  for (let idx = 0; idx < lines.length; idx++) {
    const line = lines[idx];
    if (line.trim() === '') {
      js += '\n';
      continue;
    }
    
    const indent = line.search(/\S/);
    if (indent > indentLevels[indentLevels.length - 1]) {
      indentLevels.push(indent);
    } else {
      while (indent < indentLevels[indentLevels.length - 1]) {
        js += '}\n';
        indentLevels.pop();
      }
    }
    
    let trimmed = line.trim();
    
    // Remove dois pontos das declarações python
    if (trimmed.endsWith(':')) {
      trimmed = trimmed.substring(0, trimmed.length - 1);
    }
    
    // Loop de repetição: for i in range(N):
    const forRangeMatch = trimmed.match(/^for\s+(\w+)\s+in\s+range\(([^)]+)\)$/);
    if (forRangeMatch) {
      const varName = forRangeMatch[1];
      const rangeVal = forRangeMatch[2];
      trimmed = `for (let ${varName} = 0; ${varName} < ${rangeVal}; ${varName}++) {`;
    }
    // Loop "while":
    else if (trimmed.startsWith('while ')) {
      const condition = trimmed.substring(6);
      trimmed = `while (${condition}) {`;
    }
    // Condicional "if":
    else if (trimmed.startsWith('if ')) {
      const condition = trimmed.substring(3);
      trimmed = `if (${condition}) {`;
    }
    // Condicional "elif":
    else if (trimmed.startsWith('elif ')) {
      const condition = trimmed.substring(5);
      trimmed = `else if (${condition}) {`;
    }
    // Condicional "else":
    else if (trimmed === 'else') {
      trimmed = `else {`;
    }
    
    // Converte métodos snake_case em camelCase
    trimmed = trimmed
      .replace(/\.move_forward\(\)/g, '.moveForward()')
      .replace(/\.turn_right\(\)/g, '.turnRight()')
      .replace(/\.turn_left\(\)/g, '.turnLeft()')
      .replace(/\.is_path_clear\(\)/g, '.isPathClear()')
      .replace(/\.is_path_left_clear\(\)/g, '.isPathLeftClear()')
      .replace(/\.is_path_right_clear\(\)/g, '.isPathRightClear()')
      .replace(/\.has_coin\(\)/g, '.hasCoin()')
      .replace(/\.has_reached_goal\(\)/g, '.hasReachedGoal()')
      .replace(/True/g, 'true')
      .replace(/False/g, 'false')
      .replace(/and/g, '&&')
      .replace(/or/g, '||')
      .replace(/not\s+/g, '!');
      
    js += ' '.repeat(indent) + trimmed + '\n';
  }
  
  while (indentLevels.length > 1) {
    js += '}\n';
    indentLevels.pop();
  }
  
  return js;
}

/**
 * COLORIZADOR DE SINTAXE DO EDITOR
 */
export function highlightCode(code: string, lang: 'js' | 'py'): string {
  let escaped = code
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
    
  const keywords = lang === 'js' 
    ? /\b(let|const|var|function|return|if|else|for|while|break|continue|try|catch|true|false)\b/g
    : /\b(def|return|if|elif|else|for|while|in|range|break|continue|try|except|True|False|and|or|not)\b/g;
    
  const api = /\b(robot|moveForward|turnRight|turnLeft|isPathClear|isPathLeftClear|isPathRightClear|hasCoin|hasReachedGoal|move_forward|turn_right|turn_left|is_path_clear|is_path_left_clear|is_path_right_clear|has_coin|has_reached_goal)\b/g;
  const strings = /(["'`])(.*?)\1/g;
  const digits = /\b(\d+)\b/g;
  const comments = lang === 'js' ? /(\/\/.*)/g : /(#.*)/g;

  escaped = escaped
    .replace(keywords, '<span class="text-pink-400 font-semibold">$1</span>')
    .replace(api, '<span class="text-sky-400 font-medium">$1</span>')
    .replace(strings, '<span class="text-emerald-400">$1</span>')
    .replace(digits, '<span class="text-amber-400">$1</span>')
    .replace(comments, '<span class="text-slate-500 italic">$1</span>');
  
  return escaped;
}
