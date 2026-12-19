import { extractFile } from '@electron/asar'
import { strict as assert } from 'node:assert'
import { execFileSync } from 'node:child_process'
import { readFileSync, rmSync, mkdtempSync, readdirSync } from 'node:fs'
import { join, relative } from 'node:path'
import { tmpdir } from 'node:os'
import { createHash } from 'node:crypto'

const stage = readFileSync('build/latest', 'utf8').trim()
const tmp = mkdtempSync(join(tmpdir(), 'echolight-check-'))
const hash = (file) => createHash('sha256').update(readFileSync(file)).digest('hex')
const installer = 'build/Echolight-Setup-ARM64.exe'
try {
  execFileSync(process.env.SEVENZIP || '7z', ['x', '-y', '-o' + tmp, installer], { stdio: 'inherit' })
  const files = readdirSync(stage, { recursive: true, withFileTypes: true }).filter((f) => f.isFile())
  const cleanup = readFileSync('build/remove.nsh', 'utf8').split('\n')
  for (const file of files) {
    const src = join(file.parentPath, file.name)
    const rel = relative(stage, src)
    assert.equal(hash(join(tmp, rel)), hash(src), rel)
    assert.ok(cleanup.includes('Delete "$INSTDIR\\' + rel.replaceAll('/', '\\') + '"'), rel)
  }
  const exe = readFileSync(join(tmp, 'Echolight.exe'))
  const pe = exe.readUInt32LE(0x3c)
  assert.equal(exe.readUInt32LE(pe), 0x4550)
  assert.equal(exe.readUInt16LE(pe + 4), 0xaa64, 'Windows ARM64')
  assert.equal(exe.readUInt16LE(pe + 24), 0x20b, 'PE32+')
  const asar = join(tmp, 'resources', 'app.asar')
  for (const [file, source] of Object.entries({
    'index.html': '../dist/index.html',
    'main.cjs': 'app/main.cjs',
    'package.json': 'app/package.json',
  })) {
    assert.ok(extractFile(asar, file).equals(readFileSync(source)), file)
  }
  console.log('OK', files.length, 'files, cleanup manifest, ARM64, app.asar', hash(installer))
} finally {
  rmSync(tmp, { recursive: true, force: true })
}
