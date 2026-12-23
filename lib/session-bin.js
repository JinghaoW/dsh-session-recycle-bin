/**
 * Workspace-session recycle bin.
 *
 * The DSH session persistence contract is append-only and offers no delete
 * operation, so a deleted session is moved as a directory into this plugin's
 * own bin folder. The original directory location is recorded in meta.json and
 * the move is a same-volume rename whenever possible. A session is only moved
 * after its running work has been stopped and its durability barrier flushed.
 *
 * Host services are read through ctx.get so this module can be unit-tested
 * with a small fake context.
 */
import { randomBytes } from 'node:crypto'
import { homedir } from 'node:os'
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path'
import {
  cp, lstat, mkdir, readdir, readFile, rename, rm, rmdir, stat, writeFile,
} from 'node:fs/promises'

/** Entry ids and session ids are single path segments, never paths. */
const ENTRY_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,120}$/
const SESSION_RE = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,200}$/
const META_VERSION = 1

/** Stable, user-presentable failure with a machine code. */
export class BinError extends Error {
  constructor(code, message, options) {
    super(message, options)
    this.name = 'BinError'
    this.code = code
  }
}

/** Default ~/.dsh honoring DSH_HOME, matching the rest of the harness. */
export function dshHome() {
  return process.env.DSH_HOME || join(homedir(), '.dsh')
}

export function assertSessionId(sessionId) {
  if (typeof sessionId !== 'string' || !SESSION_RE.test(sessionId)) {
    throw new BinError('invalid-session-id', '会话标识不合法')
  }
  return sessionId
}

export function assertEntryId(entryId) {
  if (typeof entryId !== 'string' || !ENTRY_RE.test(entryId)) {
    throw new BinError('invalid-entry-id', '回收站条目标识不合法')
  }
  return entryId
}

async function pathExists(path) {
  try {
    await lstat(path)
    return true
  } catch (error) {
    if (error.code === 'ENOENT') return false
    throw error
  }
}

function unsafePath() {
  throw new BinError('unsafe-path', '目录不符合独立会话存储布局，或路径包含链接')
}

function contains(root, path) {
  const part = relative(root, path)
  return !isAbsolute(part) && part.split(sep)[0] !== '..'
}

// Check existing ancestors too, including junctions and dangling links.
async function checkDirectory(path) {
  for (let current = path; dirname(current) !== current; current = dirname(current)) {
    if (await pathExists(current) && !(await lstat(current)).isDirectory()) unsafePath()
  }
}

async function directorySize(root) {
  let total = 0
  try {
    const entries = await readdir(root, { withFileTypes: true })
    for (const entry of entries) {
      const child = join(root, entry.name)
      if (entry.isDirectory()) total += await directorySize(child)
      else if (entry.isFile()) total += (await stat(child)).size
    }
  } catch {
    // A best-effort size never blocks a delete; report what was readable.
  }
  return total
}

/**
 * Move a directory. Same-volume rename is atomic and preserves every file;
 * a cross-volume deployment falls back to a full recursive copy followed by
 * removal of the source only after the copy succeeded.
 */
async function moveDirectory(source, target) {
  await mkdir(dirname(target), { recursive: true })
  try {
    await rename(source, target)
    return
  } catch (error) {
    if (!error || error.code !== 'EXDEV') throw error
  }
  await cp(source, target, { recursive: true, errorOnExist: true, force: false })
  await rm(source, { recursive: true, force: true })
}

function wait(ms) {
  return new Promise(resolveWait => setTimeout(resolveWait, ms))
}

/** Wait for one promise until the timeout; false means still pending. */
async function settleWithin(promise, timeoutMs) {
  let timer
  try {
    return await Promise.race([
      promise.then(() => true),
      new Promise((resolveWait) => { timer = setTimeout(() => resolveWait(false), timeoutMs) }),
    ])
  } finally {
    clearTimeout(timer)
  }
}

function makeEntryId() {
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z')
  return `${stamp}-${randomBytes(4).toString('hex')}`
}

function errorMessage(error) {
  if (error instanceof Error) return error.message
  return String(error)
}

