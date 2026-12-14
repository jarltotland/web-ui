import React from 'react'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'

import { Table } from './Table'
import { useKeyboardNavigation } from '../../../hooks/ui/useKeyboardNavigation'

// the arrow navigation is on (feature toggle KEYBOARD_NAVIGATION), unless a test turns it off
const { keyboardNavigation } = vi.hoisted(() => ({ keyboardNavigation: { on: true } }))
vi.mock('incyclist-services', async (importOriginal) => ({
    ...(await importOriginal()),
    useAppState: () => ({ hasFeature: (feature) => keyboardNavigation.on && feature === 'KEYBOARD_NAVIGATION' }),
}))
const KeyboardNavigation = ({ children }) => { useKeyboardNavigation(); return children }


vi.mock('gd-eventlog', () => ({
    EventLogger: class { logEvent() {} },
}))

const columns = {
    fields: ['title', 'distance'],
    format: [v => v, v => `${v} m`],
    align: ['left', 'right'],
    width: ['70%', '30%'],
}

describe('Table', () => {
    afterEach(() => { cleanup(); vi.clearAllMocks(); keyboardNavigation.on = true })

    describe('keyboard', () => {
        test('without the arrow navigation the rows are not Tab stops', () => {
            keyboardNavigation.on = false
            render(<KeyboardNavigation><Table headers={['Title', 'Distance']} columns={columns}
                data={[{ title: 'A', distance: 100 }]} onSelected={vi.fn()} /></KeyboardNavigation>)

            expect(screen.queryAllByRole('button')).toHaveLength(0)
            expect(document.querySelector('[tabindex]')).toBeNull()
        })

        test('rows are focusable buttons', () => {
            render(<KeyboardNavigation><Table headers={['Title', 'Distance']} columns={columns}
                data={[{ title: 'A', distance: 100 }, { title: 'B', distance: 200 }]} onSelected={vi.fn()} /></KeyboardNavigation>)

            const rows = screen.getAllByRole('button')
            expect(rows).toHaveLength(2)
            rows.forEach(row => expect(row.getAttribute('tabindex')).toBe('0'))
        })

        test('Enter on a row selects it like a click', () => {
            const onSelected = vi.fn()
            render(<KeyboardNavigation><Table headers={['Title', 'Distance']} columns={columns}
                data={[{ title: 'A', distance: 100 }, { id: 'b', title: 'B', distance: 200 }]} onSelected={onSelected} /></KeyboardNavigation>)
            const [first, second] = screen.getAllByRole('button')

            fireEvent.keyDown(first, { key: 'Enter' })
            fireEvent.keyDown(second, { key: 'Enter' })
            expect(onSelected).toHaveBeenNthCalledWith(1, 0)
            expect(onSelected).toHaveBeenNthCalledWith(2, 'b')
        })

        test('Enter on a category row unfolds it', () => {
            const onCategorySelected = vi.fn()
            render(<KeyboardNavigation><Table headers={['Title', 'Distance']} columns={columns} categories='category'
                onCategorySelected={onCategorySelected}
                data={[{ title: 'A', distance: 100, category: 'Rides' }]} /></KeyboardNavigation>)

            fireEvent.keyDown(screen.getByText('Rides').closest('[role="button"]'), { key: 'Enter' })
            expect(onCategorySelected).toHaveBeenCalledWith('Rides', true)
        })
    })
})
