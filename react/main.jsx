const { useCallback, useEffect, useMemo, useRef, useState } = React;

const BOARD_SIZE = 4;
const STORAGE_KEY = '2048-react-best';

const emptyBoard = () => Array.from({ length: BOARD_SIZE }, () => Array(BOARD_SIZE).fill(0));

const createStartingBoard = () => {
  const board = emptyBoard();
  const first = randomEmptyCell(board);
  const second = randomEmptyCell(board, first);

  if (!first || !second) {
    return board;
  }

  board[first.row][first.col] = 2;
  board[second.row][second.col] = 2;
  return board;
};

function randomEmptyCell(board, blocked = null) {
  const empty = [];

  for (let row = 0; row < BOARD_SIZE; row++) {
    for (let col = 0; col < BOARD_SIZE; col++) {
      if (board[row][col] === 0 && !(blocked && blocked.row === row && blocked.col === col)) {
        empty.push({ row, col });
      }
    }
  }

  if (!empty.length) {
    return null;
  }

  return empty[Math.floor(Math.random() * empty.length)];
}

function cloneBoard(board) {
  return board.map((row) => [...row]);
}

function hasMoves(board) {
  for (let row = 0; row < BOARD_SIZE; row++) {
    for (let col = 0; col < BOARD_SIZE; col++) {
      const value = board[row][col];
      if (value === 0) {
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

function transpose(board) {
  return board[0].map((_, colIndex) => board.map((row) => row[colIndex]));
}

function reverseRows(board) {
  return board.map((row) => [...row].reverse());
}

function compressRow(row) {
  const filtered = row.filter(Boolean);
  const merged = [];

  for (let index = 0; index < filtered.length; index++) {
    if (filtered[index] === filtered[index + 1]) {
      merged.push(filtered[index] * 2);
      index++;
    } else {
      merged.push(filtered[index]);
    }
  }

  while (merged.length < BOARD_SIZE) {
    merged.push(0);
  }

  return merged;
}

function moveBoard(board, direction) {
  let next = cloneBoard(board);
  let moved = false;
  let gained = 0;

  if (direction === 'left') {
    next = next.map((row) => {
      const before = row.join(',');
      const after = compressRow(row).join(',');
      moved = moved || before !== after;
      const compressed = compressRow(row);
      for (let index = 0; index < compressed.length; index++) {
        const beforeValue = row[index];
        const afterValue = compressed[index];
        if (beforeValue !== afterValue) {
          if (afterValue > beforeValue) {
            gained += afterValue;
          }
        }
      }
      return compressed;
    });
  }

  if (direction === 'right') {
    next = reverseRows(next);
    next = next.map((row) => {
      const before = row.join(',');
      const compressed = compressRow(row);
      const after = compressed.join(',');
      moved = moved || before !== after;
      for (let index = 0; index < compressed.length; index++) {
        if (row[index] !== compressed[index]) {
          if (compressed[index] > row[index]) {
            gained += compressed[index];
          }
        }
      }
      return compressed;
    });
    next = reverseRows(next);
  }

  if (direction === 'up') {
    next = transpose(next);
    next = next.map((row) => {
      const before = row.join(',');
      const compressed = compressRow(row);
      const after = compressed.join(',');
      moved = moved || before !== after;
      for (let index = 0; index < compressed.length; index++) {
        if (row[index] !== compressed[index]) {
          if (compressed[index] > row[index]) {
            gained += compressed[index];
          }
        }
      }
      return compressed;
    });
    next = transpose(next);
  }

  if (direction === 'down') {
    next = transpose(next);
    next = reverseRows(next);
    next = next.map((row) => {
      const before = row.join(',');
      const compressed = compressRow(row);
      const after = compressed.join(',');
      moved = moved || before !== after;
      for (let index = 0; index < compressed.length; index++) {
        if (row[index] !== compressed[index]) {
          if (compressed[index] > row[index]) {
            gained += compressed[index];
          }
        }
      }
      return compressed;
    });
    next = reverseRows(next);
    next = transpose(next);
  }

  if (!moved) {
    return { board, scoreDelta: 0, moved: false };
  }

  const empty = randomEmptyCell(next);
  if (empty) {
    next[empty.row][empty.col] = Math.random() < 0.9 ? 2 : 4;
  }

  return { board: next, scoreDelta: gained, moved: true };
}

function determineStatus({ gameOver, won, hasMovesLeft }) {
  if (gameOver) {
    return { text: 'No more moves. Hit New Game to play again.', tone: 'lose' };
  }
  if (won) {
    return { text: 'You reached 2048! Keep going for a bigger score.', tone: 'win' };
  }
  if (!hasMovesLeft) {
    return { text: 'No moves left. Tap New Game to restart.', tone: 'lose' };
  }
  return { text: 'Drag the board, click the arrow buttons, or use your keyboard.', tone: 'neutral' };
}

function App() {
  const [board, setBoard] = useState(() => createStartingBoard());
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(() => Number(localStorage.getItem(STORAGE_KEY) || 0));
  const [won, setWon] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const touchStart = useRef(null);

  const hasMovesLeft = useMemo(() => hasMoves(board), [board]);
  const status = useMemo(() => determineStatus({ gameOver, won, hasMovesLeft }), [gameOver, won, hasMovesLeft]);

  const resetGame = useCallback(() => {
    setBoard(createStartingBoard());
    setScore(0);
    setWon(false);
    setGameOver(false);
  }, []);

  const applyMove = useCallback((direction) => {
    if (gameOver) {
      return;
    }

    const result = moveBoard(board, direction);
    if (!result.moved) {
      return;
    }

    const nextBoard = result.board;
    const nextScore = score + result.scoreDelta;
    const hit2048 = nextBoard.some((row) => row.includes(2048));

    setBoard(nextBoard);
    setScore(nextScore);
    setBest((previous) => Math.max(previous, nextScore));
    setWon((current) => current || hit2048);

    if (!hasMoves(nextBoard)) {
      setGameOver(true);
    }
  }, [board, gameOver, score]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, String(best));
  }, [best]);

  useEffect(() => {
    const onKeyDown = (event) => {
      const map = {
        ArrowUp: 'up',
        ArrowDown: 'down',
        ArrowLeft: 'left',
        ArrowRight: 'right'
      };

      const direction = map[event.key];
      if (direction) {
        event.preventDefault();
        applyMove(direction);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [applyMove]);

  const onPointerDown = (event) => {
    touchStart.current = { x: event.clientX, y: event.clientY };
  };

  const onPointerUp = (event) => {
    if (!touchStart.current) {
      return;
    }

    const deltaX = event.clientX - touchStart.current.x;
    const deltaY = event.clientY - touchStart.current.y;

    if (Math.abs(deltaX) < 18 && Math.abs(deltaY) < 18) {
      touchStart.current = null;
      return;
    }

    if (Math.abs(deltaX) > Math.abs(deltaY)) {
      applyMove(deltaX > 0 ? 'right' : 'left');
    } else {
      applyMove(deltaY > 0 ? 'down' : 'up');
    }

    touchStart.current = null;
  };

  return (
    <div className="app-shell">
      <div className="game-card">
        <div className="hero">
          <div className="hero-copy">
            <span className="badge">✦ React edition</span>
            <h1>2048 with a polished, mouse-first feel</h1>
            <p>
              A polished version of the classic puzzle with keyboard support, drag controls,
              and big tactile buttons for quick play on desktop and mobile.
            </p>
          </div>
          <div className="hero-actions">
            <button className="primary-btn" onClick={resetGame}>New Game</button>
            <button className="secondary-btn" onClick={() => applyMove('up')}>Quick move</button>
          </div>
        </div>

        <div className="content-grid">
          <div className="board-shell">
            <div className="board-header">
              <div>
                <h2>Play area</h2>
                <p>Use your mouse to drag or tap the arrow buttons.</p>
              </div>
            </div>

            <div
              className="board"
              onPointerDown={onPointerDown}
              onPointerUp={onPointerUp}
              aria-label="2048 board"
            >
              {board.flatMap((row, rowIndex) =>
                row.map((value, colIndex) => (
                  <React.Fragment key={`${rowIndex}-${colIndex}`}>
                    <div className="cell" />
                    {value ? (
                      <div
                        className={`tile tile-${value}`}
                        style={{ gridRowStart: rowIndex + 1, gridColumnStart: colIndex + 1 }}
                      >
                        {value}
                      </div>
                    ) : null}
                  </React.Fragment>
                ))
              )}
            </div>
          </div>

          <div className="side-panel">
            <div className={`status-banner ${status.tone}`}>
              {status.text}
            </div>

            <div className="stats-grid">
              <div className="stat-card">
                <span>Score</span>
                <strong>{score}</strong>
              </div>
              <div className="stat-card">
                <span>Best</span>
                <strong>{best}</strong>
              </div>
            </div>

            <div className="controls-card">
              <h3>Quick controls</h3>
              <div className="controls-grid">
                <div />
                <button className="direction-btn" onClick={() => applyMove('up')}>↑</button>
                <div />
                <button className="direction-btn" onClick={() => applyMove('left')}>←</button>
                <button className="direction-btn" onClick={() => applyMove('down')}>↓</button>
                <button className="direction-btn" onClick={() => applyMove('right')}>→</button>
              </div>
            </div>

            <div className="tip-card">
              <h3>Helpful tips</h3>
              <p>
                Dragging with the mouse works on the board itself, while the arrow buttons give
                you a quick click-based alternative. Keep an eye on the best score to beat your
                previous run.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<App />);
