import { execFile } from 'node:child_process'
import { existsSync } from 'node:fs'
import { homedir } from 'node:os'
import { delimiter, isAbsolute, join } from 'node:path'

const ROUTE_PATH = '/api/bailian-token-plan/usage'
// The Client asks right after each completed turn instead of on a timer; this TTL is
// what keeps a rapid series of turns from running the CLI once per turn.
const CACHE_TTL_MS = 45 * 1000
const FORCE_THROTTLE_MS = 20 * 1000
const CLI_TIMEOUT_MS = 35 * 1000
const MAX_BUFFER = 4 * 1024 * 1024
const WINDOW_FIELDS = [
  ['month', 'per1MonthPercentage', 'per1MonthResetTime'],
  ['week', 'per1WeekPercentage', 'per1WeekResetTime'],
  ['5hour', 'per5HourPercentage', 'per5HourResetTime'],
]
const CLI_ARGS = [
  'bl',
  'usage',
  'token-plan',
  '--output',
  'json',
  '--quiet',
  '--timeout',
  '30',
  '--biz-from',
  'dsh-bailian-token-plan',
]
const BL_EXEC_ENV = 'ALIBABA_CLOUD_BL_EXEC_PATH'

export const inject = ['webServer', 'subprocess']

export function apply(ctx) {
  let cache = null
  let inFlight = null
  let forcedAt = 0
  const children = new Set()

  const runCli = (executable) =>
    new Promise((resolve, reject) => {
      let settled = false
      const child = execFile(
        executable,
        CLI_ARGS,
        {
          encoding: 'utf8',
          timeout: CLI_TIMEOUT_MS,
          windowsHide: true,
          maxBuffer: MAX_BUFFER,
          env: cliEnvironment(),
        },
        (error, stdout, stderr) => {
          if (settled) return
          settled = true
          children.delete(child)
          if (error) {
            reject(classifyExecError(error, stderr))
            return
          }
          try {
            resolve(parseUsage(stdout))
          } catch (parseError) {
            reject(parseError)
          }
        },
      )
      children.add(child)
      child.on('error', (error) => {
        if (settled) return
        settled = true
        children.delete(child)
        reject(classifyExecError(error, ''))
      })
    })

  const load = async (force) => {
    const now = Date.now()
    if (!force && cache !== null && now - cache.at < CACHE_TTL_MS) {
      return { ...cache.payload, cached: true }
    }
    if (force && cache !== null && now - forcedAt < FORCE_THROTTLE_MS) {
      return { ...cache.payload, cached: true, throttled: true }
    }
    if (inFlight !== null) return inFlight
    if (force) forcedAt = now
    inFlight = (async () => {
      try {
        const executable = await resolveCliPath(ctx)
        const data = await runCli(executable)
        const payload = { ok: true, ...data, fetchedAt: Date.now() }
        cache = { at: payload.fetchedAt, payload }
        return { ...payload, cached: false }
      } catch (error) {
        const failure = normalizeFailure(error)
        const previous = cache?.payload?.ok === true ? cache.payload : null
        return {
          ok: false,
          ...failure,
          previous,
          fetchedAt: previous?.fetchedAt ?? null,
        }
      } finally {
        inFlight = null
      }
    })()
    return inFlight
  }

  ctx.effect(
    () => {
      const disposeRoute = ctx.webServer.register({
        kind: 'exact',
        auth: 'required',
        path: ROUTE_PATH,
        handler: async (req, res, peer) => {
          if (peer?.principal?.kind !== 'owner') {
            sendJson(res, 403, {
              ok: false,
              code: 'FORBIDDEN',
              message: 'owner access required',
            })
            return
          }
          if (req.method !== 'GET') {
            res.statusCode = 405
            res.setHeader('allow', 'GET')
            res.end()
            return
          }

          let force = false
          try {
            const url = new URL(String(req.url ?? '/'), 'http://localhost')
            force = url.searchParams.get('refresh') === '1'
          } catch {
            force = false
          }
          try {
            const payload = await load(force)
            sendJson(res, 200, payload)
          } catch (error) {
            sendJson(res, 200, {
              ok: false,
              ...normalizeFailure(error),
              previous: null,
              fetchedAt: null,
            })
          }
        },
      })
      return () => {
        disposeRoute()
        for (const child of children) {
          try {
            child.kill()
          } catch {
            // already exited
          }
        }
        children.clear()
      }
    },
    'bailian-token-plan: usage route',
  )
}