export class SessionBin {
  /**
   * @param {object} options
   * @param {object} options.ctx host context exposing services through get()
   * @param {object} [options.config] { binDir?, sessionsRoot?, storageDir?, settleTimeoutMs? }
   * @param {object} [options.logger]
   */
  constructor({ ctx, config = {}, logger = console }) {
    this.ctx = ctx
    this.logger = logger
    this.home = dshHome()
    this.binDir = resolve(config.binDir || join(this.home, 'session-recycle-bin'))
    this.sessionsRoot = resolve(config.sessionsRoot || join(this.home, 'sessions'))
    this.storageDir = resolve(config.storageDir || join(this.home, 'storages'))
    this.settleTimeoutMs = Number.isFinite(config.settleTimeoutMs) && config.settleTimeoutMs > 0
      ? config.settleTimeoutMs
      : 15000
    this.tail = Promise.resolve()
  }

  /** Run one mutating operation after every earlier one. */
  enqueue(operation) {
    const run = this.tail.then(operation, operation)
    this.tail = run.then(() => undefined, () => undefined)
    return run
  }

  service(name) {
    try {
      return this.ctx.get(name)
    } catch {
      return undefined
    }
  }

  async checkRoots() {
    if (contains(this.sessionsRoot, this.binDir) || contains(this.binDir, this.sessionsRoot)) unsafePath()
    await checkDirectory(this.binDir)
    await checkDirectory(this.sessionsRoot)
  }

  async checkSessionDir(dir, id) {
    if (typeof dir !== 'string' || !isAbsolute(dir) || resolve(dir) !== dir
      || !contains(this.sessionsRoot, dir) || relative(this.sessionsRoot, dir).split(sep).length !== 2
      || basename(dir) !== id || (process.platform === 'win32' && /:|\.$/.test(id))) unsafePath()
    await checkDirectory(dir)
  }

  async storedDirectory(snapshot, id) {
    if (snapshot === undefined) return null
    const location = snapshot?.location
    if (location?.kind !== 'jsonl' || typeof location.path !== 'string'
      || !/^session(?:\.v\d+)?\.jsonl(?:\.zstd)?$/.test(basename(location.path))) {
      throw new BinError('unsupported-storage', '仅支持独立目录中的 JSONL 会话日志')
    }
    if (snapshot.header?.id !== undefined && snapshot.header.id !== id) unsafePath()
    const dir = dirname(location.path)
    await this.checkSessionDir(dir, id)
    if (!(await lstat(location.path)).isFile()) unsafePath()
    return dir
  }

  init() {
    return this.enqueue(() => this.initialize())
  }

  async initialize() {
    await this.checkRoots()
    await mkdir(this.binDir, { recursive: true })
    let names = []
    try {
      names = await readdir(this.binDir)
    } catch {
      return
    }
    const retained = new Set()
    let complete = true
    for (const name of names) {
      if (!name.startsWith('.staging-') && !ENTRY_RE.test(name)) continue
      try {
        const pending = name.startsWith('.staging-')
        const id = pending ? name.slice('.staging-'.length) : name
        const { dir, meta } = await this.readEntry(id, pending)
        retained.add(meta.sessionId)
        if (!pending) continue
        // Only publish a completed move. Never discard uncertain or legacy data.
        const target = join(this.binDir, id)
        if (await pathExists(target) || !(await lstat(join(dir, '.ready'))).isFile()) {
          throw new Error('需要人工检查未完成的移动')
        }
        if (meta.hadFiles) {
          await this.checkSessionDir(meta.originalDir, meta.sessionId)
          if (await pathExists(meta.originalDir) || !(await pathExists(join(dir, 'data')))) unsafePath()
        }
        await rename(dir, target)
      } catch (error) {
        this.logger?.warn?.('保留异常条目，跳过归档清理：' + name + ' ' + errorMessage(error))
        complete = false
      }
    }
    if (complete) await this.pruneStaleArchiveMarkers(retained)
  }

  /**
   * Drop archive markers whose session no longer exists anywhere. A session
   * permanently deleted while it was still live in the previous host process
   * kept its marker to hide the runtime handle; after a restart that handle is
   * gone, so the marker is stale. Any session that is live now or still has a
   * stored log keeps its marker untouched.
   */
  async pruneStaleArchiveMarkers(retained) {
    const registry = this.service('workspaceRegistry')
    const persistence = this.service('sessionPersistence')
    if (registry === undefined || persistence === undefined) return
    let archived
    try {
      archived = [...registry.archivedSessionIds]
    } catch {
      return
    }
    for (const sessionId of archived) {
      if (!SESSION_RE.test(sessionId) || retained.has(sessionId)) continue
      try {
        if (this.service('sessions')?.get?.(sessionId) !== undefined) continue
        if (this.service('agents')?.get?.(sessionId) !== undefined) continue
        if (await persistence.stat(sessionId) !== undefined) continue
        await registry.unarchiveSession(sessionId)
      } catch (error) {
        this.logger?.warn?.(`session-recycle-bin: stale archive marker cleanup failed for ${sessionId}: ${errorMessage(error)}`)
      }
    }
  }

