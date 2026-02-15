import { useEffect, useMemo, useState } from 'react'
import './App.css'

type CellState = {
  value: number | null
  notes: number[]
}

type Position = {
  row: number
  col: number
}

type Snapshot = {
  grid: CellState[][]
  mistakes: number
}

type Difficulty = 'Easy' | 'Medium' | 'Hard' | 'Expert' | 'Master'

type Puzzle = {
  puzzle: number[][]
  solution: number[][]
}

type LeaderboardEntry = {
  rank: number
  name: string
  time: string
  rating: number
}

type PersistedState = {
  grid: CellState[][]
  selected: Position
  mistakes: number
  seconds: number
  notesMode: boolean
}

const SOLUTION = [
  [5, 3, 4, 6, 7, 8, 9, 1, 2],
  [6, 7, 2, 1, 9, 5, 3, 4, 8],
  [1, 9, 8, 3, 4, 2, 5, 6, 7],
  [8, 5, 9, 7, 6, 1, 4, 2, 3],
  [4, 2, 6, 8, 5, 3, 7, 9, 1],
  [7, 1, 3, 9, 2, 4, 8, 5, 6],
  [9, 6, 1, 5, 3, 7, 2, 8, 4],
  [2, 8, 7, 4, 1, 9, 6, 3, 5],
  [3, 4, 5, 2, 8, 6, 1, 7, 9],
]

const DIFFICULTIES: Difficulty[] = ['Easy', 'Medium', 'Hard', 'Expert', 'Master']

const DAY_KEY = new Date().toISOString().slice(0, 10)

const fallbackLeaderboard: LeaderboardEntry[] = [
  { rank: 1, name: 'AikoZen', time: '02:11', rating: 2540 },
  { rank: 2, name: 'RuneQ', time: '02:18', rating: 2493 },
  { rank: 3, name: 'MiraLoop', time: '02:20', rating: 2488 },
  { rank: 4, name: 'GridMonk', time: '02:27', rating: 2441 },
  { rank: 5, name: 'ZedPulse', time: '02:32', rating: 2420 },
]

