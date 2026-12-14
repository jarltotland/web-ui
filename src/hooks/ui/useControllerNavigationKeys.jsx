import { useEffect } from 'react'
import { useControllerNavigation } from 'incyclist-services'

// Controller buttons (Zwift Click, Play, Ride, ...) outside a ride: incyclist-services decides
// which button does what (ControllerNavigationService), this hook turns the action into the key
// the keyboard would send, so the arrow navigation (useKeyboardNavigation), the pages' hotkeys
// (useKey) and the dialogs (Esc) handle it exactly like a key press.

const ARROWS = {
    up: 'ArrowUp',
    down: 'ArrowDown',
    left: 'ArrowLeft',
    right: 'ArrowRight',
}

// elements that a click activates (a synthetic Enter key does not press a native button)
const CLICKABLE = 'button, a[href], input[type="checkbox"], input[type="radio"], summary'

const sendKey = (target, key) => {
    const props = { key, code: key, bubbles: true, cancelable: true }
    target.dispatchEvent(new KeyboardEvent('keydown', props))
    target.dispatchEvent(new KeyboardEvent('keyup', props))
}

const select = () => {
    const active = document.activeElement
    if (!active || active === document.body)
        return

    if (active.matches(CLICKABLE))
        active.click()
    else
        sendKey(active, 'Enter')     // tiles and rows with keyboardClickProps
}

/**
 * Handles one navigation action of the controller.
 * @param action 'up' | 'down' | 'left' | 'right' | 'select' | 'back'
 */
export const onControllerNavigation = (action) => {
    if (ARROWS[action])
        sendKey(window, ARROWS[action])
    else if (action === 'select')
        select()
    else if (action === 'back')
        sendKey(window, 'Escape')
}

/**
 * Lets the controller buttons navigate the app outside a ride. Mount once (App).
 */
export const useControllerNavigationKeys = () => {
    useEffect(() => {
        const service = useControllerNavigation()
        service.start()
        service.on('navigate', onControllerNavigation)
        return () => { service.off('navigate', onControllerNavigation) }
    }, [])
}
