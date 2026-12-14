import React from 'react'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'

import { Tab } from './Tab'
import { useKeyboardNavigation } from '../../../hooks/ui/useKeyboardNavigation'

// the arrow navigation is on (feature toggle KEYBOARD_NAVIGATION), unless a test turns it off
const { keyboardNavigation } = vi.hoisted(() => ({ keyboardNavigation: { on: true } }))
vi.mock('incyclist-services', async (importOriginal) => ({
    ...(await importOriginal()),
    useAppState: () => ({ hasFeature: (feature) => keyboardNavigation.on && feature === 'KEYBOARD_NAVIGATION' }),
}))
vi.mock('gd-eventlog', () => ({
    EventLogger: class { logEvent() {} },
}))
const KeyboardNavigation = ({ children }) => { useKeyboardNavigation(); return children }

describe('Tab', () => {
    afterEach(() => { cleanup(); vi.clearAllMocks(); keyboardNavigation.on = true })

    test.each([['Ride', 'active'], ['Gear', 'inactive']])('a click selects the tab (%s, %s)', (label) => {
        const onClick = vi.fn()
        render(<KeyboardNavigation><Tab label={label} activeTab='Ride' onClick={onClick} /></KeyboardNavigation>)

        fireEvent.click(screen.getByText(label))
        expect(onClick).toHaveBeenCalledWith(label)
    })

    test.each([['Ride'], ['Gear']])('%s can be reached with the keyboard and Enter selects it', (label) => {
        const onClick = vi.fn()
        render(<KeyboardNavigation><Tab label={label} activeTab='Ride' onClick={onClick} /></KeyboardNavigation>)
        const tab = screen.getByRole('button')

        expect(tab.getAttribute('tabindex')).toBe('0')
        fireEvent.keyDown(tab, { key: 'Enter' })
        expect(onClick).toHaveBeenCalledWith(label)
    })

    test('without the arrow navigation the tab is not a Tab stop', () => {
        keyboardNavigation.on = false
        render(<KeyboardNavigation><Tab label='Gear' activeTab='Ride' onClick={vi.fn()} /></KeyboardNavigation>)

        expect(screen.getByText('Gear').getAttribute('tabindex')).toBeNull()
    })
})
