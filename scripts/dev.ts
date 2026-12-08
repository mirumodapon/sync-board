// pnpm dev [app...]: starts the server (dev gateway on :3000) and the Vite / VitePress dev servers.
import { spawn, type ChildProcess } from 'node:child_process'
import { ROOT, listApps } from './lib/apps.ts'
import { run } from './lib/run.ts'

const only = new Set(process.argv.slice(2))
const apps = listApps().filter((a) => a.kind === 'server' || only.size === 0 || only.has(a.name))
const colors = [36, 35, 33, 32, 34, 31, 96, 95, 93, 92]
const children: ChildProcess[] = []

await run('pnpm', ['--filter', '@sync-board/theme', 'run', 'gen'], { cwd: ROOT })

apps.forEach((app, i) => {
  const color = colors[i % colors.length]
  const tag = `\x1b[${color}m${app.name.padEnd(28)}\x1b[0m│ `
  const child = spawn('pnpm', ['run', 'dev'], {
    cwd: app.dir,
    env: { ...process.env, SYNC_BOARD_DEV: '1', FORCE_COLOR: '1' },
    stdio: ['ignore', 'pipe', 'pipe'],
  })
  const pipe = (stream: NodeJS.ReadableStream, out: NodeJS.WriteStream) => {
    let buf = ''
    stream.on('data', (d: Buffer) => {
      buf += d.toString()
      const lines = buf.split('\n')
      buf = lines.pop() ?? ''
      for (const l of lines) out.write(tag + l + '\n')
    })
  }
  pipe(child.stdout!, process.stdout)
  pipe(child.stderr!, process.stderr)
  child.on('exit', (code) => console.log(`${tag}exited (${code})`))
  children.push(child)
})

console.log('\n  Open http://localhost:3000\n')
const stop = () => {
  for (const c of children) c.kill('SIGTERM')
  process.exit(0)
}
process.on('SIGINT', stop)
process.on('SIGTERM', stop)