// The standalone bl updater can replace ~/.aliyun/bl/bin with a junction that the
// aliyun host rejects as "invalid managed bl path". Point the host at the same
// official managed binary through its documented external-executable override.
function cliEnvironment() {
  if (process.env[BL_EXEC_ENV]?.trim()) return process.env
  const managedBl = join(
    homedir(),
    '.aliyun',
    'bl',
    'bin',
    process.platform === 'win32' ? 'bl.exe' : 'bl',
  )
  if (!existsSync(managedBl)) return process.env
  return { ...process.env, [BL_EXEC_ENV]: managedBl }
}

async function resolveCliPath(ctx) {
  const override = process.env.ALIYUN_CLI?.trim()
  if (override) {
    if (!isAbsolute(override)) {
      throw fail(
        'CLI_NOT_FOUND',
        'ALIYUN_CLI 必须是绝对路径',
        '把 ALIYUN_CLI 设为 aliyun.exe 的完整路径',
      )
    }
    if (!existsSync(override)) {
      throw fail('CLI_NOT_FOUND', `ALIYUN_CLI 指向的文件不存在：${override}`)
    }
    return override
  }

  const names = process.platform === 'win32' ? ['aliyun.exe', 'aliyun'] : ['aliyun']
  for (const name of names) {
    try {
      const resolved = await ctx.subprocess.resolveExecutable(name)
      if (typeof resolved === 'string' && resolved.length > 0) return resolved
    } catch {
      // try the next lookup strategy
    }
  }

  const executableName = process.platform === 'win32' ? 'aliyun.exe' : 'aliyun'
  const pathEntries = String(process.env.PATH ?? '')
    .split(delimiter)
    .map((entry) => entry.replace(/^"+|"+$/g, ''))
    .filter(Boolean)
  for (const entry of pathEntries) {
    const candidate = join(entry, executableName)
    if (existsSync(candidate)) return candidate
  }

  const candidates = []
  if (process.platform === 'win32') {
    for (const root of [
      process.env.ProgramFiles,
      process.env['ProgramFiles(x86)'],
      process.env.LOCALAPPDATA,
    ]) {
      if (root) candidates.push(join(root, 'AliyunCLI', 'aliyun.exe'))
    }
    candidates.push('D:\\application\\AliyunCLI\\aliyun.exe')
  } else {
    candidates.push(
      '/usr/local/bin/aliyun',
      '/usr/bin/aliyun',
      join(homedir(), 'AliyunCLI', 'aliyun'),
    )
  }
  for (const candidate of candidates) {
    if (existsSync(candidate)) return candidate
  }

  throw fail(
    'CLI_NOT_FOUND',
    '未找到 aliyun CLI',
    '安装阿里云 CLI，确认 aliyun 在 PATH 中，或设置 ALIYUN_CLI 为绝对路径',
  )
}

