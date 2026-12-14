import React from 'react'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'

import { SearchingDevice } from './index'
import { useKeyboardNavigation } from '../../../../hooks/ui/useKeyboardNavigation'

// the arrow navigation is on (feature toggle KEYBOARD_NAVIGATION), unless a test turns it off
const { keyboardNavigation } = vi.hoisted(() => ({ keyboardNavigation: { on: true } }))
vi.mock('incyclist-services', async (importOriginal) => ({
    ...(await importOriginal()),
    useAppState: () => ({ hasFeature: (feature) => keyboardNavigation.on && feature === 'KEYBOARD_NAVIGATION' }),
}))
const KeyboardNavigation = ({ children }) => { useKeyboardNavigation(); return children }


describe('SearchingDevice', () => {
    afterEach(() => { cleanup(); vi.clearAllMocks(); keyboardNavigation.on = true })

    test('a click reports the capability', () => {
        const onClick = vi.fn()
        render(<KeyboardNavigation><SearchingDevice title='Controller' capability='control' helpText='Remote buttons' onClick={onClick} /></KeyboardNavigation>)

        fireEvent.click(screen.getByRole('button'))
        expect(onClick).toHaveBeenCalledWith('control')
    })

    test('the tile can be reached with the keyboard and Enter selects it', () => {
        const onClick = vi.fn()
        render(<KeyboardNavigation><SearchingDevice title='Controller' capability='control' helpText='Remote buttons' onClick={onClick} /></KeyboardNavigation>)
        const tile = screen.getByRole('button')

        expect(tile.getAttribute('tabindex')).toBe('0')
        fireEvent.keyDown(tile, { key: 'Enter' })
        expect(onClick).toHaveBeenCalledWith('control')
    })

    test('without the arrow navigation the tile is not a Tab stop', () => {
        keyboardNavigation.on = false
        render(<KeyboardNavigation><SearchingDevice title='Controller' capability='control' helpText='Remote buttons' onClick={vi.fn()} /></KeyboardNavigation>)

        expect(screen.queryByRole('button')).toBeNull()
        expect(screen.getByText('Controller').closest('[tabindex]')).toBeNull()
    })
})
