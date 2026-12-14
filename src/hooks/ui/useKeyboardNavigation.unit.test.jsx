import React from 'react'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { isHandledByKeyboardNavigation, keyboardClickProps, useKeyboardNavigation, useSuspendKeyboardNavigation } from './useKeyboardNavigation'

vi.mock('gd-eventlog', () => ({
    EventLogger: class { logEvent() {} },
}))

// jsdom has no layout: give every element with data-rect a position
const mockLayout = () => {
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function () {
        const [left, top, width, height] = (this.dataset?.rect ?? '0,0,0,0').split(',').map(Number)
        return { left, top, width, height, right: left + width, bottom: top + height, x: left, y: top }
    })
}

const App = ({ suspended, onTile }) => {
    useKeyboardNavigation()
    return <>
        {suspended && <Suspend />}
        <button data-rect='0,0,100,50'>A</button>
        <button data-rect='150,0,100,50'>B</button>
        <div data-rect='0,100,100,50' {...keyboardClickProps(onTile)}>Tile</div>
    </>
}
const Suspend = () => { useSuspendKeyboardNavigation(); return null }

describe('useKeyboardNavigation', () => {
    beforeEach(() => { mockLayout() })
    afterEach(() => { cleanup(); vi.restoreAllMocks(); delete window.activeDialog })

    test('focuses the top left element first, then moves with the arrows', () => {
        render(<App />)

        fireEvent.keyDown(window, { key: 'ArrowRight' })
        expect(document.activeElement).toBe(screen.getByText('A'))

        fireEvent.keyDown(window, { key: 'ArrowRight' })
        expect(document.activeElement).toBe(screen.getByText('B'))
        expect(isHandledByKeyboardNavigation('ArrowRight')).toBe(true)

        fireEvent.keyDown(window, { key: 'ArrowLeft' })
        fireEvent.keyDown(window, { key: 'ArrowDown' })
        expect(document.activeElement).toBe(screen.getByText('Tile'))
    })

    test('does nothing while suspended (ride page)', () => {
        render(<App suspended />)

        fireEvent.keyDown(window, { key: 'ArrowRight' })
        expect(document.activeElement).toBe(document.body)
    })

    test('ignores arrows with a modifier', () => {
        render(<App />)

        fireEvent.keyDown(window, { key: 'ArrowRight', ctrlKey: true })
        expect(document.activeElement).toBe(document.body)
    })
})

describe('keyboardClickProps', () => {
    afterEach(cleanup)

    test('Enter and Space activate the element', () => {
        const onClick = vi.fn()
        render(<div {...keyboardClickProps(onClick)}>Tile</div>)
        const tile = screen.getByRole('button')

        expect(tile.getAttribute('tabindex')).toBe('0')
        fireEvent.keyDown(tile, { key: 'Enter' })
        fireEvent.keyDown(tile, { key: ' ' })
        fireEvent.keyDown(tile, { key: 'a' })
        expect(onClick).toHaveBeenCalledTimes(2)
    })

    test('ignores keys from a child element', () => {
        const onClick = vi.fn()
        render(<div {...keyboardClickProps(onClick)}><button>inner</button></div>)

        fireEvent.keyDown(screen.getByText('inner'), { key: 'Enter' })
        expect(onClick).not.toHaveBeenCalled()
    })
})
