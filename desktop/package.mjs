import { createPackage } from '@electron/asar'
import { NtExecutable, NtExecutableResource, Resource, Data } from 'resedit'
import { mkdirSync, readFileSync, writeFileSync, cpSync, readdirSync, unlinkSync, mkdtempSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { resolve, join } from 'node:path'
import { icon } from './icon.mjs'

const archive = resolve(process.argv[2] || 'electron-v45.7.0-win32-arm64.zip')
if (
  createHash('sha256').update(readFileSync(archive)).digest('hex') !==
  'b4756526bc623e05e30449d5b514f7bd80e4b0c9179bffd0ef3898d88b6f3c4f'
)
  throw Error('Expected official Electron v45.7.0 Windows ARM64 archive')
mkdirSync('build', { recursive: true })
const temp = mkdtempSync(resolve('build', 'stage-'))
const dest = join(temp, 'runtime')
execFileSync('unzip', ['-qo', archive, '-d', dest])
const source = join(dest, 'electron.exe')
const exe = NtExecutable.from(readFileSync(source), { ignoreCert: true })
const res = NtExecutableResource.from(exe)
const ico = icon()
writeFileSync('build/Echolight.ico', ico)
Resource.IconGroupEntry.replaceIconsForResource(
  res.entries,
  1,
  1033,
  Data.IconFile.from(ico).icons.map((v) => v.data),
)
const version = Resource.VersionInfo.fromEntries(res.entries)[0]
version.setFileVersion(2, 2, 0, 0, 1033)
version.setProductVersion(2, 2, 0, 0, 1033)
version.setStringValues(
  { lang: 1033, codepage: 1200 },
  {
    FileDescription: 'Echolight',
    ProductName: 'Echolight',
    CompanyName: 'Echolight',
    OriginalFilename: 'Echolight.exe',
    InternalName: 'Echolight',
  },
)
version.outputToResourceEntries(res.entries)
res.outputResource(exe)
const binary = Buffer.from(exe.generate())
if (binary.readUInt16LE(binary.readUInt32LE(0x3c) + 4) !== 0xaa64) throw Error('Wrong CPU')
writeFileSync(join(dest, 'Echolight.exe'), binary)
unlinkSync(source)
unlinkSync(join(dest, 'resources/default_app.asar'))
const staging = join(temp, 'app')
cpSync('app', staging, { recursive: true })
cpSync('../dist/index.html', join(staging, 'index.html'))
await createPackage(staging, join(dest, 'resources/app.asar'))
const files = readdirSync(dest, { recursive: true, withFileTypes: true }).filter((e) => e.isFile())
const names = files.map((e) => join(e.parentPath, e.name).slice(dest.length + 1))
writeFileSync(
  'build/remove.nsh',
  names.map((n) => 'Delete "$INSTDIR\\' + n.replaceAll('/', '\\') + '"').join('\n') + '\n',
)
writeFileSync('build/latest', dest)
console.log('Packaged', names.length, 'files at', dest)