const maskSets: Record<Difficulty, number[][]> = {
  Easy: [
    [0, 1],
    [0, 2],
    [0, 3],
    [0, 5],
    [1, 1],
    [1, 2],
    [1, 6],
    [2, 0],
    [2, 3],
    [2, 4],
    [3, 1],
    [3, 2],
    [3, 7],
    [4, 1],
    [4, 4],
    [4, 7],
    [5, 1],
    [5, 3],
    [5, 6],
    [6, 2],
    [6, 4],
    [6, 5],
    [7, 0],
    [7, 1],
    [7, 7],
    [8, 3],
    [8, 5],
    [8, 6],
  ],
  Medium: [
    [0, 1], [0, 2], [0, 3], [0, 5], [0, 7],
    [1, 1], [1, 2], [1, 6], [1, 7],
    [2, 0], [2, 3], [2, 4], [2, 5], [2, 8],
    [3, 1], [3, 2], [3, 3], [3, 6], [3, 7],
    [4, 1], [4, 2], [4, 4], [4, 6], [4, 7],
    [5, 1], [5, 2], [5, 3], [5, 5], [5, 7],
    [6, 0], [6, 2], [6, 4], [6, 5], [6, 8],
    [7, 0], [7, 1], [7, 2], [7, 6], [7, 7],
    [8, 0], [8, 3], [8, 5], [8, 6],
  ],
  Hard: [
    [0, 0], [0, 1], [0, 2], [0, 3], [0, 5], [0, 7], [0, 8],
    [1, 1], [1, 2], [1, 4], [1, 6], [1, 7],
    [2, 0], [2, 2], [2, 3], [2, 4], [2, 5], [2, 8],
    [3, 1], [3, 2], [3, 3], [3, 5], [3, 6], [3, 7],
    [4, 1], [4, 2], [4, 4], [4, 6], [4, 7],
    [5, 1], [5, 2], [5, 3], [5, 5], [5, 6], [5, 7],
    [6, 0], [6, 2], [6, 3], [6, 4], [6, 5], [6, 8],
    [7, 0], [7, 1], [7, 2], [7, 6], [7, 7],
    [8, 0], [8, 1], [8, 3], [8, 5], [8, 6], [8, 8],
  ],
  Expert: [
    [0, 0], [0, 1], [0, 2], [0, 3], [0, 5], [0, 6], [0, 7], [0, 8],
    [1, 1], [1, 2], [1, 4], [1, 6], [1, 7], [1, 8],
    [2, 0], [2, 2], [2, 3], [2, 4], [2, 5], [2, 6], [2, 8],
    [3, 1], [3, 2], [3, 3], [3, 5], [3, 6], [3, 7],
    [4, 1], [4, 2], [4, 4], [4, 6], [4, 7],
    [5, 1], [5, 2], [5, 3], [5, 5], [5, 6], [5, 7],
    [6, 0], [6, 2], [6, 3], [6, 4], [6, 5], [6, 8],
    [7, 0], [7, 1], [7, 2], [7, 6], [7, 7],
    [8, 0], [8, 1], [8, 2], [8, 3], [8, 5], [8, 6], [8, 8],
  ],
  Master: [
    [0, 0], [0, 1], [0, 2], [0, 3], [0, 5], [0, 6], [0, 7], [0, 8],
    [1, 0], [1, 1], [1, 2], [1, 4], [1, 6], [1, 7], [1, 8],
    [2, 0], [2, 1], [2, 2], [2, 3], [2, 4], [2, 5], [2, 6], [2, 8],
    [3, 1], [3, 2], [3, 3], [3, 5], [3, 6], [3, 7],
    [4, 1], [4, 2], [4, 4], [4, 6], [4, 7],
    [5, 1], [5, 2], [5, 3], [5, 5], [5, 6], [5, 7],
    [6, 0], [6, 2], [6, 3], [6, 4], [6, 5], [6, 6], [6, 8],
    [7, 0], [7, 1], [7, 2], [7, 6], [7, 7], [7, 8],
    [8, 0], [8, 1], [8, 2], [8, 3], [8, 5], [8, 6], [8, 7], [8, 8],
  ],
}

const buildPuzzle = (difficulty: Difficulty): Puzzle => {
  const puzzle = SOLUTION.map((row) => [...row])
  for (const [r, c] of maskSets[difficulty]) {
    puzzle[r][c] = 0
  }
  return { puzzle, solution: SOLUTION }
}

const cloneGrid = (grid: CellState[][]): CellState[][] =>
  grid.map((row) => row.map((cell) => ({ value: cell.value, notes: [...cell.notes] })))

const gridFromPuzzle = (puzzle: number[][]): CellState[][] =>
  puzzle.map((row) =>
    row.map((value) => ({
      value: value === 0 ? null : value,
      notes: [],
    })),
  )

const hashDay = (input: string): number =>
  input.split('').reduce((acc, ch) => acc * 31 + ch.charCodeAt(0), 7)

const firstEditableCell = (givens: boolean[][]): Position => {
  for (let row = 0; row < 9; row += 1) {
    for (let col = 0; col < 9; col += 1) {
      if (!givens[row][col]) return { row, col }
    }
  }
  return { row: 0, col: 0 }
}

const isSameBox = (a: Position, b: Position): boolean =>
  Math.floor(a.row / 3) === Math.floor(b.row / 3) && Math.floor(a.col / 3) === Math.floor(b.col / 3)

const formatTime = (seconds: number): string => {
  const mm = String(Math.floor(seconds / 60)).padStart(2, '0')
  const ss = String(seconds % 60).padStart(2, '0')
  return `${mm}:${ss}`
}

const storageKey = (difficulty: Difficulty): string => `sudoku-arena:${DAY_KEY}:${difficulty}`

