import react from '@vitejs/plugin-react'
import type { Plugin } from 'vite'
import { defineConfig } from 'vite'

type LeaderboardEntry = {
  rank: number
  name: string
  time: string
  rating: number
}

const names = [
  'AikoZen',
  'RuneQ',
  'MiraLoop',
  'GridMonk',
  'ZedPulse',
  'NovaMint',
  'IrisFold',
  'HexBloom',
  'KiteZero',
  'TeraFox',
  'CodaRay',
  'NimVale',
]

const hash = (value: string): number =>
  value.split('').reduce((acc, ch) => (acc * 33 + ch.charCodeAt(0)) >>> 0, 5381)

const createMockEntries = (date: string, difficulty: string): LeaderboardEntry[] => {
  const seed = hash(`${date}:${difficulty}`)
  const difficultyBoost: Record<string, number> = {
    Easy: 0,
    Medium: 30,
    Hard: 70,
    Expert: 120,
    Master: 180,
  }

  const baseRating = 2320 + (difficultyBoost[difficulty] ?? 0)
  const baseSeconds = 125 + Math.floor(seed % 20)

  return Array.from({ length: 10 }, (_, i) => {
    const rank = i + 1
    const rating = baseRating + 220 - i * 24 + Number((seed >> (i % 8)) & 0xf)
    const totalSeconds = baseSeconds + i * 7 + Number((seed >> ((i + 3) % 8)) & 0x7)
    const mm = String(Math.floor(totalSeconds / 60)).padStart(2, '0')
    const ss = String(totalSeconds % 60).padStart(2, '0')

    return {
      rank,
      name: names[(i + (seed % names.length)) % names.length],
      time: `${mm}:${ss}`,
      rating,
    }
  })
}

const leaderboardMockPlugin = (): Plugin => ({
  name: 'leaderboard-mock-api',
  configureServer(server) {
    server.middlewares.use('/api/leaderboard', (req, res, next) => {
      if (!req.url) {
        next()
        return
      }

      const requestUrl = new URL(req.url, 'http://localhost')
      const date = requestUrl.searchParams.get('date') ?? new Date().toISOString().slice(0, 10)
      const difficulty = requestUrl.searchParams.get('difficulty') ?? 'Easy'

      const payload = {
        entries: createMockEntries(date, difficulty),
        source: 'vite-mock',
      }

      res.setHeader('Content-Type', 'application/json')
      res.statusCode = 200
      res.end(JSON.stringify(payload))
    })
  },
})

export default defineConfig({
  plugins: [react(), leaderboardMockPlugin()],
})
