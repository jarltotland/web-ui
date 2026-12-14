import React from 'react'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'

import { isHandledByKeyboardNavigation, isKeyboardNavigationEnabled, keyboardClickProps, moveFocus, useKeyboardNavigation, useSuspendKeyboardNavigation } from './useKeyboardNavigation'

const { logEvent } = vi.hoisted(() => ({ logEvent: vi.fn() }))
vi.mock('gd-eventlog', () => ({
    EventLogger: class { logEvent(...args) { return logEvent(...args) } },
}))

// the feature toggles the user has set
const { features } = vi.hoisted(() => ({ features: new Set() }))
vi.mock('incyclist-services', () => ({
    useAppState: () => ({ hasFeature: (feature) => features.has(feature) }),
}))
beforeEach(() => { features.clear(); features.add('KEYBOARD_NAVIGATION') })

// jsdom has no layout: every element with data-rect="left,top,width,height" gets that position,
// all others are invisible (size 0)
const mockLayout = () => {
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function () {
        const [left, top, width, height] = (this.dataset?.rect ?? '0,0,0,0').split(',').map(Number)
        return { left, top, width, height, right: left + width, bottom: top + height, x: left, y: top }
    })
}

const Navigation = ({ children }) => {
    useKeyboardNavigation()
    return children
}
const Suspend = () => { useSuspendKeyboardNavigation(); return null }

// A  B
// Tile
const Page = ({ onTile }) => <>
    <button data-rect='0,0,100,50'>A</button>
    <button data-rect='150,0,100,50'>B</button>
    <div data-rect='0,100,100,50' {...keyboardClickProps(onTile)}>Tile</div>
</>

const arrow = (key, props = {}) => fireEvent.keyDown(window, { key, ...props })

describe('isHandledByKeyboardNavigation', () => {
    beforeEach(mockLayout)
    afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.clearAllMocks() })

    test('true for the key that just moved the focus, false for another key', () => {
        render(<Navigation><Page /></Navigation>)
        arrow('ArrowRight')

        expect(isHandledByKeyboardNavigation('ArrowRight')).toBe(true)
        expect(isHandledByKeyboardNavigation('ArrowDown')).toBe(false)
    })
})

describe('moveFocus', () => {
    beforeEach(mockLayout)
    afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.clearAllMocks() })

    test('focuses the top left element when nothing has the focus', () => {
        render(<Navigation><Page /></Navigation>)

        expect(moveFocus('ArrowDown')).toBe(true)
        expect(document.activeElement).toBe(screen.getByText('A'))
    })

    test('moves to the nearest element in the direction', () => {
        render(<Navigation><Page /></Navigation>)
        screen.getByText('A').focus()

        moveFocus('ArrowRight')
        expect(document.activeElement).toBe(screen.getByText('B'))
        moveFocus('ArrowLeft')
        moveFocus('ArrowDown')
        expect(document.activeElement).toBe(screen.getByText('Tile'))
    })

    test('stays put and returns false at the edge', () => {
        render(<Navigation><Page /></Navigation>)
        screen.getByText('B').focus()

        expect(moveFocus('ArrowRight')).toBe(false)
        expect(document.activeElement).toBe(screen.getByText('B'))
    })

    test('keeps the focus inside an open dialog', () => {
        render(<>
            <Page />
            <div className='dialog' data-rect='300,0,400,400'>
                <button data-rect='320,20,100,50'>OK</button>
                <button data-rect='450,20,100,50'>Cancel</button>
            </div>
        </>)
        screen.getByText('A').focus()

        moveFocus('ArrowRight')
        expect(document.activeElement).toBe(screen.getByText('OK'))
        moveFocus('ArrowRight')
        expect(document.activeElement).toBe(screen.getByText('Cancel'))
        expect(moveFocus('ArrowRight')).toBe(false)
    })

    test('skips elements without a size and disabled buttons', () => {
        render(<>
            <button data-rect='0,0,100,50'>A</button>
            <button>hidden</button>
            <button data-rect='150,0,100,50' disabled>disabled</button>
            <button data-rect='300,0,100,50'>C</button>
        </>)
        screen.getByText('A').focus()

        moveFocus('ArrowRight')
        expect(document.activeElement).toBe(screen.getByText('C'))
    })

    test('ignores keys that are not arrows', () => {
        render(<Navigation><Page /></Navigation>)
        expect(moveFocus('Enter')).toBe(false)
    })
})

describe('useSuspendKeyboardNavigation', () => {
    beforeEach(mockLayout)
    afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.clearAllMocks(); delete window.activeDialog })

    test('turns the arrow navigation off while mounted', () => {
        const { rerender } = render(<Navigation><Suspend /><Page /></Navigation>)
        arrow('ArrowRight')
        expect(document.activeElement).toBe(document.body)

        rerender(<Navigation><Page /></Navigation>)
        arrow('ArrowRight')
        expect(document.activeElement).toBe(screen.getByText('A'))
    })

    test('keeps it on while a dialog is open', () => {
        window.activeDialog = 'settings'
        render(<Navigation><Suspend /><Page /></Navigation>)

        arrow('ArrowRight')
        expect(document.activeElement).toBe(screen.getByText('A'))
    })
})

