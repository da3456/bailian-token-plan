window.__ModuleLoader__.load({
  id: '@da3456/bailian-token-plan',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    // The detail card reuses DSH's official menu surface (the Settings/More card material).
    const {
      MenuSurface,
      MenuItemButton,
      useDismissOnOutsidePointer,
      IconGaugeOutlineRegular,
      IconRefreshOutlineRegular,
      IconLinkOutlineRegular,
    } = require('@deepseek-ai/dsh-client-ui-primitives')

    const ROUTE = '/api/bailian-token-plan/usage'
    // Usage only moves while a turn runs, so refreshes are driven by completed turns
    // instead of a timer; this gap keeps a burst of turn ends from hammering the CLI.
    const TURN_REFRESH_GAP_MS = 45 * 1000
    // The footer action is re-registered whenever the sidebar recomposes (new turn, session
    // switch, plugin reload), which remounts the meter and would otherwise paint "-- used"
    // until the next response arrives. Keep the last good payload for the life of the page.
    let lastGood = null
    const turnEndListeners = new Set()
    function subscribeTurnEnd(listener) {
      turnEndListeners.add(listener)
      return () => turnEndListeners.delete(listener)
    }
    function emitTurnEnd() {
      for (const listener of [...turnEndListeners]) {
        try {
          listener()
        } catch {
          /* a broken listener must not break the others */
        }
      }
    }
    // Rendered inside every completed turn; mounting it is the "turn just ended" signal.
    function TurnEndSignal() {
      React.useEffect(() => {
        emitTurnEnd()
      }, [])
      return null
    }
    const CONSOLE_URL = 'https://bailian.console.aliyun.com/'
    const FALLBACK_LOCALE = { active: 'zh', locales: [], revision: 0 }
    const WINDOW_ORDER = ['month', 'week', '5hour']
    // One accent for the ring and the meter line, matching the Model Studio usage visual.
    const BLUE = '#0a7aff'
    const RING_TRACK = 'color-mix(in srgb, var(--dsw-alias-label-primary) 13%, transparent)'
    const TEXT = {
      zh: {
        title: '阿里云百炼 Token Plan',
        subtitle: 'Token Plan 用量',
        short: '百炼',
        openDetails: '打开详情',
        loading: '查询中…',
        refresh: '刷新',
        refreshing: '刷新中…',
        retry: '重试',
        console: '打开百炼控制台',
        close: '关闭',
        details: '详情',
        used: '已用',
        usedInline: '已用',
        remaining: '剩余',
        reset: '额度重置',
        resetDone: '已重置',
        updated: '更新于 {time}',
        days: '{n} 天后',
        hours: '{n} 小时后',
        noData: '未查询到 Token Plan 配额',
        noDataHint: '请确认已订阅百炼 Token Plan，或在终端执行 aliyun bl usage token-plan 检查。',
        noWindows: '未查询到可展示的配额窗口。',
        stale: '显示的是上次成功数据',
        staleTitle: '数据已过期',
        throttled: '刚刚刷新过，稍后再试',
        throttledAt: '刚刚刷新过；上次更新于 {time}',
        note: '订阅到期日以百炼控制台为准；此处为额度重置时间。',
        month: '本月',
        week: '本周',
        '5hour': '5 小时',
        unknownWindow: '其他窗口',
        cliMissing: '未找到 aliyun CLI',
        authRequired: '阿里云 CLI 未登录',
        timeout: '查询超时',
        network: '网络不可用',
        badOutput: 'CLI 返回格式无法解析',
        cliFailed: 'CLI 执行失败',
        fetchFailed: '无法连接 DSH 服务',
        forbidden: '没有访问权限',
        loadFailed: '查询失败',
        cliMissingHint: '安装阿里云 CLI，确认 aliyun 在 PATH，或设置 ALIYUN_CLI。',
        authRequiredHint: '在终端执行 aliyun bl auth login。',
        timeoutHint: '稍后重试，或检查网络。',
        networkHint: '检查网络后重试。',
        badOutputHint: '确认 CLI 已更新，并能执行 aliyun bl usage token-plan --output json。',
        cliFailedHint: '在终端执行 aliyun bl usage token-plan --output json 检查。',
        fetchFailedHint: '刷新页面后重试。',
        forbiddenHint: '仅 owner 页面可访问。',
      },
      en: {
        title: 'Alibaba Cloud Model Studio Token Plan',
        subtitle: 'Token Plan usage',
        short: 'Model Studio',
        openDetails: 'Open details',
        loading: 'Checking…',
        refresh: 'Refresh',
        refreshing: 'Refreshing…',
        retry: 'Retry',
        console: 'Open Model Studio console',
        close: 'Close',
        details: 'Details',
        used: 'Used',
        usedInline: 'used',
        remaining: 'Remaining',
        reset: 'Quota reset',
        resetDone: 'Reset passed',
        updated: 'Updated {time}',
        days: 'in {n} days',
        hours: 'in {n} hours',
        noData: 'No Token Plan quota found',
        noDataHint: 'Confirm the Token Plan subscription, or run aliyun bl usage token-plan in a terminal.',
        noWindows: 'No displayable quota window was returned.',
        stale: 'Showing the last successful data',
        staleTitle: 'Data is stale',
        throttled: 'Refreshed recently; try again shortly',
        throttledAt: 'Refreshed recently; last updated {time}',
        note: 'The billing subscription end date is in the Model Studio console; this meter shows the quota reset time.',
        month: 'This month',
        week: 'This week',
        '5hour': '5-hour',
        unknownWindow: 'Other window',
        cliMissing: 'Aliyun CLI not found',
        authRequired: 'Aliyun CLI is not signed in',
        timeout: 'Query timed out',
        network: 'Network unavailable',
        badOutput: 'Unparseable CLI output',
        cliFailed: 'CLI failed',
        fetchFailed: 'Cannot reach the DSH service',
        forbidden: 'Access denied',
        loadFailed: 'Query failed',
        cliMissingHint: 'Install the Aliyun CLI, ensure aliyun is on PATH, or set ALIYUN_CLI.',
        authRequiredHint: 'Run aliyun bl auth login in a terminal.',
        timeoutHint: 'Try again later or check the network.',
        networkHint: 'Check the network and retry.',
        badOutputHint: 'Update the CLI and verify aliyun bl usage token-plan --output json works.',
        cliFailedHint: 'Run aliyun bl usage token-plan --output json in a terminal to check.',
        fetchFailedHint: 'Refresh the page and retry.',
        forbiddenHint: 'Only the owner page can access this meter.',
      },
    }

    // Only trigger styles live here; the popover card is MenuSurface's own material.
    const CSS = `
	.btp-wrap { position: relative; display: inline-flex; width: 100%; box-sizing: border-box; padding-inline: 2px; }
	.btp-trigger { position: relative; z-index: 10; display: flex; align-items: center; gap: 8px; width: 100%; height: 44px; margin: 0; padding: 6px; box-sizing: border-box; border: 0; border-radius: var(--dsw-radius-md); background: transparent; color: var(--dsw-alias-label-primary); cursor: pointer; font: inherit; white-space: nowrap; }
	.btp-trigger.btp-icon-only { width: 36px; height: 36px; padding: 0; justify-content: center; gap: 0; }
	.btp-trigger:hover { background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-primary); }
	.btp-trigger:active { background: var(--dsw-alias-interactive-bg-active); }
	.btp-trigger:focus-visible { outline: var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary)); outline-offset: 2px; }
	.btp-ring { display: block; flex: none; }
	.btp-ring-slot { display: flex; align-items: center; justify-content: center; width: 24px; height: 24px; flex: none; }
	.btp-label { display: inline-flex; align-items: baseline; gap: 4px; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
	.btp-label strong { color: var(--dsw-alias-label-primary); font-weight: inherit; }
	.btp-short, .btp-used { color: inherit; }
	.btp-dot-sep { color: var(--dsw-alias-label-tertiary); }
	.btp-pop { box-sizing: border-box; padding: 4px; box-shadow: var(--dsw-elevation-prominent); --dsw-elevation-stroke-color: var(--dsw-alias-border-l1); --dsh-menu-row-height: 34px; min-width: min(144px, calc(100vw - 24px)); max-width: min(360px, calc(100vw - 24px)); color: var(--dsw-alias-label-primary); }
	.btp-head { display: flex; align-items: center; gap: 8px; min-height: 34px; padding: 0 8px; box-sizing: border-box; font-size: 13px; line-height: 18px; }
	.btp-head-label { flex: 1; min-width: 0; font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
	.btp-pct { font-size: 16px; font-weight: 600; line-height: 20px; font-variant-numeric: tabular-nums; white-space: nowrap; }
	.btp-meter { display: flex; align-items: center; gap: 7px; padding: 4px 8px 8px; box-sizing: border-box; color: #0a7aff; }
	.btp-wave-box { flex: none; display: block; height: 18px; }
	.btp-wave { display: block; width: 100%; height: 18px; }
	.btp-track { flex: 1 1 0; min-width: 0; height: 7px; border-radius: 999px; background: color-mix(in srgb, var(--dsw-alias-label-primary) 13%, transparent); }
	.btp-dot { flex: none; display: block; width: 8px; height: 8px; border-radius: 999px; background: currentColor; }
	.btp-row { display: flex; align-items: center; gap: 8px; flex: 1; min-width: 0; }
	.btp-row-label { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
	.btp-row-meta { flex: none; color: var(--dsw-alias-label-tertiary); font-size: 12px; line-height: 16px; font-variant-numeric: tabular-nums; }
	.btp-sep { height: 1px; margin: 4px; background: var(--dsw-alias-border-l1); }
	.btp-empty { padding: 6px 8px; font-size: 12px; line-height: 16px; color: var(--dsw-alias-label-secondary); }
	.btp-meta { display: flex; flex-direction: column; gap: 2px; padding: 4px 8px 2px; font-size: 11px; line-height: 15px; color: var(--dsw-alias-label-secondary); overflow-wrap: anywhere; }
`

    function format(template, params) {
      return String(template).replace(/\{(\w+)\}/g, (match, key) => {
        const value = params?.[key]
        return value === undefined || value === null ? match : String(value)
      })
    }

    function useLanguage(ctx) {
      const locale = ctx.get('locale')
      const subscribe = React.useCallback(
        (callback) => {
          if (!locale || typeof locale.subscribe !== 'function') return () => {}
          return locale.subscribe(callback)
        },
        [locale],
      )
      const getSnapshot = React.useCallback(() => {
        let snapshot = FALLBACK_LOCALE
        try {
          snapshot = locale && typeof locale.getSnapshot === 'function' ? locale.getSnapshot() : FALLBACK_LOCALE
        } catch {
          snapshot = FALLBACK_LOCALE
        }
        return String(snapshot?.active ?? 'zh').toLowerCase().startsWith('zh') ? 'zh' : 'en'
      }, [locale])
      return React.useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
    }

    function normalizeError(raw, fallbackCode) {
      if (!raw || typeof raw !== 'object') return null
      return {
        code: typeof raw.code === 'string' ? raw.code : fallbackCode,
        message: typeof raw.message === 'string' ? raw.message : String(raw),
        hint: typeof raw.hint === 'string' ? raw.hint : undefined,
      }
    }

    function useUsage() {
      const [state, setState] = React.useState(() =>
        lastGood
          ? { status: 'ready', data: lastGood.data, error: null, fetchedAt: lastGood.fetchedAt }
          : { status: 'loading', data: null, error: null, fetchedAt: null },
      )
      const abortRef = React.useRef(null)
      const inFlightRef = React.useRef(false)
      const aliveRef = React.useRef(true)
      const startedAtRef = React.useRef(0)

      const load = React.useCallback(async (force) => {
        if (inFlightRef.current) return
        inFlightRef.current = true
        startedAtRef.current = Date.now()
        abortRef.current?.abort()
        const controller = new AbortController()
        abortRef.current = controller
        setState((previous) => ({
          ...previous,
          status: previous.data ? 'refreshing' : 'loading',
          error: null,
        }))

        const settleFailure = (error, previousPayload) => {
          if (!aliveRef.current) return
          setState((current) => {
            const carried =
              current.data ?? (previousPayload && previousPayload.ok === true ? previousPayload : null)
            return {
              status: carried ? 'ready' : 'error',
              data: carried,
              error,
              fetchedAt:
                typeof carried?.fetchedAt === 'number' ? carried.fetchedAt : current.fetchedAt,
            }
          })
        }

        try {
          const response = await fetch(`${ROUTE}${force ? '?refresh=1' : ''}`, {
            method: 'GET',
            cache: 'no-store',
            credentials: 'same-origin',
            signal: controller.signal,
          })
          let payload = null
          try {
            payload = await response.json()
          } catch {
            payload = null
          }
          if (!response.ok) {
            settleFailure(
              normalizeError(payload, response.status === 401 || response.status === 403 ? 'FORBIDDEN' : 'FETCH_FAILED') ?? {
                code: response.status === 401 || response.status === 403 ? 'FORBIDDEN' : 'FETCH_FAILED',
                message: `HTTP ${response.status}`,
              },
              payload?.previous ?? null,
            )
            return
          }
          if (!aliveRef.current) return
          if (payload && payload.ok === true) {
            lastGood = {
              data: payload,
              fetchedAt: typeof payload.fetchedAt === 'number' ? payload.fetchedAt : Date.now(),
            }
            setState({
              status: 'ready',
              data: payload,
              error: null,
              fetchedAt: lastGood.fetchedAt,
            })
            return
          }
          settleFailure(
            normalizeError(payload && payload.ok === false ? payload : null, 'FETCH_FAILED') ?? {
              code: 'FETCH_FAILED',
              message: 'unexpected response payload',
            },
            payload?.previous ?? null,
          )
        } catch (error) {
          if (error?.name === 'AbortError' || !aliveRef.current) return
          settleFailure(
            {
              code: 'FETCH_FAILED',
              message: String(error?.message ?? error),
            },
            null,
          )
        } finally {
          inFlightRef.current = false
        }
      }, [])

      React.useEffect(() => {
        aliveRef.current = true
        void load(false)
        const off = subscribeTurnEnd(() => {
          if (Date.now() - startedAtRef.current < TURN_REFRESH_GAP_MS) return
          void load(false)
        })
        return () => {
          aliveRef.current = false
          off()
          abortRef.current?.abort()
        }
      }, [load])

      const refresh = React.useCallback(() => {
        void load(true)
      }, [load])

      return { state, refresh }
    }

    function pickPrimary(data) {
      const windows = Array.isArray(data?.windows) ? data.windows.filter((item) => item && typeof item === 'object') : []
      for (const key of WINDOW_ORDER) {
        const found = windows.find((item) => item.key === key)
        if (found) return found
      }
      return windows[0] ?? null
    }

    function usedOf(window) {
      const used = window?.used
      if (typeof used !== 'number' || !Number.isFinite(used)) return null
      return Math.min(1, Math.max(0, used))
    }

    function pctOf(used) {
      if (used === null) return null
      return Math.round(used * 1000) / 10
    }

    function percentOf(window) {
      return pctOf(usedOf(window))
    }

    function formatPercent(pct) {
      if (pct === null) return '--'
      return `${pct}%`
    }

    function localeOf(language) {
      return language === 'zh' ? 'zh-CN' : 'en-US'
    }

    function formatReset(value, language) {
      if (typeof value !== 'number' || !Number.isFinite(value)) return null
      const date = new Date(value)
      if (Number.isNaN(date.getTime())) return null
      try {
        return new Intl.DateTimeFormat(localeOf(language), {
          month: '2-digit',
          day: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
        }).format(date)
      } catch {
        return date.toISOString().slice(0, 16).replace('T', ' ')
      }
    }

    function formatTime(value, language) {
      if (typeof value !== 'number' || !Number.isFinite(value)) return '--'
      try {
        return new Intl.DateTimeFormat(localeOf(language), {
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
        }).format(new Date(value))
      } catch {
        return '--'
      }
    }

    function relativeReset(value, text) {
      if (typeof value !== 'number' || !Number.isFinite(value)) return ''
      const diff = value - Date.now()
      if (diff <= 0) return text.resetDone
      if (diff < 24 * 60 * 60 * 1000) {
        return format(text.hours, { n: Math.max(1, Math.ceil(diff / (60 * 60 * 1000))) })
      }
      return format(text.days, { n: Math.ceil(diff / (24 * 60 * 60 * 1000)) })
    }

    function errorTitle(error, text) {
      switch (error?.code) {
        case 'CLI_NOT_FOUND':
          return text.cliMissing
        case 'AUTH_REQUIRED':
          return text.authRequired
        case 'TIMEOUT':
          return text.timeout
        case 'NETWORK':
          return text.network
        case 'BAD_OUTPUT':
          return text.badOutput
        case 'CLI_FAILED':
          return text.cliFailed
        case 'FETCH_FAILED':
          return text.fetchFailed
        case 'FORBIDDEN':
          return text.forbidden
        default:
          return text.loadFailed
      }
    }

    function errorHint(error, text) {
      const known = {
        CLI_NOT_FOUND: text.cliMissingHint,
        AUTH_REQUIRED: text.authRequiredHint,
        TIMEOUT: text.timeoutHint,
        NETWORK: text.networkHint,
        BAD_OUTPUT: text.badOutputHint,
        CLI_FAILED: text.cliFailedHint,
        FETCH_FAILED: text.fetchFailedHint,
        FORBIDDEN: text.forbiddenHint,
      }[error?.code]
      if (known) return known
      if (typeof error?.hint === 'string' && error.hint) return error.hint
      return text.loadFailed
    }

    function buildTitle({ text, language, state, primary, pct }) {
      if (state.error && !state.data) {
        return `${text.title} · ${errorTitle(state.error, text)}`
      }
      if (!primary || pct === null) {
        return `${text.title} · ${state.status === 'loading' ? text.loading : text.noData}`
      }
      const pieces = [
        text.title,
        `${text[primary.key] ?? text.unknownWindow} ${text.used} ${formatPercent(pct)}`,
      ]
      const reset = formatReset(primary.resetAt, language)
      if (reset) pieces.push(`${text.reset} ${reset}`)
      if (state.error) pieces.push(text.staleTitle)
      return pieces.join(' · ')
    }

    function Ring({ percent, size }) {
      const stroke = size >= 20 ? 3 : 2
      const radius = (size - stroke) / 2
      const center = size / 2
      const circumference = 2 * Math.PI * radius
      const safe = percent === null ? 0 : Math.min(100, Math.max(0, percent))
      // Used share is drawn in gray, the remaining share in blue, both starting at 12 o'clock.
      const usedDash = (circumference * safe) / 100
      const remainingDash = Math.max(circumference - usedDash, 0)
      return h(
        'svg',
        {
          width: size,
          height: size,
          viewBox: `0 0 ${size} ${size}`,
          className: 'btp-ring',
          'aria-hidden': true,
          fill: 'none',
        },
        h(
          'g',
          { transform: `rotate(-90 ${center} ${center})` },
          h('circle', {
            cx: center,
            cy: center,
            r: radius,
            stroke: RING_TRACK,
            strokeWidth: stroke,
          }),
          percent === null || remainingDash <= 0
            ? null
            : h('circle', {
                cx: center,
                cy: center,
                r: radius,
                stroke: BLUE,
                strokeWidth: stroke,
                strokeLinecap: 'butt',
                strokeDasharray: `${remainingDash} ${usedDash}`,
                // The blue tail ends at 12 o'clock, so usage eats it from there clockwise.
                strokeDashoffset: -usedDash,
              }),
        ),
      )
    }

    function windowRank(key) {
      const index = WINDOW_ORDER.indexOf(key)
      return index === -1 ? WINDOW_ORDER.length : index
    }

    function createMeter(ctx) {
      return function Meter({ wide = true }) {
        const language = useLanguage(ctx)
        const text = TEXT[language] ?? TEXT.zh
        const { state, refresh } = useUsage()
        const [open, setOpen] = React.useState(false)
        const rootRef = React.useRef(null)

        const primary = pickPrimary(state.data)
        const pct = percentOf(primary)
        const error = state.error
        // A failed refresh keeps the last known percentage on screen; the card says what failed.
        const ringPercent = pct
        const waveShare = ringPercent === null ? 0 : Math.min(100, Math.max(0, ringPercent))
        const busy = state.status === 'loading' || state.status === 'refreshing'
        const title = buildTitle({ text, language, state, primary, pct })
        const ariaLabel = `${title} · ${text.openDetails}`
        const refreshLabel =
          state.status === 'loading' ? text.loading : state.status === 'refreshing' ? text.refreshing : text.refresh
        const windows = Array.isArray(state.data?.windows)
          ? state.data.windows.filter((item) => item && typeof item === 'object')
          : []
        const sortedWindows = windows
          .slice()
          .sort((a, b) => windowRank(a.key) - windowRank(b.key))
        const hasQuotaData = state.data ? state.data.hasQuotaData !== false : true

        useDismissOnOutsidePointer(rootRef, open, setOpen)

        React.useEffect(() => {
          if (!open) return undefined
          const onKeyDown = (event) => {
            if (event.key !== 'Escape') return
            setOpen(false)
          }
          document.addEventListener('keydown', onKeyDown, true)
          return () => document.removeEventListener('keydown', onKeyDown, true)
        }, [open])

        const openConsole = () => {
          try {
            window.open(CONSOLE_URL, '_blank', 'noopener,noreferrer')
          } catch {
            // a blocked popup needs no extra handling; the meter stays usable
          }
        }

        const metaLines = []
        if (busy && !state.data) metaLines.push(text.loading)
        if (error) metaLines.push(`${errorTitle(error, text)} · ${errorHint(error, text)}`)
        if (state.data && state.data.throttled === true) {
          metaLines.push(
            typeof state.fetchedAt === 'number'
              ? format(text.throttledAt, { time: formatTime(state.fetchedAt, language) })
              : text.throttled,
          )
        }
        if (primary && typeof primary.resetAt === 'number') {
          const reset = formatReset(primary.resetAt, language) ?? '—'
          metaLines.push(`${text.reset} ${reset} · ${relativeReset(primary.resetAt, text)}`)
        }
        const updatedText = typeof state.fetchedAt === 'number'
          ? format(text.updated, { time: formatTime(state.fetchedAt, language) })
          : null

        return h(
          'div',
          { className: 'btp-wrap', ref: rootRef },
          h(
            'button',
            {
              type: 'button',
              className: `btp-trigger${wide ? '' : ' btp-icon-only'}`,
              title,
              'aria-label': ariaLabel,
              'aria-haspopup': 'dialog',
              'aria-expanded': open ? 'true' : 'false',
              onClick: () => setOpen((current) => !current),
            },
            h(
              'span',
              { className: 'btp-ring-slot', 'aria-hidden': true },
              h(Ring, { percent: ringPercent, size: 24 }),
            ),
            wide
              ? h(
                  'span',
                  { className: 'btp-label' },
                  h('span', { className: 'btp-short' }, text.short),
                  h('span', { className: 'btp-dot-sep' }, '·'),
                  language === 'zh'
                    ? [
                        h('span', { key: 'used', className: 'btp-used' }, text.usedInline),
                        h('strong', { key: 'pct' }, formatPercent(ringPercent)),
                      ]
                    : [
                        h('strong', { key: 'pct' }, formatPercent(ringPercent)),
                        h('span', { key: 'used', className: 'btp-used' }, text.usedInline),
                      ],
                )
              : null,
          ),
          open
            ? h(
                MenuSurface,
                {
                  className: 'btp-pop',
                  role: 'dialog',
                  'aria-label': text.title,
                  style: {
                    position: 'absolute',
                    bottom: 'calc(100% + 4px)',
                    left: 0,
                    zIndex: 100,
                    width: 264,
                    maxWidth: 'calc(100vw - 24px)',
                  },
                },
                h(
                  'div',
                  { className: 'btp-head' },
                  h(IconGaugeOutlineRegular, { size: 14 }),
                  h('span', { className: 'btp-head-label' }, text.subtitle),
                  h('span', { className: 'btp-pct' }, formatPercent(pct)),
                ),
                h(
                  'div',
                  { className: 'btp-meter', 'aria-hidden': true },
                  waveShare > 0
                    ? h(
                        'span',
                        {
                          className: 'btp-wave-box',
                          // wave + track + dot + 2×7px gaps span the row, so the wave's share is
                          // measured against (row − dot − gaps) and subtracts its own part of that.
                          style: { width: `calc(${waveShare}% - ${(waveShare * 0.22).toFixed(2)}px)` },
                        },
                        h(
                          'svg',
                          {
                            className: 'btp-wave',
                            viewBox: '0 0 88 18',
                            preserveAspectRatio: 'none',
                            fill: 'none',
                          },
                          h('path', {
                            d: 'M2 9 Q 5.75 -2 9.5 9 T 24.5 9 T 39.5 9 T 54.5 9 T 69.5 9 T 84.5 9',
                            stroke: 'currentColor',
                            strokeWidth: 4.2,
                            strokeLinecap: 'round',
                            strokeLinejoin: 'round',
                            vectorEffect: 'non-scaling-stroke',
                          }),
                        ),
                      )
                    : null,
                  h('span', { className: 'btp-track' }),
                  h('span', { className: 'btp-dot' }),
                ),
                state.data && sortedWindows.length === 0 && !error
                  ? h(
                      'div',
                      { className: 'btp-empty' },
                      hasQuotaData ? text.noWindows : `${text.noData} ${text.noDataHint}`,
                    )
                  : null,
                h('div', { className: 'btp-sep', role: 'separator' }),
                h(
                  MenuItemButton,
                  {
                    icon: h(IconRefreshOutlineRegular, { size: 14 }),
                    disabled: busy,
                    onSelect: refresh,
                  },
                  h(
                    'span',
                    { className: 'btp-row' },
                    h('span', { className: 'btp-row-label' }, refreshLabel),
                    updatedText ? h('span', { className: 'btp-row-meta' }, updatedText) : null,
                  ),
                ),
                h(
                  MenuItemButton,
                  {
                    icon: h(IconLinkOutlineRegular, { size: 14 }),
                    onSelect: openConsole,
                  },
                  text.console,
                ),
                metaLines.length > 0
                  ? h(
                      'div',
                      { className: 'btp-meta' },
                      metaLines.map((line, index) => h('div', { key: index, className: 'btp-meta-line' }, line)),
                    )
                  : null,
              )
            : null,
        )
      }
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        const Meter = createMeter(ctx)
        ctx.effect(
          () => {
            if (typeof document === 'undefined') return () => {}
            const style = document.createElement('style')
            style.setAttribute('data-btp', 'bailian-token-plan')
            style.textContent = CSS
            document.head.appendChild(style)
            return () => {
              style.remove()
            }
          },
          'bailian-token-plan: styles',
        )
        ctx.effect(
          () =>
            ctx.slots.inject('sidebar.footer.action', () =>
              ctx.slots.register(
                {
                  name: 'sidebar.footer.action',
                  id: 'bailian-token-plan',
                  order: 10,
                },
                Meter,
              ),
            ),
          'bailian-token-plan: footer action',
        )
        ctx.effect(
          () =>
            ctx.slots.inject('conversation.chat.turnTail', () =>
              ctx.slots.register(
                {
                  name: 'conversation.chat.turnTail',
                  id: 'bailian-token-plan.turn-end',
                  order: 200,
                },
                TurnEndSignal,
              ),
            ),
          'bailian-token-plan: turn-end signal',
        )
      },
    }
  },
})
