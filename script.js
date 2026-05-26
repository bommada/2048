const BOARD_SIZE = 4;
const boardElement = document.getElementById('board');
const scoreElement = document.getElementById('scoreValue');
const bestElement = document.getElementById('bestValue');
const statusElement = document.getElementById('statusText');
const restartButton = document.getElementById('restartBtn');

let board = Array.from({ length: BOARD_SIZE }, () => Array(BOARD_SIZE).fill(0));
let score = 0;
let bestScore = Number(localStorage.getItem('2048-best-score') || 0);
let gameOver = false;
let touchStart = null;

function updateBestScore() {
  bestElement.textContent = bestScore;
}

function setStatus(message) {
  statusElement.textContent = message;
}

function createTileElement(value, row, col) {
  const tile = document.createElement('div');
  tile.className = 'tile';
  tile.dataset.value = String(value);
  tile.textContent = value;
  tile.style.gridRowStart = row + 1;
  tile.style.gridColumnStart = col + 1;
  return tile;
}

function renderBoard() {
  boardElement.innerHTML = '';

  for (let row = 0; row < BOARD_SIZE; row++) {
    for (let col = 0; col < BOARD_SIZE; col++) {
      const value = board[row][col];
      if (value) {
        boardElement.appendChild(createTileElement(value, row, col));
      }
    }
  }

  scoreElement.textContent = score;
  bestScore = Math.max(bestScore, score);
  localStorage.setItem('2048-best-score', String(bestScore));
  updateBestScore();

  if (gameOver) {
    setStatus('Game over! Press New Game to try again.');
  } else if (!hasMoves()) {
    setStatus('No moves left. Press New Game to restart.');
  } else {
    setStatus('Make your next move.');
  }
}

function resetBoard() {
  board = Array.from({ length: BOARD_SIZE }, () => Array(BOARD_SIZE).fill(0));
  score = 0;
  gameOver = false;
  addRandomTile();
  addRandomTile();
  renderBoard();
  setStatus('Make your first move.');
}

function addRandomTile() {
  const emptyCells = [];

  for (let row = 0; row < BOARD_SIZE; row++) {
    for (let col = 0; col < BOARD_SIZE; col++) {
      if (board[row][col] === 0) {
        emptyCells.push([row, col]);
      }
    }
  }

  if (!emptyCells.length) {
    return;
  }

  const [row, col] = emptyCells[Math.floor(Math.random() * emptyCells.length)];
  board[row][col] = Math.random() < 0.9 ? 2 : 4;
}

function cloneBoard(source) {
  return source.map((row) => [...row]);
}

function transpose(source) {
  return source[0].map((_, colIndex) => source.map((row) => row[colIndex]));
}

function reverseRows(source) {
  return source.map((row) => [...row].reverse());
}

function compressRow(row) {
  const values = row.filter(Boolean);
  const merged = [];

  for (let index = 0; index < values.length; index++) {
    if (values[index] === values[index + 1]) {
      merged.push(values[index] * 2);
      score += values[index] * 2;
      index++;
    } else {
      merged.push(values[index]);
    }
  }

  while (merged.length < BOARD_SIZE) {
    merged.push(0);
  }

  return merged;
}

function moveBoard(direction) {
  if (gameOver) {
    return;
  }

  const previousBoard = cloneBoard(board);

  if (direction === 'left') {
    board = board.map((row) => compressRow(row));
  }

  if (direction === 'right') {
    board = reverseRows(board).map((row) => compressRow(row));
    board = reverseRows(board);
  }

  if (direction === 'up') {
    board = transpose(board);
    board = board.map((row) => compressRow(row));
    board = transpose(board);
  }

  if (direction === 'down') {
    board = transpose(board);
    board = reverseRows(board).map((row) => compressRow(row));
    board = reverseRows(board);
    board = transpose(board);
  }

  if (JSON.stringify(board) !== JSON.stringify(previousBoard)) {
    addRandomTile();
  }

  if (!hasMoves()) {
    gameOver = true;
  }

  renderBoard();
}

function hasMoves() {
  for (let row = 0; row < BOARD_SIZE; row++) {
    for (let col = 0; col < BOARD_SIZE; col++) {
      if (board[row][col] === 0) {
        return true;
      }
      if (row < BOARD_SIZE - 1 && board[row][col] === board[row + 1][col]) {
        return true;
      }
      if (col < BOARD_SIZE - 1 && board[row][col] === board[row][col + 1]) {
        return true;
      }
    }
  }

  return false;
}

function handleKeyDown(event) {
  switch (event.key) {
    case 'ArrowLeft':
      event.preventDefault();
      moveBoard('left');
      break;
    case 'ArrowRight':
      event.preventDefault();
      moveBoard('right');
      break;
    case 'ArrowUp':
      event.preventDefault();
      moveBoard('up');
      break;
    case 'ArrowDown':
      event.preventDefault();
      moveBoard('down');
      break;
  }
}

function handleTouchStart(event) {
  touchStart = event.touches[0];
}

function handleTouchEnd(event) {
  if (!touchStart) {
    return;
  }

  const touchEnd = event.changedTouches[0];
  const deltaX = touchEnd.clientX - touchStart.clientX;
  const deltaY = touchEnd.clientY - touchStart.clientY;

  if (Math.abs(deltaX) < 30 && Math.abs(deltaY) < 30) {
    touchStart = null;
    return;
  }

  if (Math.abs(deltaX) > Math.abs(deltaY)) {
    moveBoard(deltaX > 0 ? 'right' : 'left');
  } else {
    moveBoard(deltaY > 0 ? 'down' : 'up');
  }

  touchStart = null;
}

restartButton.addEventListener('click', resetBoard);
window.addEventListener('keydown', handleKeyDown);
window.addEventListener('touchstart', handleTouchStart, { passive: true });
window.addEventListener('touchend', handleTouchEnd, { passive: true });

resetBoard();
