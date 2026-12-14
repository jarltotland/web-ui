import React from 'react'
import { EventEmitter } from 'node:events'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'

import { keyboardClickProps, useKeyboardNavigation } from './useKeyboardNavigation'
import { onControllerNavigation, useControllerNavigationKeys } from './useControllerNavigationKeys'

const { navigation } = vi.hoisted(() => ({ navigation: { service: undefined } }))
vi.mock('incyclist-services', () => ({
    useControllerNavigation: () => navigation.service,
    useAppState: () => ({ hasFeature: (feature) => feature === 'CONTROLLER_NAVIGATION' }),
}))
vi.mock('gd-eventlog', () => ({
    EventLogger: class { logEvent() {} },
}))

const keys = []
const record = (event) => keys.push(`${event.type}:${event.key}`)

describe('onControllerNavigation', () => {
    beforeEach(() => {
        keys.length = 0
        window.addEventListener('keydown', record)
        window.addEventListener('keyup', record)
    })
    afterEach(() => {
        window.removeEventListener('keydown', record)
        window.removeEventListener('keyup', record)
        cleanup()
        vi.clearAllMocks()
    })

    test('a direction is sent as the arrow key', () => {
        onControllerNavigation('right')
        onControllerNavigation('up')

        expect(keys).toEqual(['keydown:ArrowRight', 'keyup:ArrowRight', 'keydown:ArrowUp', 'keyup:ArrowUp'])
    })

    test('back is sent as Esc', () => {
        onControllerNavigation('back')

        expect(keys).toEqual(['keydown:Escape', 'keyup:Escape'])
    })

    test('select clicks the focused button', () => {
        const onClick = vi.fn()
        render(<button onClick={onClick}>OK</button>)
        screen.getByText('OK').focus()

        onControllerNavigation('select')
        expect(onClick).toHaveBeenCalledTimes(1)
    })

    test('select activates a focused tile like Enter', () => {
        const onClick = vi.fn()
        const Tile = () => <div {...keyboardClickProps(onClick)}>Tile</div>
        const Navigation = ({ children }) => { useKeyboardNavigation(); return children }
        render(<Navigation><Tile /></Navigation>)
        screen.getByRole('button').focus()

        onControllerNavigation('select')
        expect(onClick).toHaveBeenCalledTimes(1)
    })

    test('select steps a focused drop-down to its next option, after the last to the first', () => {
        const onChange = vi.fn()
        render(<select aria-label='segment' defaultValue='b' onChange={e => onChange(e.target.value)}>
            <option value='a'>A</option>
            <option value='x' disabled>X</option>
            <option value='b'>B</option>
        </select>)
        screen.getByLabelText('segment').focus()

        onControllerNavigation('select')
        expect(onChange).toHaveBeenLastCalledWith('a')
        onControllerNavigation('select')
        expect(onChange).toHaveBeenLastCalledWith('b')
    })

    test('select does nothing when nothing has the focus', () => {
        const onClick = vi.fn()
        render(<button onClick={onClick}>OK</button>)

        onControllerNavigation('select')
        expect(onClick).not.toHaveBeenCalled()
        expect(keys).toEqual([])
    })

    test('an unknown action does nothing', () => {
        onControllerNavigation('jump')

        expect(keys).toEqual([])
    })
})

describe('useControllerNavigationKeys', () => {
    const App = () => { useControllerNavigationKeys(); return null }

    beforeEach(() => {
        navigation.service = Object.assign(new EventEmitter(), { start: vi.fn() })
        keys.length = 0
        window.addEventListener('keydown', record)
    })
    afterEach(() => {
        window.removeEventListener('keydown', record)
        cleanup()
        vi.clearAllMocks()
    })

    test('starts the service and handles its navigation while mounted', () => {
        const { unmount } = render(<App />)
        expect(navigation.service.start).toHaveBeenCalledTimes(1)

        navigation.service.emit('navigate', 'down')
        expect(keys).toEqual(['keydown:ArrowDown'])

        unmount()
        navigation.service.emit('navigate', 'down')
        expect(keys).toEqual(['keydown:ArrowDown'])
        expect(navigation.service.listenerCount('navigate')).toBe(0)
    })
})
