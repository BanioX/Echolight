import { execFileSync } from 'node:child_process'
import { resolve, join } from 'node:path'
import { tmpdir } from 'node:os'
import { readFileSync, mkdtempSync } from 'node:fs'
const TESTDIR = mkdtempSync(join(tmpdir(), 'echolight-smoke-'))
const ASAR = join(readFileSync('build/latest', 'utf8').trim(), 'resources', 'app.asar')
console.log({ TESTDIR, ASAR })
for (const PHASE of ['write', 'read']) {
  execFileSync(process.env.ELECTRON, [...process.argv.slice(2), resolve('smoke.cjs')], {
    stdio: 'inherit',
    timeout: 40000,
    env: { ...process.env, TESTDIR, ASAR, PHASE },
  })
}