function classifyExecError(error, stderr) {
  const text = stripAnsi(String(stderr ?? '')).trim()
  if (error?.code === 'ENOENT') {
    return fail(
      'CLI_NOT_FOUND',
      '未找到 aliyun CLI',
      '安装阿里云 CLI，确认 aliyun 在 PATH 中，或设置 ALIYUN_CLI',
    )
  }
  if (error?.killed === true || error?.signal != null || error?.code === 'ETIMEDOUT') {
    return fail('TIMEOUT', '查询百炼用量超时', '稍后重试，或检查网络')
  }
  const exitCode = typeof error?.code === 'number' ? error.code : Number(error?.code)
  if (exitCode === 3) {
    return fail(
      'AUTH_REQUIRED',
      '阿里云 CLI 未登录或登录已过期',
      '在终端执行 aliyun bl auth login',
    )
  }
  if (exitCode === 5) {
    return fail('TIMEOUT', '查询百炼用量超时', '稍后重试，或检查网络')
  }
  if (exitCode === 6) {
    return fail('NETWORK', '网络不可用或请求失败', '检查网络后重试')
  }
  const detail = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(-2)
    .join(' ')
    .slice(0, 300)
  return fail(
    'CLI_FAILED',
    detail || `aliyun CLI 退出码 ${Number.isFinite(exitCode) ? exitCode : '未知'}`,
    '在终端执行 aliyun bl usage token-plan --output json 检查',
  )
}

export function parseUsage(stdout) {
  const text = stripAnsi(String(stdout ?? ''))
    .replace(/^\uFEFF/, '')
    .trim()
  if (text.length === 0) {
    throw fail(
      'BAD_OUTPUT',
      'aliyun CLI 没有返回内容',
      '在终端执行 aliyun bl usage token-plan --output json 检查',
    )
  }
  const start = text.indexOf('{')
  const end = text.lastIndexOf('}')
  if (start < 0 || end <= start) {
    throw fail(
      'BAD_OUTPUT',
      'aliyun CLI 返回的内容不是 JSON',
      '确认 CLI 版本支持 --output json',
    )
  }
  let raw
  try {
    raw = JSON.parse(text.slice(start, end + 1))
  } catch {
    throw fail(
      'BAD_OUTPUT',
      'aliyun CLI 返回的 JSON 无法解析',
      '确认 CLI 版本支持 --output json',
    )
  }
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) {
    throw fail('BAD_OUTPUT', 'aliyun CLI 返回的 JSON 不是对象')
  }
  if (raw.Success === false) {
    const message =
      typeof raw.Message === 'string'
        ? raw.Message
        : typeof raw.Code === 'string'
          ? raw.Code
          : '百炼 Token Plan 查询失败'
    throw fail('CLI_FAILED', message.slice(0, 300), '确认已订阅百炼 Token Plan')
  }
  const windows = []
  for (const [key, percentKey, resetKey] of WINDOW_FIELDS) {
    const used = normalizeFraction(raw[percentKey])
    if (used === null) continue
    windows.push({ key, used, resetAt: normalizeTimestamp(raw[resetKey]) })
  }
  const hasQuotaData =
    raw.hasQuotaData === undefined ? windows.length > 0 : Boolean(raw.hasQuotaData)
  return { hasQuotaData, windows }
}

function numberOrNull(value) {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (typeof value === 'string' && value.trim() !== '') {
    const number = Number(value)
    if (Number.isFinite(number)) return number
  }
  return null
}

function normalizeFraction(value) {
  const number = numberOrNull(value)
  if (number === null) return null
  if (number > 1 && number <= 100) return number / 100
  return number
}

function normalizeTimestamp(value) {
  const number = numberOrNull(value)
  if (number === null || number <= 0) return null
  return number < 1e12 ? number * 1000 : number
}

function stripAnsi(value) {
  return value.replace(/\u001b\[[0-9;]*m/g, '')
}

function fail(code, message, hint) {
  const error = new Error(message)
  error.code = code
  if (hint) error.hint = hint
  return error
}

function normalizeFailure(error) {
  return {
    code: typeof error?.code === 'string' ? error.code : 'INTERNAL',
    message: String(error?.message ?? '查询失败').slice(0, 300),
    hint: typeof error?.hint === 'string' ? error.hint.slice(0, 300) : undefined,
  }
}

function sendJson(res, status, payload) {
  if (res.headersSent) return
  res.statusCode = status
  res.setHeader('content-type', 'application/json; charset=utf-8')
  res.setHeader('cache-control', 'no-store')
  res.end(JSON.stringify(payload))
}