  /** Read and validate one entry's metadata. */
  async readEntry(entryId, pending = false) {
    assertEntryId(entryId)
    const dir = join(this.binDir, pending ? '.staging-' + entryId : entryId)
    await checkDirectory(dir)
    await checkDirectory(join(dir, 'data'))
    let raw
    try {
      if (!(await lstat(join(dir, 'meta.json'))).isFile()) unsafePath()
      raw = await readFile(join(dir, 'meta.json'), 'utf8')
    } catch (error) {
      if (error && error.code === 'ENOENT') {
        throw new BinError('entry-not-found', '回收站中找不到该条目')
      }
      throw new BinError('meta-unreadable', `无法读取回收站条目：${errorMessage(error)}`, { cause: error })
    }
    let meta
    try {
      meta = JSON.parse(raw)
    } catch (error) {
      throw new BinError('meta-corrupt', '回收站条目的元数据已损坏', { cause: error })
    }
    if (meta === null || typeof meta !== 'object' || meta.version !== META_VERSION
      || meta.entryId !== entryId || typeof meta.sessionId !== 'string' || !SESSION_RE.test(meta.sessionId)
      || typeof meta.hadFiles !== 'boolean' || (!meta.hadFiles && await pathExists(join(dir, 'data')))) {
      throw new BinError('meta-corrupt', '回收站条目的元数据不完整')
    }
    return { dir, meta }
  }

  /** All readable bin entries, newest deletion first. */
  async list() {
    let names
    try {
      names = await readdir(this.binDir, { withFileTypes: true })
    } catch (error) {
      if (error && error.code === 'ENOENT') return []
      throw new BinError('bin-unreadable', `无法读取回收站目录：${errorMessage(error)}`, { cause: error })
    }
    const entries = []
    for (const dirent of names) {
      if (!dirent.isDirectory() || !ENTRY_RE.test(dirent.name)) continue
      try {
        const { dir, meta } = await this.readEntry(dirent.name)
        const hasData = await pathExists(join(dir, 'data'))
        // Report what the host still holds in memory for this session. The
        // session-controller owns live Agents, so a session that was open in
        // this process can remain resident until the host restarts.
        let liveSession = false
        let liveAgent = false
        let agentStatus = null
        try {
          liveSession = this.service('sessions')?.get?.(meta.sessionId) !== undefined
          const agent = this.service('agents')?.get?.(meta.sessionId)
          liveAgent = agent !== undefined
          agentStatus = typeof agent?.status === 'string' ? agent.status : null
        } catch {
          // Status inspection is diagnostic and never hides an entry.
        }
        entries.push({
          ...meta,
          hasData,
          sizeBytes: hasData ? await directorySize(join(dir, 'data')) : 0,
          liveSession,
          liveAgent,
          agentStatus,
        })
      } catch (error) {
        this.logger?.warn?.(`session-recycle-bin: skipping unreadable entry "${dirent.name}": ${errorMessage(error)}`)
      }
    }
    entries.sort((left, right) => String(right.deletedAt).localeCompare(String(left.deletedAt)))
    return entries
  }

  async findBySession(sessionId) {
    const entries = await this.list()
    return entries.find(entry => entry.sessionId === sessionId)
  }

  /**
   * Safely exit and move one workspace session into the recycle bin.
   * @param {string} sessionId
   * @param {{ titleHint?: string }} [options]
   */
  remove(sessionId, options = {}) {
    return this.enqueue(() => this.removeNow(sessionId, options))
  }

