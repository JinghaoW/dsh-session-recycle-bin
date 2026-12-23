window.__ModuleLoader__.load({
  id: '@jinghaow_npm/dsh-session-recycle-bin',
  factory(require) {
    const React = require('react')
    const { useCallback, useEffect, useRef, useState } = React
    const h = React.createElement
    const NS = 'sessionBin'
    const API = '/session-bin'

    // ---------------------------------------------------------------- locale
    const ZH = {
      'menu.delete': '移入回收站…',
      'confirm.title': '安全退出并移入回收站？',
      'confirm.running': '该会话正在运行：确认后将先停止当前生成与后台任务。',
      'confirm.safeExitTitle': '安全退出会话',
      'confirm.safeExitBody': '移入回收站前，会先停止正在进行的生成、后台任务和定时唤醒，把会话记录保存到磁盘并退出当前会话，再把会话文件移入回收站。',
      'confirm.binHint': '移入回收站后可在「回收站」中恢复；恢复前它不会出现在工作区会话列表里。',
      'confirm.ack': '我已知晓：将先安全退出该会话',
      'confirm.action': '安全退出并移入回收站',
      'confirm.working': '正在安全退出并移入回收站…',
      'cancel': '取消',
      'close': '关闭',
      'bin.title': '回收站',
      'bin.subtitle': '移入回收站的会话可以恢复到原工作区，也可以永久删除。',
      'bin.empty': '回收站是空的',
      'bin.refresh': '刷新',
      'bin.refreshing': '刷新中…',
      'bin.loading': '正在读取回收站…',
      'bin.loadFailed': '无法读取回收站',
      'bin.retry': '重试',
      'bin.restore': '恢复',
      'bin.restoring': '正在恢复…',
      'bin.purge': '永久删除',
      'bin.purging': '正在永久删除…',
      'bin.purgeConfirm': '永久删除后无法恢复，确认删除这个会话吗？',
      'bin.purgeConfirmAction': '确认永久删除',
      'bin.purgeHint': '此操作不可撤销',
      'bin.deletedAt': '删除于',
      'bin.workspace': '原工作区',
      'bin.unknownWorkspace': '未归属工作区',
      'bin.memoryLive': '宿主内存：仍驻留（重启后释放）',
      'bin.memoryReleased': '宿主内存：已释放',
      'notice.deleted': '已安全退出并移入回收站',
      'notice.restored': '会话已恢复到工作区',
      'notice.purged': '已永久删除',
      'error.unarchiveRollback': '会话未能移入回收站，且恢复可见性失败；请到归档列表中查看该会话。',
      'error.verifyFailed': '无法确认会话是否已移入回收站；请先打开回收站刷新，确认条目不在其中后再决定是否重试。',
    }
    const EN = {
      'menu.delete': 'Move to recycle bin…',
      'confirm.title': 'Safely exit and move to recycle bin?',
      'confirm.running': 'This session is running: confirming will stop its current generation and background work first.',
      'confirm.safeExitTitle': 'Safely exit the session',
      'confirm.safeExitBody': 'Before moving it, the session\'s running generation, background jobs, and scheduled wakeups are stopped, its log is saved to disk, and the open conversation is exited. The session files are then moved into the recycle bin.',
      'confirm.binHint': 'It can be restored from Recycle bin; until then it no longer appears in the workspace session list.',
      'confirm.ack': 'I understand: the session will be safely exited first',
      'confirm.action': 'Safely exit and move to recycle bin',
      'confirm.working': 'Safely exiting and moving to recycle bin…',
      'cancel': 'Cancel',
      'close': 'Close',
      'bin.title': 'Recycle bin',
      'bin.subtitle': 'Sessions moved here can be restored to their workspace or permanently deleted.',
      'bin.empty': 'The recycle bin is empty',
      'bin.refresh': 'Refresh',
      'bin.refreshing': 'Refreshing…',
      'bin.loading': 'Reading the recycle bin…',
      'bin.loadFailed': 'Could not read the recycle bin',
      'bin.retry': 'Retry',
      'bin.restore': 'Restore',
      'bin.restoring': 'Restoring…',
      'bin.purge': 'Delete permanently',
      'bin.purging': 'Deleting permanently…',
      'bin.purgeConfirm': 'A permanent deletion cannot be undone. Delete this session?',
      'bin.purgeConfirmAction': 'Delete permanently',
      'bin.purgeHint': 'This cannot be undone',
      'bin.deletedAt': 'Deleted',
      'bin.workspace': 'Workspace',
      'bin.unknownWorkspace': 'No workspace',
      'bin.memoryLive': 'Host memory: still resident (released on restart)',
      'bin.memoryReleased': 'Host memory: released',
      'notice.deleted': 'Safely exited and moved to the recycle bin',
      'notice.restored': 'Session restored to its workspace',
      'notice.purged': 'Permanently deleted',
      'error.unarchiveRollback': 'The session was not moved, and making it visible again failed; look for it in the archived list.',
      'error.verifyFailed': 'Could not confirm whether the session reached the recycle bin; open the bin and refresh first, then retry only if the entry is absent.',
    }

    // ----------------------------------------------------------- tiny store
    function createStore(initial) {
      let state = initial
      const listeners = new Set()
      return {
        getSnapshot: () => state,
        subscribe(listener) {
          listeners.add(listener)
          return () => { listeners.delete(listener) }
        },
        set(update) {
          const next = typeof update === 'function' ? update(state) : update
          if (next === state) return
          state = next
          for (const listener of [...listeners]) listener()
        },
      }
    }

    const store = createStore({
      confirm: null,
      binOpen: false,
      entries: [],
      binLoading: false,
      binError: null,
      busyId: null,
      notice: null,
    })

    function messageOf(error) {
      return error instanceof Error ? error.message : String(error)
    }

    async function call(path, body, method) {
      const verb = method || 'POST'
      const init = { method: verb, credentials: 'same-origin', headers: { accept: 'application/json' } }
      if (verb === 'POST') {
        init.headers['content-type'] = 'application/json'
        init.headers['x-session-bin-request'] = '1'
        init.body = JSON.stringify(body || {})
      }
      let response
      try {
        response = await fetch(API + path, init)
      } catch (error) {
        throw new Error('无法连接宿主服务：' + messageOf(error))
      }
      let payload = null
      try { payload = await response.json() } catch { /* non-JSON */ }
      if (!response.ok || payload === null || payload.ok !== true) {
        const message = payload && payload.error && payload.error.message
          ? payload.error.message
          : '请求失败（HTTP ' + response.status + '）'
        const failure = new Error(message)
        failure.code = payload && payload.error ? payload.error.code : 'http-' + response.status
        throw failure
      }
      return payload.value
    }

    let refreshSeq = 0
    async function refreshBin() {
      const seq = ++refreshSeq
      store.set(s => ({ ...s, binLoading: true, binError: null }))
      try {
        const value = await call('/list', null, 'GET')
        if (seq !== refreshSeq) return
        store.set(s => ({ ...s, binLoading: false, entries: Array.isArray(value.entries) ? value.entries : [] }))
      } catch (error) {
        if (seq !== refreshSeq) return
        store.set(s => ({ ...s, binLoading: false, binError: messageOf(error) }))
      }
    }

    // ------------------------------------------------------------- artwork
    function IconTrash({ size }) {
      return h('svg', {
        width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
        strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
      },
        h('path', { d: 'M4 7h16' }),
        h('path', { d: 'M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2' }),
        h('path', { d: 'M6.5 7l.9 12a1 1 0 0 0 1 .9h7.2a1 1 0 0 0 1-.9l.9-12' }),
        h('path', { d: 'M10 11v5M14 11v5' }),
      )
    }

    function IconRestore({ size }) {
      return h('svg', {
        width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
        strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
      },
        h('path', { d: 'M4 12a8 8 0 1 0 2.6-5.9' }),
        h('path', { d: 'M4 5v4h4' }),
      )
    }

    // -------------------------------------------------------------- styling
    const CSS = `
.srb-menu-item{display:flex;align-items:center;gap:6px;width:100%;min-height:var(--dsh-menu-row-height,34px);box-sizing:border-box;padding:6px 8px;border:0;border-radius:var(--dsw-radius-md,8px);background:transparent;color:var(--dsw-alias-state-error-primary);font:inherit;font-size:13px;line-height:20px;text-align:left;cursor:pointer}
.srb-menu-item:hover:not(:disabled),.srb-menu-item:focus-visible:not(:disabled){background:var(--dsw-alias-interactive-bg-hover-danger,var(--dsw-alias-bg-layer-2));outline:none}
.srb-backdrop{position:fixed;inset:0;z-index:1300;display:flex;align-items:center;justify-content:center;padding:max(24px,var(--dsh-frame-overlay-top,24px)) 24px;background:var(--dsw-alias-bg-mask-1,rgba(0,0,0,.42));pointer-events:auto}
.srb-dialog{width:min(560px,100%);max-height:100%;display:flex;flex-direction:column;box-sizing:border-box;border:1px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-panel,16px);background:var(--dsw-alias-bg-overlay);color:var(--dsw-alias-label-primary);box-shadow:var(--dsw-elevation-prominent,0 18px 60px rgba(0,0,0,.32));outline:none;overflow:hidden}
.srb-dialog-wide{width:min(680px,100%)}
.srb-head{display:flex;align-items:center;gap:10px;padding:18px 20px 6px}
.srb-head-icon{display:inline-flex;align-items:center;justify-content:center;width:32px;height:32px;border-radius:10px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-state-error-primary);flex:none}
.srb-head-icon-neutral{color:var(--dsw-alias-label-secondary)}
.srb-title{margin:0;font-size:16px;font-weight:600;line-height:1.4}
.srb-body{padding:4px 20px 14px;overflow:auto;font-size:13px;line-height:1.6;color:var(--dsw-alias-label-secondary)}
.srb-session-name{margin:6px 0 10px;font-size:14px;font-weight:600;color:var(--dsw-alias-label-primary);word-break:break-word}
.srb-badge{display:inline-flex;align-items:center;gap:6px;margin:0 0 10px;padding:4px 10px;border-radius:999px;font-size:12px;line-height:1.5;color:var(--dsw-alias-state-warn-primary);background:var(--dsw-alias-bg-layer-2)}
.srb-notice{margin:0 0 12px;padding:10px 12px;border:1px solid var(--dsw-alias-border-l1);border-radius:10px;background:var(--dsw-alias-bg-layer-1)}
.srb-notice strong{display:block;margin-bottom:2px;font-size:13px;color:var(--dsw-alias-label-primary)}
.srb-notice p{margin:0}
.srb-hint{margin:0 0 12px}
.srb-ack{display:flex;align-items:flex-start;gap:8px;margin:0;padding:10px 12px;border-radius:10px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);cursor:pointer;user-select:none}
.srb-ack input{margin:3px 0 0;flex:none;accent-color:var(--dsw-alias-brand-primary)}
.srb-error{margin-top:10px;padding:8px 10px;border-radius:8px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-state-error-primary);font-size:12px;line-height:1.5;word-break:break-word}
.srb-footer{display:flex;justify-content:flex-end;gap:8px;padding:12px 20px 18px;flex-wrap:wrap}
.srb-btn{appearance:none;height:34px;padding:0 14px;border:1px solid var(--dsw-alias-border-l2);border-radius:9px;background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;cursor:pointer;white-space:nowrap}
.srb-btn:hover:not(:disabled){background:var(--dsw-alias-bg-layer-2)}
.srb-btn:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}
.srb-btn:disabled{opacity:.5;cursor:not-allowed}
.srb-btn-danger{border-color:var(--dsw-alias-state-error-primary);background:var(--dsw-alias-state-error-primary);color:var(--dsw-alias-label-primary-foreground,#fff)}
.srb-btn-danger:hover:not(:disabled){background:var(--dsw-alias-state-error-primary);opacity:.9}
.srb-btn-quiet{border-color:transparent}
.srb-btn-small{height:28px;padding:0 10px;font-size:12px;border-radius:8px}
.srb-bin-bar{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:0 20px 8px}
.srb-bin-sub{margin:0;font-size:13px;line-height:1.6;color:var(--dsw-alias-label-secondary)}
.srb-bin-list{list-style:none;margin:0;padding:0 12px 4px;overflow:auto}
.srb-bin-row{display:flex;align-items:center;gap:12px;padding:12px 8px;border-top:1px solid var(--dsw-alias-border-l1)}
.srb-bin-row:first-child{border-top:0}
.srb-bin-main{flex:1;min-width:0}
.srb-bin-name{margin:0 0 2px;font-size:13px;font-weight:600;color:var(--dsw-alias-label-primary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.srb-bin-meta{margin:0;font-size:12px;line-height:1.6;color:var(--dsw-alias-label-secondary);word-break:break-word}
.srb-bin-actions{display:flex;gap:6px;flex:none;flex-wrap:wrap;justify-content:flex-end}
.srb-bin-confirm{flex:1;min-width:0;padding:10px 12px;border:1px solid var(--dsw-alias-state-error-primary);border-radius:10px;background:var(--dsw-alias-bg-layer-1)}
.srb-bin-confirm p{margin:0 0 8px;font-size:13px;line-height:1.5;color:var(--dsw-alias-label-primary)}
.srb-bin-confirm .srb-bin-hint{margin:0 0 8px;font-size:12px;color:var(--dsw-alias-label-secondary)}
.srb-empty{padding:28px 20px;text-align:center;color:var(--dsw-alias-label-secondary);font-size:13px}
.srb-load-failed-title{margin:0 0 4px;font-size:13px;font-weight:600;color:var(--dsw-alias-label-primary)}
.srb-load-failed-detail{margin:0 0 12px;font-size:12px;color:var(--dsw-alias-state-error-primary);word-break:break-word}
.srb-spinner{display:inline-block;width:12px;height:12px;margin-right:6px;border:2px solid var(--dsw-alias-border-l2);border-top-color:var(--dsw-alias-brand-primary);border-radius:50%;animation:srb-spin .8s linear infinite;vertical-align:-2px}
@keyframes srb-spin{to{transform:rotate(360deg)}}
.srb-toast{position:fixed;right:20px;bottom:20px;z-index:1310;pointer-events:auto;display:flex;align-items:center;gap:8px;max-width:min(420px,calc(100vw - 40px));padding:10px 14px;border:1px solid var(--dsw-alias-border-l1);border-radius:12px;background:var(--dsw-alias-bg-overlay);color:var(--dsw-alias-label-primary);box-shadow:var(--dsw-elevation-prominent,0 10px 30px rgba(0,0,0,.24));font-size:13px;line-height:1.5}
.srb-dot{width:8px;height:8px;border-radius:50%;background:var(--dsw-alias-state-success-primary);flex:none}
.srb-foot{flex:none;display:flex;align-items:center;width:100%;height:42px;margin:8px 0 0;box-sizing:border-box}
.srb-foot-rail{flex:none;display:flex;align-items:center;justify-content:center;width:36px;height:36px;margin:8px 0 10px}
.srb-footer-btn{position:relative;display:flex;align-items:center;gap:var(--dsh-sidebar-label-gap,8px);width:100%;height:42px;box-sizing:border-box;padding:0 calc(var(--dsh-sidebar-row-padding,12px) - var(--dsh-sidebar-paint-inset,0px));border:0;border-inline:var(--dsh-sidebar-paint-inset,0px) solid transparent;border-radius:var(--dsw-radius-md,10px);background:transparent;background-clip:padding-box;color:var(--dsw-alias-label-primary);font:inherit;font-size:14px;line-height:22px;text-align:left;cursor:pointer;overflow:hidden}
.srb-footer-btn:hover,.srb-footer-btn:focus-visible{background-color:var(--dsw-alias-interactive-bg-hover,var(--dsw-alias-bg-layer-2));outline:none}
.srb-footer-rail .srb-footer-btn,.srb-footer-btn.srb-footer-rail-btn{width:36px;height:36px;padding:0;justify-content:center;gap:0;border-inline:0;background-clip:border-box;border-radius:var(--dsw-radius-md,12px);overflow:visible}
.srb-count{min-width:18px;height:18px;margin-left:auto;padding:0 5px;box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;border-radius:999px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);font-size:11px;line-height:1}
.srb-rail-badge{position:absolute;top:-3px;right:-3px;min-width:16px;height:16px;padding:0 4px;box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;border-radius:999px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);font-size:10px;line-height:1;pointer-events:none}
.srb-sr{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}
@media (prefers-reduced-motion:reduce){.srb-spinner{animation:none}}
`

    // ------------------------------------------------------------ formatting
    function formatTime(value) {
      try {
        const date = new Date(value)
        if (Number.isNaN(date.getTime())) return String(value || '')
        return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(date)
      } catch {
        return String(value || '')
      }
    }

    function formatBytes(bytes) {
      const n = Number(bytes)
      if (!Number.isFinite(n) || n <= 0) return '0 KB'
      if (n < 1024) return n + ' B'
      if (n < 1024 * 1024) return (n / 1024).toFixed(n < 10240 ? 1 : 0) + ' KB'
      return (n / (1024 * 1024)).toFixed(1) + ' MB'
    }

    // -------------------------------------------------------------- dialogs
    // Body-portaled dialogs own keyboard focus: move it inside on open, keep
    // Tab/Shift+Tab within the dialog, and return it to the trigger on close.
    function useModalFocus(dialogRef) {
      useEffect(() => {
        const node = dialogRef.current
        const previous = document.activeElement
        if (node) {
          try { node.focus({ preventScroll: true }) } catch { node.focus() }
        }
        const onKeyDown = (event) => {
          if (event.key !== 'Tab' || !node) return
          const items = Array.from(node.querySelectorAll('button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'))
          if (items.length === 0) { event.preventDefault(); node.focus(); return }
          const first = items[0]
          const last = items[items.length - 1]
          const active = document.activeElement
          // A row action can remove the focused button (inline purge confirm,
          // restore, permanent delete), dropping focus to <body>. Re-enter the
          // dialog from whichever end the Tab direction implies.
          if (!node.contains(active)) {
            event.preventDefault()
            ;(event.shiftKey ? last : first).focus()
            return
          }
          if (event.shiftKey && (active === first || active === node)) {
            event.preventDefault(); last.focus()
          } else if (!event.shiftKey && active === last) {
            event.preventDefault(); first.focus()
          }
        }
        document.addEventListener('keydown', onKeyDown, true)
        return () => {
          document.removeEventListener('keydown', onKeyDown, true)
          if (previous && typeof previous.focus === 'function') {
            try { previous.focus({ preventScroll: true }) } catch { try { previous.focus() } catch { /* detached */ } }
          }
        }
      }, [])
    }

    function ConfirmDialog({ confirm, ack, setAck, onCancel, onConfirm, t }) {
      const dialogRef = useRef(null)
      const busy = confirm.phase === 'busy'
      useModalFocus(dialogRef)
      return h('div', {
        className: 'srb-backdrop',
        onMouseDown: (event) => { if (event.target === event.currentTarget && !busy) onCancel() },
      },
        h('div', {
          ref: dialogRef, tabIndex: -1, className: 'srb-dialog', role: 'alertdialog', 'aria-modal': 'true',
          'aria-labelledby': 'srb-confirm-title', 'aria-describedby': 'srb-confirm-desc',
        },
          h('div', { className: 'srb-head' },
            h('span', { className: 'srb-head-icon' }, h(IconTrash, { size: 17 })),
            h('h2', { id: 'srb-confirm-title', className: 'srb-title' }, t('confirm.title')),
          ),
          h('div', { id: 'srb-confirm-desc', className: 'srb-body' },
            h('p', { className: 'srb-session-name' }, '「' + (confirm.displayTitle || confirm.sessionId) + '」'),
            confirm.running ? h('p', { className: 'srb-badge' }, t('confirm.running')) : null,
            h('div', { className: 'srb-notice' },
              h('strong', null, t('confirm.safeExitTitle')),
              h('p', null, t('confirm.safeExitBody')),
            ),
            h('p', { className: 'srb-hint' }, t('confirm.binHint')),
            h('label', { className: 'srb-ack' },
              h('input', {
                type: 'checkbox', checked: ack, disabled: busy,
                onChange: (event) => setAck(event.target.checked),
              }),
              h('span', null, t('confirm.ack')),
            ),
            confirm.error ? h('div', { className: 'srb-error', role: 'alert' }, confirm.error) : null,
          ),
          h('div', { className: 'srb-footer' },
            h('button', { type: 'button', className: 'srb-btn', disabled: busy, onClick: onCancel }, t('cancel')),
            h('button', {
              type: 'button', className: 'srb-btn srb-btn-danger', disabled: busy || !ack, onClick: onConfirm,
            }, busy ? h(React.Fragment, null, h('span', { className: 'srb-spinner', 'aria-hidden': true }), t('confirm.working')) : t('confirm.action')),
          ),
        ),
      )
    }

    function BinDialog({ view, purgeTarget, setPurgeTarget, onClose, onRestore, onPurge, onRefresh, t }) {
      const dialogRef = useRef(null)
      const purgeCancelRef = useRef(null)
      const busy = view.busyId !== null
      useModalFocus(dialogRef)
      // The focused "永久删除" button is replaced by the inline confirm group;
      // move focus onto its safe default so it never drops to <body>.
      useEffect(() => {
        if (purgeTarget !== null && purgeCancelRef.current) {
          try { purgeCancelRef.current.focus({ preventScroll: true }) } catch { purgeCancelRef.current.focus() }
        } else if (purgeTarget === null && dialogRef.current
          && !dialogRef.current.contains(document.activeElement)) {
          // Inline confirm closed (cancel or completed action): bring focus
          // back into the dialog instead of leaving it on <body>.
          try { dialogRef.current.focus({ preventScroll: true }) } catch { dialogRef.current.focus() }
        }
      }, [purgeTarget])
      const entries = view.entries
      return h('div', {
        className: 'srb-backdrop',
        onMouseDown: (event) => {
          if (event.target !== event.currentTarget || busy) return
          setPurgeTarget(null)
          onClose()
        },
      },
        h('div', {
          ref: dialogRef, tabIndex: -1, className: 'srb-dialog srb-dialog-wide', role: 'dialog', 'aria-modal': 'true',
          'aria-labelledby': 'srb-bin-title', 'aria-describedby': 'srb-bin-sub',
        },
          h('div', { className: 'srb-head' },
            h('span', { className: 'srb-head-icon srb-head-icon-neutral' }, h(IconTrash, { size: 17 })),
            h('h2', { id: 'srb-bin-title', className: 'srb-title' }, t('bin.title')),
          ),
          h('div', { className: 'srb-bin-bar' },
            h('p', { id: 'srb-bin-sub', className: 'srb-bin-sub' }, t('bin.subtitle')),
            h('button', {
              type: 'button', className: 'srb-btn srb-btn-quiet srb-btn-small', disabled: view.binLoading || busy,
              onClick: onRefresh,
            }, view.binLoading
              ? h(React.Fragment, null, h('span', { className: 'srb-spinner', 'aria-hidden': true }), t('bin.refreshing'))
              : t('bin.refresh')),
          ),
          view.binError && entries.length > 0
            ? h('div', { className: 'srb-error', role: 'alert', style: { margin: '0 20px 8px' } }, view.binError)
            : null,
          view.binError && entries.length === 0
            ? h('div', { className: 'srb-empty srb-load-failed', role: 'alert' },
              h('p', { className: 'srb-load-failed-title' }, t('bin.loadFailed')),
              h('p', { className: 'srb-load-failed-detail' }, view.binError),
              h('button', { type: 'button', className: 'srb-btn srb-btn-small', onClick: onRefresh }, t('bin.retry')),
            )
            : view.binLoading && entries.length === 0
              ? h('div', { className: 'srb-empty', role: 'status' }, h('span', { className: 'srb-spinner', 'aria-hidden': true }), t('bin.loading'))
              : entries.length === 0
                ? h('div', { className: 'srb-empty' }, t('bin.empty'))
                : h('ul', { className: 'srb-bin-list' },
                entries.map((entry) => {
                  const rowBusy = view.busyId === entry.entryId
                  const confirming = purgeTarget === entry.entryId
                  const workspace = entry.workspaceTitle || (entry.workspacePath ? entry.workspacePath : t('bin.unknownWorkspace'))
                  const memoryLabel = (entry.liveSession || entry.liveAgent) ? t('bin.memoryLive') : t('bin.memoryReleased')
                  const metaLine = t('bin.workspace') + '：' + workspace + ' · ' + t('bin.deletedAt') + ' ' + formatTime(entry.deletedAt) + ' · ' + formatBytes(entry.sizeBytes) + ' · ' + memoryLabel
                  return h('li', { key: entry.entryId, className: 'srb-bin-row' },
                    confirming
                      ? h('div', { className: 'srb-bin-confirm', role: 'group', 'aria-label': t('bin.purge') },
                        h('p', null, '「' + (entry.title || entry.sessionId) + '」'),
                        h('p', null, t('bin.purgeConfirm')),
                        h('p', { className: 'srb-bin-hint' }, t('bin.purgeHint')),
                        h('div', { className: 'srb-bin-actions' },
                          h('button', {
                            ref: purgeCancelRef,
                            type: 'button', className: 'srb-btn srb-btn-small', disabled: rowBusy,
                            onClick: () => setPurgeTarget(null),
                          }, t('cancel')),
                          h('button', {
                            type: 'button', className: 'srb-btn srb-btn-small srb-btn-danger', disabled: rowBusy,
                            onClick: () => { void onPurge(entry.entryId) },
                          }, rowBusy ? t('bin.purging') : t('bin.purgeConfirmAction')),
                        ),
                      )
                      : h(React.Fragment, null,
                        h('div', { className: 'srb-bin-main' },
                          h('p', { className: 'srb-bin-name', title: entry.title || entry.sessionId }, entry.title || entry.sessionId),
                          h('p', { className: 'srb-bin-meta' }, metaLine),
                        ),
                        h('div', { className: 'srb-bin-actions' },
                          h('button', {
                            type: 'button', className: 'srb-btn srb-btn-small', disabled: busy,
                            onClick: () => { void onRestore(entry.entryId) },
                          }, rowBusy && view.busyKind === 'restore'
                            ? h(React.Fragment, null, h('span', { className: 'srb-spinner', 'aria-hidden': true }), t('bin.restoring'))
                            : h(React.Fragment, null, h(IconRestore, { size: 13 }), ' ', t('bin.restore'))),
                          h('button', {
                            type: 'button', className: 'srb-btn srb-btn-small srb-btn-quiet', disabled: busy,
                            style: { color: 'var(--dsw-alias-state-error-primary)' },
                            onClick: () => setPurgeTarget(entry.entryId),
                          }, t('bin.purge')),
                        ),
                      ),
                  )
                }),
              ),
          h('div', { className: 'srb-footer' },
            h('button', {
              type: 'button', className: 'srb-btn', disabled: busy,
              onClick: () => { setPurgeTarget(null); onClose() },
            }, t('close')),
          ),
        ),
      )
    }

    // ------------------------------------------------------------ components
    function DeleteMenuItem({ sessionId, displayTitle, useMenuOpenState, requestDelete, t }) {
      const [, setMenuOpen] = useMenuOpenState()
      return h('button', {
        type: 'button', role: 'menuitem', className: 'srb-menu-item', 'aria-haspopup': 'dialog',
        onClick: () => { setMenuOpen(false); requestDelete(sessionId, displayTitle) },
      }, h(IconTrash, { size: 14 }), h('span', null, t('menu.delete')))
    }

    function BinButton({ wide, useView, openBin, t }) {
      const count = useView(s => s.entries.length)
      const badgeText = count > 99 ? '99+' : String(count)
      if (!wide) {
        const label = count > 0 ? t('bin.title') + ' · ' + count : t('bin.title')
        return h(React.Fragment, null,
          h('style', null, CSS),
          h('div', { className: 'srb-foot-rail' },
            h('button', {
              type: 'button', className: 'srb-footer-btn srb-footer-rail-btn', onClick: openBin,
              'aria-label': label, title: label,
            },
              h(IconTrash, { size: 18 }),
              count > 0 ? h('span', { className: 'srb-rail-badge', 'aria-hidden': true }, badgeText) : null,
            ),
          ),
        )
      }
      return h(React.Fragment, null,
        h('style', null, CSS),
        h('div', { className: 'srb-foot' },
          h('button', { type: 'button', className: 'srb-footer-btn', onClick: openBin, title: t('bin.title') },
            h(IconTrash, { size: 16 }),
            h('span', null, t('bin.title')),
            count > 0 ? h('span', { className: 'srb-count', 'aria-label': String(count) }, badgeText) : null,
          ),
        ),
      )
    }

    function Overlay(props) {
      const { useView, t } = props
      // The host portal mounts dialogs directly under document.body so their
      // fixed layer sits above the drawer, menus and native modals.
      const Portal = props.useDocumentPortal()
      const view = useView(s => s)
      const [ack, setAck] = useState(false)
      const [purgeTarget, setPurgeTarget] = useState(null)
      const confirmId = view.confirm ? view.confirm.sessionId : null
      useEffect(() => { setAck(false) }, [confirmId])
      useEffect(() => { if (!view.binOpen) setPurgeTarget(null) }, [view.binOpen])
      useEffect(() => {
        if (!view.notice) return undefined
        const timer = setTimeout(() => { store.set(s => ({ ...s, notice: null })) }, 4000)
        return () => clearTimeout(timer)
      }, [view.notice])
      const phase = view.confirm ? view.confirm.phase : 'idle'
      useEffect(() => {
        if (!view.confirm && !view.binOpen) return undefined
        const onKey = (event) => {
          if (event.key !== 'Escape') return
          if (view.confirm) {
            if (phase !== 'busy') { event.preventDefault(); props.onCancel() }
          } else if (view.binOpen) {
            if (view.busyId !== null) return
            event.preventDefault()
            if (purgeTarget !== null) setPurgeTarget(null)
            else props.onCloseBin()
          }
        }
        window.addEventListener('keydown', onKey)
        return () => window.removeEventListener('keydown', onKey)
      }, [view.confirm, view.binOpen, view.busyId, purgeTarget, phase, props])

      if (!view.confirm && !view.binOpen && !view.notice) return h('style', null, CSS)

      return h(React.Fragment, null,
        h('style', null, CSS),
        h(Portal, null,
        view.confirm ? h(ConfirmDialog, {
          key: view.confirm.sessionId,
          confirm: view.confirm,
          ack,
          setAck,
          onCancel: props.onCancel,
          onConfirm: () => { void props.onConfirm() },
          t,
        }) : null,
        view.binOpen && !view.confirm ? h(BinDialog, {
          view,
          purgeTarget,
          setPurgeTarget,
          onClose: props.onCloseBin,
          onRestore: props.onRestore,
          onPurge: async (entryId) => {
            const ok = await props.onPurge(entryId)
            if (ok) setPurgeTarget(null)
          },
          onRefresh: () => { void props.onRefresh() },
          t,
        }) : null,
        view.notice ? h('div', { className: 'srb-toast', role: 'status', 'aria-live': 'polite' },
          h('span', { className: 'srb-dot', 'aria-hidden': true }),
          h('span', null, view.notice.text),
        ) : null,
        ),
      )
    }

    // ------------------------------------------------------------------ app
    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => {
          const d1 = ctx.locale.register(NS, 'zh', ZH)
          const d2 = ctx.locale.register(NS, 'en', EN)
          return () => {
            try { if (typeof d1 === 'function') d1() } catch { /* already disposed */ }
            try { if (typeof d2 === 'function') d2() } catch { /* already disposed */ }
          }
        }, 'session-recycle-bin: dictionaries')

        const requestDelete = (sessionId, displayTitle) => {
          const workspaceList = ctx.get('workspaces') ? ctx.get('workspaces').list.getSnapshot() : null
          const sessionList = ctx.get('sessions') ? ctx.get('sessions').list.getSnapshot() : null
          const running = Boolean(sessionList && sessionList.byId && sessionList.byId[sessionId] && sessionList.byId[sessionId].running)
          const wasArchived = Boolean(workspaceList && Array.isArray(workspaceList.archivedSessionIds)
            && workspaceList.archivedSessionIds.includes(sessionId))
          const wasPinned = Boolean(workspaceList && Array.isArray(workspaceList.pinnedSessionIds)
            && workspaceList.pinnedSessionIds.includes(sessionId))
          store.set(s => ({
            ...s,
            confirm: {
              sessionId,
              displayTitle: displayTitle || sessionId,
              running,
              wasArchived,
              wasPinned,
              phase: 'idle',
              error: null,
            },
          }))
        }

        const cancelConfirm = () => {
          const current = store.getSnapshot().confirm
          if (!current || current.phase === 'busy') return
          store.set(s => ({ ...s, confirm: null }))
        }

        const confirmDelete = async () => {
          const current = store.getSnapshot().confirm
          if (!current || current.phase === 'busy') return
          store.set(s => ({ ...s, confirm: { ...s.confirm, phase: 'busy', error: null } }))
          const uiWorkspace = ctx.get('uiWorkspace')
          let archivedNow = false
          try {
            // 1. Safe exit: stop running work, save, close the conversation view,
            //    and hide the row before any file is touched.
            if (uiWorkspace && typeof uiWorkspace.archiveSession === 'function') {
              await uiWorkspace.archiveSession(current.sessionId, { stopActivity: true })
              archivedNow = true
            }
            // 2. Move the session into the host-side recycle bin. The archived
            //    write above already dropped a pin, so pass the pre-archive
            //    flags the host needs to record what restore must bring back.
            await call('/delete', {
              sessionId: current.sessionId,
              title: current.displayTitle,
              wasArchived: current.wasArchived,
              wasPinned: current.wasPinned,
            })
            store.set(s => ({
              ...s,
              confirm: null,
              notice: { text: '「' + current.displayTitle + '」 ' + ctx.locale.bind(NS)('notice.deleted') },
            }))
            void refreshBin()
          } catch (error) {
            // A lost response after a completed move must not unarchive the
            // session that is already safely in the bin: verify before rollback.
            let moved = false
            let checked = false
            try {
              const listed = await call('/list', null, 'GET')
              checked = true
              moved = Array.isArray(listed.entries) && listed.entries.some(item => item.sessionId === current.sessionId)
            } catch { /* inconclusive: do not undo a move that may have succeeded */ }
            if (moved) {
              store.set(s => ({
                ...s,
                confirm: null,
                notice: { text: '「' + current.displayTitle + '」 ' + ctx.locale.bind(NS)('notice.deleted') },
              }))
              void refreshBin()
              return
            }
            if (!checked) {
              const message = messageOf(error) + ' ' + ctx.locale.bind(NS)('error.verifyFailed')
              store.set(s => (s.confirm ? { ...s, confirm: { ...s.confirm, phase: 'idle', error: message } } : s))
              return
            }
            // The host did not move the log; keep the session where the user can see it.
            let message = messageOf(error)
            if (archivedNow && !current.wasArchived) {
              try {
                await uiWorkspace.unarchiveSession(current.sessionId)
              } catch {
                message += ' ' + ctx.locale.bind(NS)('error.unarchiveRollback')
              }
              // Archiving dropped a pin; put the same pre-archive pin back.
              if (current.wasPinned && uiWorkspace && typeof uiWorkspace.pinSession === 'function') {
                try { await uiWorkspace.pinSession(current.sessionId) } catch { /* best-effort */ }
              }
            }
            store.set(s => (s.confirm ? { ...s, confirm: { ...s.confirm, phase: 'idle', error: message } } : s))
          }
        }

        const openBin = () => {
          store.set(s => ({ ...s, binOpen: true, binError: null, notice: null }))
          void refreshBin()
        }

        const closeBin = () => {
          if (store.getSnapshot().busyId !== null) return
          store.set(s => ({ ...s, binOpen: false, binError: null }))
        }

        const refreshSessions = async () => {
          const sessions = ctx.get('sessions')
          if (sessions && typeof sessions.refresh === 'function') {
            try { await sessions.refresh() } catch { /* the workspace stream still updates the row */ }
          }
        }

        const restoreEntry = async (entryId) => {
          if (store.getSnapshot().busyId !== null) return false
          const entry = store.getSnapshot().entries.find(item => item.entryId === entryId)
          store.set(s => ({ ...s, busyId: entryId, busyKind: 'restore', binError: null }))
          try {
            const value = await call('/restore', { entryId })
            await refreshSessions()
            store.set(s => ({
              ...s,
              busyId: null,
              busyKind: null,
              entries: s.entries.filter(item => item.entryId !== entryId),
              notice: { text: '「' + ((entry && entry.title) || value.title || entryId) + '」 ' + ctx.locale.bind(NS)('notice.restored') },
            }))
            void refreshBin()
            return true
          } catch (error) {
            store.set(s => ({ ...s, busyId: null, busyKind: null, binError: messageOf(error) }))
            return false
          }
        }

        const purgeEntry = async (entryId) => {
          if (store.getSnapshot().busyId !== null) return false
          const entry = store.getSnapshot().entries.find(item => item.entryId === entryId)
          store.set(s => ({ ...s, busyId: entryId, busyKind: 'purge', binError: null }))
          try {
            await call('/purge', { entryId })
            await refreshSessions()
            store.set(s => ({
              ...s,
              busyId: null,
              busyKind: null,
              entries: s.entries.filter(item => item.entryId !== entryId),
              notice: { text: '「' + ((entry && entry.title) || entryId) + '」 ' + ctx.locale.bind(NS)('notice.purged') },
            }))
            return true
          } catch (error) {
            store.set(s => ({ ...s, busyId: null, busyKind: null, binError: messageOf(error) }))
            return false
          }
        }

        ctx.slots.inject('sidebar.workspaces.session.menu.item', () => ctx.slots.register({
          name: 'sidebar.workspaces.session.menu.item',
          id: 'session-recycle-bin-delete',
          order: 560,
          locale: NS,
          inject: () => ({ hooks: { view: store }, requestDelete }),
        }, DeleteMenuItem))

        ctx.slots.inject('shell.overlay', () => ctx.slots.register({
          name: 'shell.overlay',
          id: 'session-recycle-bin-overlay',
          order: 60,
          locale: NS,
          inject: () => ({
            hooks: { view: store },
            onConfirm: confirmDelete,
            onCancel: cancelConfirm,
            onRestore: restoreEntry,
            onPurge: purgeEntry,
            onCloseBin: closeBin,
            onRefresh: refreshBin,
          }),
        }, Overlay))

        ctx.slots.inject('sidebar.footer.action', () => ctx.slots.register({
          name: 'sidebar.footer.action',
          id: 'session-recycle-bin',
          order: 300,
          locale: NS,
          inject: () => ({ hooks: { view: store }, openBin }),
        }, BinButton))

        // Populate the count badge once the page has connected.
        void refreshBin()
      },
    }
  },
})