function App() {
  const seededDifficulty = useMemo(() => {
    const idx = Math.abs(hashDay(DAY_KEY)) % DIFFICULTIES.length
    return DIFFICULTIES[idx]
  }, [])

  const [difficulty, setDifficulty] = useState<Difficulty>(seededDifficulty)

  const currentPuzzle = useMemo(() => buildPuzzle(difficulty), [difficulty])
  const givens = useMemo(
    () => currentPuzzle.puzzle.map((row) => row.map((value) => value !== 0)),
    [currentPuzzle],
  )

  const [grid, setGrid] = useState<CellState[][]>(() => gridFromPuzzle(currentPuzzle.puzzle))
  const [selected, setSelected] = useState<Position>(() => firstEditableCell(givens))
  const [mistakes, setMistakes] = useState(0)
  const [seconds, setSeconds] = useState(0)
  const [notesMode, setNotesMode] = useState(false)
  const [history, setHistory] = useState<Snapshot[]>([])
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>(fallbackLeaderboard)
  const [leaderboardLoading, setLeaderboardLoading] = useState(false)

  const gameStatus = useMemo(() => {
    if (mistakes >= 3) return 'failed'
    const solved = grid.every((row, r) => row.every((cell, c) => cell.value === currentPuzzle.solution[r][c]))
    return solved ? 'solved' : 'playing'
  }, [grid, mistakes, currentPuzzle])

  const score = useMemo(() => {
    const correctCount = grid.flat().filter((cell, i) => {
      const row = Math.floor(i / 9)
      const col = i % 9
      return cell.value === currentPuzzle.solution[row][col]
    }).length
    const multipliers: Record<Difficulty, number> = {
      Easy: 1,
      Medium: 1.2,
      Hard: 1.4,
      Expert: 1.7,
      Master: 2,
    }
    return Math.max(0, Math.floor((correctCount * 12 - mistakes * 25 - Math.floor(seconds / 8)) * multipliers[difficulty]))
  }, [grid, mistakes, seconds, currentPuzzle, difficulty])

  useEffect(() => {
    const raw = localStorage.getItem(storageKey(difficulty))
    if (!raw) {
      setGrid(gridFromPuzzle(currentPuzzle.puzzle))
      setSelected(firstEditableCell(givens))
      setMistakes(0)
      setSeconds(0)
      setNotesMode(false)
      setHistory([])
      return
    }

    try {
      const saved = JSON.parse(raw) as PersistedState
      setGrid(saved.grid)
      setSelected(saved.selected)
      setMistakes(saved.mistakes)
      setSeconds(saved.seconds)
      setNotesMode(saved.notesMode)
      setHistory([])
    } catch {
      setGrid(gridFromPuzzle(currentPuzzle.puzzle))
      setSelected(firstEditableCell(givens))
      setMistakes(0)
      setSeconds(0)
      setNotesMode(false)
      setHistory([])
    }
  }, [difficulty, currentPuzzle, givens])

  useEffect(() => {
    const payload: PersistedState = { grid, selected, mistakes, seconds, notesMode }
    localStorage.setItem(storageKey(difficulty), JSON.stringify(payload))
  }, [grid, selected, mistakes, seconds, notesMode, difficulty])

  useEffect(() => {
    if (gameStatus !== 'playing') return
    const timer = setInterval(() => setSeconds((prev) => prev + 1), 1000)
    return () => clearInterval(timer)
  }, [gameStatus])

  useEffect(() => {
    const fetchLeaderboard = async () => {
      setLeaderboardLoading(true)
      try {
        const response = await fetch(`/api/leaderboard?date=${DAY_KEY}&difficulty=${difficulty}`)
        if (!response.ok) throw new Error('Leaderboard API unavailable')
        const data = (await response.json()) as { entries?: LeaderboardEntry[] }
        if (!data.entries || data.entries.length === 0) throw new Error('No leaderboard entries')
        setLeaderboard(data.entries.slice(0, 10))
      } catch {
        setLeaderboard(fallbackLeaderboard)
      } finally {
        setLeaderboardLoading(false)
      }
    }

    void fetchLeaderboard()
  }, [difficulty])

  const moveSelection = (arrow: string) => {
    setSelected((prev) => {
      const next = { ...prev }
      if (arrow === 'ArrowUp') next.row = (prev.row + 8) % 9
      if (arrow === 'ArrowDown') next.row = (prev.row + 1) % 9
      if (arrow === 'ArrowLeft') next.col = (prev.col + 8) % 9
      if (arrow === 'ArrowRight') next.col = (prev.col + 1) % 9
      return next
    })
  }

  const pushHistory = (nextGrid: CellState[][], nextMistakes: number) => {
    setHistory((prev) => [...prev, { grid: cloneGrid(nextGrid), mistakes: nextMistakes }])
  }

  const placeNumber = (value: number) => {
    const { row, col } = selected
    if (givens[row][col] || gameStatus !== 'playing') return

    const nextGrid = cloneGrid(grid)
    const cell = nextGrid[row][col]
    const isSameWrong = cell.value === value && value !== currentPuzzle.solution[row][col]
    if (isSameWrong) return

    if (notesMode && cell.value === null) {
      pushHistory(grid, mistakes)
      cell.notes = cell.notes.includes(value)
        ? cell.notes.filter((note) => note !== value)
        : [...cell.notes, value].sort((a, b) => a - b)
      setGrid(nextGrid)
      return
    }

    if (notesMode && cell.value !== null) return

    pushHistory(grid, mistakes)
    cell.value = value
    cell.notes = []

    const wrongInput = value !== currentPuzzle.solution[row][col]
    setGrid(nextGrid)
    if (wrongInput) setMistakes((prev) => prev + 1)
  }

  const eraseCell = () => {
    const { row, col } = selected
    if (givens[row][col] || gameStatus !== 'playing') return

    const target = grid[row][col]
    if (target.value === null && target.notes.length === 0) return

    pushHistory(grid, mistakes)
    const nextGrid = cloneGrid(grid)
    nextGrid[row][col] = { value: null, notes: [] }
    setGrid(nextGrid)
  }

  const applyHint = () => {
    const { row, col } = selected
    if (givens[row][col] || gameStatus !== 'playing') return

    pushHistory(grid, mistakes)
    const nextGrid = cloneGrid(grid)
    nextGrid[row][col] = { value: currentPuzzle.solution[row][col], notes: [] }
    setGrid(nextGrid)
  }

  const undo = () => {
    if (history.length === 0 || gameStatus !== 'playing') return
    const prev = history[history.length - 1]
    setGrid(prev.grid)
    setMistakes(prev.mistakes)
    setHistory((stack) => stack.slice(0, -1))
  }

  const resetCurrentDifficulty = () => {
    localStorage.removeItem(storageKey(difficulty))
    setGrid(gridFromPuzzle(currentPuzzle.puzzle))
    setSelected(firstEditableCell(givens))
    setMistakes(0)
    setSeconds(0)
    setNotesMode(false)
    setHistory([])
  }

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (gameStatus !== 'playing') return

      if (event.key >= '1' && event.key <= '9') {
        event.preventDefault()
        placeNumber(Number(event.key))
      }

      if (event.key === 'Backspace' || event.key === 'Delete') {
        event.preventDefault()
        eraseCell()
      }

      if (event.key.toLowerCase() === 'n') {
        event.preventDefault()
        setNotesMode((prev) => !prev)
      }

      if (event.key.startsWith('Arrow')) {
        event.preventDefault()
        moveSelection(event.key)
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  })

  return (
    <main className="arena-page">
      <header className="topbar">
        <div className="brand">Sudoku Arena Global</div>
        <nav className="tabs" aria-label="Game modes">
          <button className="tab active">Classic</button>
          <button className="tab">Killer</button>
          <button className="tab">Tournament</button>
          <button className="tab">Daily Cup</button>
        </nav>
      </header>

      <section className="difficulty-strip" aria-label="Difficulty selection">
        <span className="label">Difficulty</span>
        {DIFFICULTIES.map((mode) => (
          <button
            key={mode}
            className={`difficulty ${mode === difficulty ? 'active' : ''}`}
            onClick={() => setDifficulty(mode)}
          >
            {mode}
          </button>
        ))}
        <button className="difficulty" onClick={resetCurrentDifficulty}>Reset</button>
      </section>

      <section className="arena-layout">
        <aside className="panel left-panel">
          <h2>Player Stats</h2>
          <div className="metric"><span>Rating</span><strong>2,187</strong></div>
          <div className="metric"><span>Tier</span><strong>Gold II</strong></div>
          <div className="metric"><span>Global Rank</span><strong>#12,839</strong></div>
          <div className="metric"><span>Country Rank</span><strong>#241 US</strong></div>
          <div className="metric"><span>Age Group</span><strong>#903 (26-40)</strong></div>
          <div className="metric"><span>Daily Seed</span><strong>{DAY_KEY}</strong></div>
        </aside>

        <section className="center-stage" aria-label="Sudoku game board">
          <div className="board-meta">
            <div><span>Mistakes</span><strong>{mistakes}/3</strong></div>
            <div><span>Score</span><strong>{score}</strong></div>
            <div><span>Time</span><strong>{formatTime(seconds)}</strong></div>
          </div>

          <div className="sudoku-grid" role="grid" aria-label="9 by 9 Sudoku grid">
            {grid.flat().map((cell, i) => {
              const row = Math.floor(i / 9)
              const col = i % 9
              const thickBottom = (row + 1) % 3 === 0 && row !== 8
              const thickRight = (col + 1) % 3 === 0 && col !== 8
              const isSelected = selected.row === row && selected.col === col
              const isRelated = selected.row === row || selected.col === col || isSameBox(selected, { row, col })
              const hasConflict = cell.value !== null && cell.value !== currentPuzzle.solution[row][col]

              return (
                <button
                  key={`r${row}c${col}`}
                  role="gridcell"
                  onClick={() => setSelected({ row, col })}
                  className={`cell ${isSelected ? 'selected' : ''} ${isRelated ? 'related' : ''} ${givens[row][col] ? 'given' : ''} ${hasConflict ? 'conflict' : ''}`}
                  style={{
                    borderRightWidth: thickRight ? 3 : 1,
                    borderBottomWidth: thickBottom ? 3 : 1,
                  }}
                  aria-label={`Row ${row + 1} Column ${col + 1}`}
                  aria-selected={isSelected}
                >
                  {cell.value ?? (cell.notes.length > 0 ? <span className="notes">{cell.notes.join(' ')}</span> : '')}
                </button>
              )
            })}
          </div>

          <div className="controls">
            <button className="utility" onClick={undo} disabled={history.length === 0 || gameStatus !== 'playing'}>Undo</button>
            <button className="utility" onClick={eraseCell} disabled={gameStatus !== 'playing'}>Erase</button>
            <button className={`utility ${notesMode ? 'active' : ''}`} onClick={() => setNotesMode((prev) => !prev)} disabled={gameStatus !== 'playing'}>Notes</button>
            <button className="utility" onClick={applyHint} disabled={gameStatus !== 'playing'}>Hint</button>
          </div>

          <div className="keypad" aria-label="Number pad">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
              <button key={n} className="key" onClick={() => placeNumber(n)} disabled={gameStatus !== 'playing'}>{n}</button>
            ))}
          </div>

          {gameStatus === 'failed' ? <p className="status status-loss">Round ended: 3 mistakes reached.</p> : null}
          {gameStatus === 'solved' ? <p className="status status-win">Puzzle solved. Tournament score locked.</p> : null}
        </section>

        <aside className="panel right-panel">
          <h2>Live Leaderboard</h2>
          <p className="sub">Daily Global Tournament {leaderboardLoading ? '(syncing...)' : ''}</p>
          <div className="leader-head">
            <span>#</span><span>Player</span><span>Time</span><span>Rating</span>
          </div>
          {leaderboard.map((entry) => (
            <div key={entry.rank} className="leader-row">
              <span>{entry.rank}</span>
              <span>{entry.name}</span>
              <span>{entry.time}</span>
              <span>{entry.rating}</span>
            </div>
          ))}
          <div className="you-row">
            <span>Your Rank</span>
            <strong>#241 US</strong>
          </div>
        </aside>
      </section>
    </main>
  )
}

export default App