  async removeNow(sessionId, { titleHint, wasPinned: priorPinned, wasArchived: priorArchived } = {}) {
    assertSessionId(sessionId)
    await this.checkRoots()
    const registry = this.service('workspaceRegistry')
    const persistence = this.service('sessionPersistence')
    if (registry === undefined || persistence === undefined) {
      throw new BinError('unavailable', '宿主尚未提供工作区或会话存储服务')
    }
    if (await this.findBySession(sessionId)) {
      throw new BinError('already-in-bin', '该会话已在回收站中')
    }

    const workspaces = registry.list()
    const workspace = workspaces.find(item => item.sessionIds.includes(sessionId))
    const agents = this.service('agents')
    const sessions = this.service('sessions')
    const query = this.service('sessionQuery')
    const agent = agents?.get?.(sessionId)
    const session = sessions?.get?.(sessionId)
    let stored
    try {
      stored = await persistence.stat(sessionId)
    } catch (error) {
      throw new BinError('stat-failed', `无法读取会话存储信息：${errorMessage(error)}`, { cause: error })
    }
    if (agent === undefined && session === undefined && stored === undefined && workspace === undefined) {
      throw new BinError('not-found', '找不到该会话，可能已被删除')
    }

    const initialDir = await this.storedDirectory(stored, sessionId)
    let title = ''
    try {
      const titleSnapshot = await query?.readTitle?.(sessionId)
      if (titleSnapshot && typeof titleSnapshot.title === 'string') title = titleSnapshot.title.trim()
    } catch {
      // A missing title never blocks deletion; the row title is the fallback.
    }
    if (title === '' && typeof titleHint === 'string') title = titleHint.trim().slice(0, 200)
    if (title === '') title = sessionId

    // The browser exits the conversation view by archiving first, which drops
    // the pin and hides the session before this route runs. The caller passes
    // the pre-archive facts it captured so restore brings back the real state;
    // direct callers omit them and the registry snapshot is authoritative.
    const wasArchived = typeof priorArchived === 'boolean'
      ? priorArchived
      : registry.archivedSessionIds.includes(sessionId)
    const wasPinned = typeof priorPinned === 'boolean'
      ? priorPinned
      : registry.pinnedSessionIds.includes(sessionId)

    // 1. Safe exit: archive with stopActivity cancels the active turn, kills
    //    owned jobs, stops subagents and schedules, and blocks new steps.
    let archivedByUs = false
    if (!wasArchived || !registry.archivedSessionIds.includes(sessionId)) {
      try {
        await registry.archiveSession(sessionId, { stopActivity: true })
        archivedByUs = true
      } catch (error) {
        throw new BinError('archive-failed', `无法安全退出该会话：${errorMessage(error)}`, { cause: error })
      }
    }

    const rollbackArchive = async () => {
      if (!archivedByUs) return
      try {
        await registry.unarchiveSession(sessionId)
        if (wasPinned && !registry.pinnedSessionIds.includes(sessionId)) await registry.pinSession(sessionId)
      } catch (error) {
        this.logger?.warn?.(`session-recycle-bin: rollback unarchive failed for ${sessionId}: ${errorMessage(error)}`)
      }
    }

    // 2. Wait for the Agent to quiesce, then flush the session's write path.
    if (agent !== undefined) {
      try {
        if (agent.status === 'running') agent.cancel({ kind: 'user' })
        const settled = await settleWithin(Promise.resolve().then(() => agent.whenIdle()), this.settleTimeoutMs)
        if (!settled) {
          await rollbackArchive()
          throw new BinError('still-running', '会话仍有任务在收尾，尚未移入回收站，请稍后重试')
        }
      } catch (error) {
        if (error instanceof BinError) throw error
        await rollbackArchive()
        throw new BinError('stop-failed', `无法安全退出该会话：${errorMessage(error)}`, { cause: error })
      }
    }
    if (session !== undefined) {
      try {
        if (typeof sessions.flush === 'function') await sessions.flush(session)
      } catch (error) {
        await rollbackArchive()
        throw new BinError('flush-failed', `会话记录保存失败，未移入回收站：${errorMessage(error)}`, { cause: error })
      }
    }

    // 3. Locate the session-owned directory from the persistence snapshot.
    let sessionDir = null
    let hadFiles = false
    try {
      const fresh = await persistence.stat(sessionId)
      sessionDir = await this.storedDirectory(fresh, sessionId)
      if (initialDir !== null && initialDir !== sessionDir) unsafePath()
      hadFiles = sessionDir !== null
    } catch (error) {
      await rollbackArchive()
      if (error instanceof BinError) throw error
      throw new BinError('stat-failed', `无法定位会话文件：${errorMessage(error)}`, { cause: error })
    }
    const sizeBytes = hadFiles ? await directorySize(sessionDir) : 0

    // 4. Record intent before moving bytes. Publish only after the move completes.
    const entryId = makeEntryId()
    const staging = join(this.binDir, `.staging-${entryId}`)
    const finalDir = join(this.binDir, entryId)
    const meta = {
      version: META_VERSION,
      entryId,
      sessionId,
      title,
      cwd: session?.header?.cwd ?? workspace?.path ?? null,
      workspaceId: workspace?.id ?? null,
      workspaceTitle: workspace?.title ?? null,
      workspacePath: workspace?.path ?? null,
      originalDir: sessionDir,
      hadFiles,
      wasArchived,
      wasPinned,
      deletedAt: new Date().toISOString(),
      sizeBytes,
    }
    let moved = false
    let created = false
    try {
      await mkdir(this.binDir, { recursive: true })
      await mkdir(staging, { recursive: false })
      created = true
      await writeFile(join(staging, 'meta.json'), JSON.stringify(meta, null, 2) + '\n', 'utf8')
      if (hadFiles) {
        await moveDirectory(sessionDir, join(staging, 'data'))
        moved = true
      }
      await writeFile(join(staging, '.ready'), '')
      await rename(staging, finalDir)
    } catch (error) {
      if (moved && sessionDir !== null && !(await pathExists(sessionDir))) {
        try {
          await moveDirectory(join(staging, 'data'), sessionDir)
        } catch (rollbackError) {
          this.logger?.error?.(`session-recycle-bin: could not move session files back to ${sessionDir}: ${errorMessage(rollbackError)}`)
        }
      }
      // A failed copy or rollback may leave the only complete log here.
      if (created && !(await pathExists(join(staging, 'data')))) {
        await rm(staging, { recursive: true, force: true }).catch(() => {})
      }
      await rollbackArchive()
      throw new BinError('move-failed', `无法将会话移入回收站：${errorMessage(error)}`, { cause: error })
    }

    // 5. Remove the accounting slot so the session leaves the workspace list
    //    completely while the registry archive set keeps gating new work.
    if (workspace !== undefined) {
      try {
        await workspace.detachSession(sessionId)
      } catch (error) {
        this.logger?.warn?.(`session-recycle-bin: detach failed for ${sessionId}: ${errorMessage(error)}`)
      }
    }
    if (hadFiles && sessionDir !== null) {
      // Tidy an emptied project directory; failure is harmless.
      const projectDir = dirname(sessionDir)
      try {
        const left = await readdir(projectDir)
        if (left.length === 0 && resolve(projectDir) !== this.sessionsRoot) await rmdir(projectDir)
      } catch {
        // ignore
      }
    }
    return { ...meta, hasData: hadFiles, sizeBytes }
  }