describe('useKeyboardNavigation', () => {
    beforeEach(mockLayout)
    afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.clearAllMocks() })

    test.each(['KEYBOARD_NAVIGATION', 'CONTROLLER_NAVIGATION'])('is on with the feature toggle %s', (feature) => {
        features.clear()
        features.add(feature)
        render(<Navigation><Page /></Navigation>)
        arrow('ArrowRight')

        expect(isKeyboardNavigationEnabled()).toBe(true)
        expect(document.activeElement).toBe(screen.getByText('A'))
    })

    test('is off without a feature toggle: the arrows do nothing, nothing is logged', () => {
        features.clear()
        render(<Navigation><Page /></Navigation>)
        arrow('ArrowRight')

        expect(isKeyboardNavigationEnabled()).toBe(false)
        expect(document.activeElement).toBe(document.body)
        expect(logEvent).not.toHaveBeenCalled()
    })

    test('moves the focus with the arrow keys and logs the key', () => {
        render(<Navigation><Page /></Navigation>)

        arrow('ArrowRight')
        arrow('ArrowRight')
        expect(document.activeElement).toBe(screen.getByText('B'))
        expect(logEvent).toHaveBeenCalledWith({ message: 'key pressed', key: 'ArrowRight', eventSource: 'user' })
    })

    test('ignores arrows with a modifier', () => {
        render(<Navigation><Page /></Navigation>)

        arrow('ArrowRight', { ctrlKey: true })
        arrow('ArrowRight', { altKey: true })
        expect(document.activeElement).toBe(document.body)
        expect(logEvent).not.toHaveBeenCalled()
    })

    test('leaves Left/Right to a text field, but Up/Down leave a single line field', () => {
        render(<Navigation>
            <input data-rect='0,0,200,40' placeholder='search' />
            <button data-rect='0,100,100,50'>below</button>
        </Navigation>)
        const input = screen.getByPlaceholderText('search')
        input.focus()

        arrow('ArrowRight')
        expect(document.activeElement).toBe(input)
        arrow('ArrowDown')
        expect(document.activeElement).toBe(screen.getByText('below'))
    })

    test('the arrows move on from a closed drop-down', () => {
        render(<Navigation>
            <select data-rect='0,0,200,40' aria-label='segment'><option>A</option><option>B</option></select>
            <button data-rect='0,100,100,50'>below</button>
        </Navigation>)
        const select = screen.getByLabelText('segment')
        select.focus()

        arrow('ArrowDown')
        expect(document.activeElement).toBe(screen.getByText('below'))
        expect(select.value).toBe('A')
    })

    test('leaves all arrows to a text area', () => {
        render(<Navigation>
            <textarea data-rect='0,0,200,80' placeholder='notes' />
            <button data-rect='0,100,100,50'>below</button>
        </Navigation>)
        const area = screen.getByPlaceholderText('notes')
        area.focus()

        arrow('ArrowDown')
        expect(document.activeElement).toBe(area)
    })

    test('does nothing when a component already handled the key', () => {
        render(<Navigation><Page /></Navigation>)
        const event = new KeyboardEvent('keydown', { key: 'ArrowRight', cancelable: true })
        event.preventDefault()

        window.dispatchEvent(event)
        expect(document.activeElement).toBe(document.body)
    })
})

describe('keyboardClickProps', () => {
    afterEach(() => { cleanup(); vi.clearAllMocks() })

    const Tile = ({ onClick, children = 'Tile' }) => <div {...keyboardClickProps(onClick)}>{children}</div>

    test('makes the element focusable as a button', () => {
        render(<Navigation><Tile onClick={vi.fn()} /></Navigation>)
        const tile = screen.getByRole('button')

        expect(tile.getAttribute('tabindex')).toBe('0')
    })

    test('Enter and Space activate the element and are logged, other keys not', () => {
        const onClick = vi.fn()
        render(<Navigation><Tile onClick={onClick} /></Navigation>)
        const tile = screen.getByRole('button')

        fireEvent.keyDown(tile, { key: 'Enter' })
        fireEvent.keyDown(tile, { key: ' ' })
        fireEvent.keyDown(tile, { key: 'a' })
        expect(onClick).toHaveBeenCalledTimes(2)
        expect(logEvent).toHaveBeenCalledWith({ message: 'key pressed', key: 'Enter', eventSource: 'user' })
        expect(logEvent).toHaveBeenCalledTimes(2)
    })

    test('ignores keys from a child element', () => {
        const onClick = vi.fn()
        render(<Navigation><Tile onClick={onClick}><button>inner</button></Tile></Navigation>)

        fireEvent.keyDown(screen.getByText('inner'), { key: 'Enter' })
        expect(onClick).not.toHaveBeenCalled()
    })

    test('leaves the element as it was when the arrow navigation is off', () => {
        features.clear()
        const onClick = vi.fn()
        render(<Navigation><Tile onClick={onClick} /></Navigation>)
        const tile = screen.getByText('Tile')

        expect(tile.getAttribute('tabindex')).toBeNull()
        expect(tile.getAttribute('role')).toBeNull()
        fireEvent.keyDown(tile, { key: 'Enter' })
        expect(onClick).not.toHaveBeenCalled()
    })
})
