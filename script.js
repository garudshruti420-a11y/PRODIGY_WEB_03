// Simple, robust Tic-Tac-Toe with Minimax AI, sounds, scoreboard, win-line and flip.
// Paste into script.js and open index.html

(() => {
  // DOM
  const boardEl = document.getElementById('board');
  const cells = Array.from(document.querySelectorAll('.cell'));
  const statusEl = document.getElementById('status');
  const pvpBtn = document.getElementById('pvpBtn');
  const aiBtn = document.getElementById('aiBtn');
  const nextBtn = document.getElementById('nextBtn');
  const resetBtn = document.getElementById('resetBtn');
  const scoreXEl = document.getElementById('scoreX');
  const scoreOEl = document.getElementById('scoreO');
  const scoreDEl = document.getElementById('scoreD');
  const winLine = document.getElementById('winLine');

  // Game
  let board = Array(9).fill('');
  let current = 'X';
  let gameActive = true;
  let mode = 'pvp';       // 'pvp' or 'ai'
  let userPlays = 'X';    // when mode==='ai'
  const winPatterns = [
    [0,1,2],[3,4,5],[6,7,8],
    [0,3,6],[1,4,7],[2,5,8],
    [0,4,8],[2,4,6]
  ];

  // Scores (localStorage)
  const SCORE_KEY = 'tictactoe-neon-scores-v1';
  let scores = loadScores();

  // Audio (WebAudio)
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  const audioCtx = AudioCtx ? new AudioCtx() : null;
  function tone(freq, dur=0.06, type='sine', gain=0.06){
    if(!audioCtx) return;
    const o = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.value = gain;
    o.connect(g); g.connect(audioCtx.destination);
    o.start();
    g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + dur);
    o.stop(audioCtx.currentTime + dur + 0.02);
  }
  function playPlace(){ tone(520,0.08,'square',0.09); }
  function playClick(){ tone(880,0.04,'sine',0.06); }
  function playWin(){ tone(980,0.14,'sine',0.12); tone(660,0.12,'sine',0.1); }
  function playDraw(){ tone(320,0.12,'sine',0.08); }

  // Init UI
  function init(){
    cells.forEach(c => {
      c.innerHTML = `<div class="cell-inner"><div class="symbol"></div></div>`;
      c.classList.remove('placed','win-pulse');
      c.addEventListener('click', onCellClick);
    });
    document.querySelectorAll('input[name="starter"]').forEach(r=> r.addEventListener('change', e => {
      userPlays = e.target.value;
      resetBoard();
    }));
    pvpBtn.addEventListener('click', ()=> setMode('pvp'));
    aiBtn.addEventListener('click', ()=> setMode('ai'));
    nextBtn.addEventListener('click', nextRound);
    resetBtn.addEventListener('click', resetScores);

    updateScoresUI();
    resetBoard();
    setMode('pvp');
  }

  function setMode(m){
    mode = m;
    pvpBtn.classList.toggle('active', m==='pvp');
    aiBtn.classList.toggle('active', m==='ai');
    resetBoard();
    updateStatus();
  }

  function resetBoard(){
    board = Array(9).fill('');
    gameActive = true;
    current = 'X';
    clearWinLine();
    cells.forEach(c => {
      c.classList.remove('placed','win-pulse');
      const sym = c.querySelector('.symbol');
      sym.textContent = '';
      sym.className = 'symbol';
    });
    updateStatus();
    // If AI mode and user chose O, let AI (X) play first
    if(mode==='ai' && userPlays === 'O'){
      setTimeout(()=> {
        const i = bestMove(board, 'X');
        makeMove(i, 'X', true);
      }, 300);
    }
  }

  function onCellClick(e){
    if(!gameActive) return;
    const idx = Number(e.currentTarget.dataset.index);
    if(board[idx] !== '') return;

    if(mode==='ai'){
      if(current !== userPlays) return; // not user's turn
      makeMove(idx, current);
    } else {
      makeMove(idx, current);
    }
  }

  function makeMove(idx, mark, isAI=false){
    if(board[idx] !== '' || !gameActive) return;
    board[idx] = mark;
    paintCell(idx, mark);
    playPlace();

    const winPattern = findWinningPattern(board, mark);
    if(winPattern){
      gameActive = false;
      announceWin(mark, winPattern);
      updateScore(mark);
      return;
    }
    if(!board.includes('')){
      gameActive = false;
      announceDraw();
      updateScore('D');
      return;
    }
    // switch
    current = (mark === 'X') ? 'O' : 'X';
    updateStatus();

    // AI move if needed
    if(mode==='ai' && current !== userPlays && gameActive){
      setTimeout(()=> {
        const aiIndex = bestMove(board, current);
        makeMove(aiIndex, current, true);
      }, 300 + Math.random()*200);
    }
  }

  function paintCell(idx, mark){
    const c = cells[idx];
    const sym = c.querySelector('.symbol');
    sym.textContent = mark;
    sym.classList.add(mark.toLowerCase());
    // flip effect
    c.classList.add('placed');
  }

  function updateStatus(){
    if(!gameActive) return;
    if(mode==='ai'){
      if(current === userPlays) statusEl.textContent = `${current}'s Turn — You`;
      else statusEl.textContent = `${current}'s Turn — AI`;
    } else {
      statusEl.textContent = `${current}'s Turn`;
    }
  }

  function announceWin(mark, pattern){
    statusEl.textContent = `${mark} Wins!`;
    playWin();
    drawWinLine(pattern);
    pattern.forEach(i => cells[i].classList.add('win-pulse'));
    updateScoresUI();
  }

  function announceDraw(){
    statusEl.textContent = `It's a Draw!`;
    playDraw();
    updateScoresUI();
  }

  // Score storage
  function loadScores(){
    try {
      const raw = localStorage.getItem(SCORE_KEY);
      if(raw) return JSON.parse(raw);
    } catch(e){}
    return { X:0, O:0, D:0 };
  }
  function saveScores(){
    try{ localStorage.setItem(SCORE_KEY, JSON.stringify(scores)); }catch(e){}
  }
  function updateScore(mark){
    if(mark === 'D') scores.D++;
    else if(mark === 'X') scores.X++;
    else if(mark === 'O') scores.O++;
    saveScores();
  }
  function updateScoresUI(){
    scoreXEl.textContent = scores.X;
    scoreOEl.textContent = scores.O;
    scoreDEl.textContent = scores.D;
  }
  function resetScores(){
    scores = { X:0, O:0, D:0 };
    saveScores();
    updateScoresUI();
    resetBoard();
  }
  function nextRound(){
    resetBoard();
    statusEl.textContent = 'Next Round — ' + (mode==='ai' ? `${userPlays} starts` : `${current}'s Turn`);
  }

  // Win detection
  function findWinningPattern(b, mark){
    for(const p of winPatterns){
      if(b[p[0]]===mark && b[p[1]]===mark && b[p[2]]===mark) return p;
    }
    return null;
  }

  // SVG win line (uses fixed 330 viewBox)
  function drawWinLine(pattern){
    const size = 330;
    const cell = size/3;
    const centre = i => {
      const r = Math.floor(i/3), c = i%3;
      return [c*cell + cell/2, r*cell + cell/2];
    };
    const [x1,y1] = centre(pattern[0]);
    const [x2,y2] = centre(pattern[2]);
    winLine.setAttribute('x1', x1);
    winLine.setAttribute('y1', y1);
    winLine.setAttribute('x2', x2);
    winLine.setAttribute('y2', y2);
    // reveal with CSS class
    winLine.classList.remove('hidden-line');
    winLine.classList.add('win-line-visible');
  }

  function clearWinLine(){
    winLine.classList.remove('win-line-visible');
    winLine.classList.add('hidden-line');
    // reset dash offset for next animation
    winLine.style.strokeDashoffset = 500;
  }

  /* ---------------- Minimax AI ---------------- */
  function bestMove(boardState, player){
    const empties = boardState.map((v,i) => v===''?i:null).filter(v=>v!==null);
    if(empties.length === 9) return 4; // pick center if first
    let bestScore = (player === 'O') ? -Infinity : Infinity;
    let move = empties[0];
    for(const i of empties){
      boardState[i] = player;
      const score = minimax(boardState, 0, player === 'X' ? false : true); // maximize for O
      boardState[i] = '';
      if(player === 'O'){
        if(score > bestScore){ bestScore = score; move = i; }
      } else {
        if(score < bestScore){ bestScore = score; move = i; }
      }
    }
    return move;
  }

  function minimax(b, depth, isMaximizing){
    const winner = evaluate(b);
    if(winner !== null){
      if(winner === 'X') return -10 + depth;
      if(winner === 'O') return 10 - depth;
      if(winner === 'D') return 0;
    }
    const empties = b.map((v,i) => v===''?i:null).filter(v=>v!==null);
    if(isMaximizing){
      let best = -Infinity;
      for(const i of empties){
        b[i] = 'O';
        const val = minimax(b, depth+1, false);
        b[i] = '';
        best = Math.max(best, val);
      }
      return best;
    } else {
      let best = Infinity;
      for(const i of empties){
        b[i] = 'X';
        const val = minimax(b, depth+1, true);
        b[i] = '';
        best = Math.min(best, val);
      }
      return best;
    }
  }

  function evaluate(b){
    for(const p of winPatterns){
      if(b[p[0]] && b[p[0]] === b[p[1]] && b[p[1]] === b[p[2]]) return b[p[0]];
    }
    if(!b.includes('')) return 'D';
    return null;
  }

  // Start
  init();

})();