  /**
   * Move one bin entry back to its original session directory and restore its
   * workspace accounting, archive state, and pin.
   * @param {string} entryId
   */
  restore(entryId) {
    return this.enqueue(() => this.restoreNow(entryId))
  }

  async restoreNow(entryId) {
    await this.checkRoots()
    const { dir, meta } = await this.readEntry(entryId)
    const registry = this.service('workspaceRegistry')
    if (!registry) throw new BinError('unavailable', '工作区服务不可用')
    const hadFiles = meta.hadFiles === true
    const targetDir = meta.originalDir
    if (hadFiles) {
      await this.checkSessionDir(targetDir, meta.sessionId)
      if (await pathExists(targetDir)) {
        throw new BinError('target-exists', '原会话目录已存在，无法恢复；请先处理同名会话')
      }
      const dataDir = join(dir, 'data')
      if (!(await pathExists(dataDir))) {
        throw new BinError('data-missing', '回收站条目缺少会话数据，无法恢复')
      }
      await mkdir(dirname(targetDir), { recursive: true })
      await moveDirectory(dataDir, targetDir)
    }

    let attached = false
    let unarchived = false
    try {
      if (registry !== undefined && meta.workspaceId) {
        const workspace = registry.get(meta.workspaceId)
        if (workspace !== undefined && !workspace.sessionIds.includes(meta.sessionId)) {
          try {
            await workspace.attachSession(meta.sessionId)
            attached = true
          } catch (error) {
            // The restored log is intact; a vanished project directory only
            // costs the workspace slot, and the session remains listable as
            // ungrouped instead of making the whole restore fail.
            this.logger?.warn?.(`session-recycle-bin: workspace re-attach failed for ${meta.sessionId}: ${errorMessage(error)}`)
          }
        }
      }
      if (registry !== undefined) {
        if (meta.wasArchived === true && !registry.archivedSessionIds.includes(meta.sessionId)) {
          await registry.archiveSession(meta.sessionId, { stopActivity: true })
        }
        if (meta.wasArchived !== true && registry.archivedSessionIds.includes(meta.sessionId)) {
          await registry.unarchiveSession(meta.sessionId)
          unarchived = true
        }
        if (meta.wasPinned === true && !registry.archivedSessionIds.includes(meta.sessionId)
          && !registry.pinnedSessionIds.includes(meta.sessionId)) {
          try {
            await registry.pinSession(meta.sessionId)
          } catch (error) {
            this.logger?.warn?.(`session-recycle-bin: pin restore failed for ${meta.sessionId}: ${errorMessage(error)}`)
          }
        }
      }
    } catch (error) {
      // Roll the move and every registry change back so the entry stays whole.
      if (unarchived && registry !== undefined) {
        try {
          await registry.archiveSession(meta.sessionId, { stopActivity: true })
        } catch { /* best-effort */ }
      }
      if (attached && registry !== undefined) {
        try {
          await registry.get(meta.workspaceId)?.detachSession(meta.sessionId)
        } catch { /* best-effort */ }
      }
      if (hadFiles && await pathExists(targetDir) && !(await pathExists(join(dir, 'data')))) {
        try {
          await moveDirectory(targetDir, join(dir, 'data'))
        } catch (rollbackError) {
          this.logger?.error?.(`session-recycle-bin: restore rollback failed for ${entryId}: ${errorMessage(rollbackError)}`)
        }
      }
      throw new BinError('restore-failed', `恢复失败：${errorMessage(error)}`, { cause: error })
    }

    await rm(dir, { recursive: true, force: true })
    return { restored: true, sessionId: meta.sessionId, workspaceId: meta.workspaceId, title: meta.title }
  }

