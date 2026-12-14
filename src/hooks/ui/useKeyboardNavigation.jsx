import { useEffect } from 'react'
import { EventLogger } from 'gd-eventlog'
import { DIRECTIONS, findFirst, findNextInDirection } from '../../utils/spatialNavigation'

// Arrow key navigation for the whole app, for riders who only have a keyboard (or a controller
// that sends keys) at the bike: the arrows move the focus to the nearest element in that
// direction, Enter/Space activate it (natively for buttons, via keyboardClickProps for tiles),
// Esc goes back where the dialogs and pages already handle it.

const FOCUSABLE = [
    'button:not([disabled])',
    'a[href]',
    'input:not([disabled]):not([type="hidden"])',
    'select:not([disabled])',
    'textarea:not([disabled])',
    '[tabindex]:not([tabindex="-1"])',
].join(',')

// text fields keep their arrows (cursor), except Up/Down in a single line field. A closed
// drop-down (select) does not: the arrows move on, Enter opens it.
const isTextField = (el) => {
    if (!el) return false
    const tag = el.tagName
    if (tag === 'TEXTAREA' || el.isContentEditable) return true
    if (tag !== 'INPUT') return false
    const type = (el.getAttribute('type') ?? 'text').toLowerCase()
    return !['button', 'checkbox', 'radio', 'submit', 'reset', 'range', 'color', 'file'].includes(type)
}

const isVisible = (el) => {
    const r = el.getBoundingClientRect()
    if (r.width <= 0 || r.height <= 0) return false
    const style = window.getComputedStyle(el)
    return style.visibility !== 'hidden' && style.display !== 'none'
}

// the topmost open dialog, if any: the focus stays inside it
const getScope = () => {
    const dialogs = document.querySelectorAll('.dialog, [role="dialog"]')
    for (let i = dialogs.length - 1; i >= 0; i--) {
        if (isVisible(dialogs[i])) return dialogs[i]
    }
    return document.body
}

let suspendCount = 0
let lastHandled = { key: undefined, ts: 0 }
let logger

const getLogger = () => {
    logger = logger ?? new EventLogger('KeyboardNavigation')
    return logger
}

/**
 * true if the arrow navigation has just moved the focus with this key: pages that also react on
 * the arrows (keyup, e.g. scrolling a list) skip the same key press then.
 */
export const isHandledByKeyboardNavigation = (key) => {
    return lastHandled.key === key && Date.now() - lastHandled.ts < 1000
}

/**
 * Moves the focus from the focused element (or to the first element) in the direction of the
 * arrow key. Returns true if the focus was moved.
 */
export const moveFocus = (key) => {
    const direction = DIRECTIONS[key]
    if (!direction) return false

    const scope = getScope()
    const active = document.activeElement
    const elements = Array.from(scope.querySelectorAll(FOCUSABLE))
        .filter(el => el !== active && isVisible(el) && !el.closest('[aria-hidden="true"]'))
    if (!elements.length) return false

    const rects = elements.map(el => el.getBoundingClientRect())
    const hasFocus = active && active !== document.body && scope.contains(active)
    const idx = hasFocus
        ? findNextInDirection(active.getBoundingClientRect(), rects, direction)
        : findFirst(rects)
    if (idx === -1) return false

    const target = elements[idx]
    target.focus({ preventScroll: true, focusVisible: true })
    target.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
    return true
}

/**
 * Turns the arrow navigation off while the component is mounted (the ride page, which uses the
 * arrows itself). It stays on inside dialogs opened there.
 */
export const useSuspendKeyboardNavigation = () => {
    useEffect(() => {
        suspendCount++
        return () => { suspendCount = Math.max(0, suspendCount - 1) }
    }, [])
}

export const useKeyboardNavigation = () => {
    useEffect(() => {
        const onKeyDown = (event) => {
            if (event.defaultPrevented || event.ctrlKey || event.altKey || event.metaKey) return
            if (!DIRECTIONS[event.key]) return
            if (suspendCount > 0 && !window.activeDialog) return

            const active = document.activeElement
            if (isTextField(active)) {
                const singleLine = active.tagName === 'INPUT'
                if (!singleLine || event.key === 'ArrowLeft' || event.key === 'ArrowRight') return
            }

            if (moveFocus(event.key)) {
                event.preventDefault()
                lastHandled = { key: event.key, ts: Date.now() }
                getLogger().logEvent({ message: 'key pressed', key: event.key, eventSource: 'user' })
            }
        }

        window.addEventListener('keydown', onKeyDown, false)
        return () => window.removeEventListener('keydown', onKeyDown, false)
    }, [])
}

/**
 * Props that make a clickable non-button element (a tile, a table row) reachable with the arrow
 * keys and Tab, and activate it with Enter or Space like a button.
 */
export const keyboardClickProps = (onClick) => ({
    tabIndex: 0,
    role: 'button',
    onKeyDown: (event) => {
        if (event.target !== event.currentTarget) return
        if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault()
            // the action itself is logged by the click handler (as for a mouse click)
            getLogger().logEvent({ message: 'key pressed', key: event.key, eventSource: 'user' })
            onClick?.(event)
        }
    },
})