  /**
   * Permanently remove one bin entry and every derived cache owned for that
   * session. A session still live in this process keeps its archived marker so
   * the runtime handle cannot resurface as a visible row before restart.
   * @param {string} entryId
   */
  purge(entryId) {
    return this.enqueue(() => this.purgeNow(entryId))
  }

  async purgeNow(entryId) {
    await this.checkRoots()
    const { dir, meta } = await this.readEntry(entryId)
    try {
      await rm(dir, { recursive: true, force: true })
    } catch (error) {
      throw new BinError('purge-failed', `永久删除失败：${errorMessage(error)}`, { cause: error })
    }
    const registry = this.service('workspaceRegistry')
    const live = Boolean(this.service('sessions')?.get?.(meta.sessionId) || this.service('agents')?.get?.(meta.sessionId))
    if (registry !== undefined) {
      if (!live && registry.archivedSessionIds.includes(meta.sessionId)) {
        try {
          await registry.unarchiveSession(meta.sessionId)
        } catch (error) {
          this.logger?.warn?.(`session-recycle-bin: archive-set cleanup failed: ${errorMessage(error)}`)
        }
      }
      if (registry.pinnedSessionIds.includes(meta.sessionId)) {
        try {
          await registry.unpinSession(meta.sessionId)
        } catch { /* best-effort */ }
      }
      try {
        const workspace = meta.workspaceId ? registry.get(meta.workspaceId) : undefined
        if (workspace?.sessionIds.includes(meta.sessionId)) await workspace.detachSession(meta.sessionId)
      } catch { /* best-effort */ }
    }
    // The projection checkpoint is derived from the deleted log, so it goes
    // regardless of whether a live handle still lingers in this process.
    await this.removeProjectionCache(meta.sessionId)
    return { purged: true, entryId, sessionId: meta.sessionId, title: meta.title }
  }

  /** Remove the derived projection checkpoint for one session, if present. */
  async removeProjectionCache(sessionId) {
    if (!SESSION_RE.test(sessionId) || basename(sessionId) !== sessionId) return
    const file = join(this.storageDir, 'session_projcache', 'sessions', `${sessionId}.json`)
    try {
      await rm(file, { force: true })
    } catch {
      // A missing or locked cache file never blocks a completed purge.
    }
  }
}

export { settleWithin, wait }
