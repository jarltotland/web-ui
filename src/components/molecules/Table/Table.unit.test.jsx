import React from 'react'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'

import { Table } from './Table'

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
    afterEach(() => { cleanup(); vi.clearAllMocks() })

    describe('keyboard', () => {
        test('rows are focusable buttons', () => {
            render(<Table headers={['Title', 'Distance']} columns={columns}
                data={[{ title: 'A', distance: 100 }, { title: 'B', distance: 200 }]} onSelected={vi.fn()} />)

            const rows = screen.getAllByRole('button')
            expect(rows).toHaveLength(2)
            rows.forEach(row => expect(row.getAttribute('tabindex')).toBe('0'))
        })

        test('Enter on a row selects it like a click', () => {
            const onSelected = vi.fn()
            render(<Table headers={['Title', 'Distance']} columns={columns}
                data={[{ title: 'A', distance: 100 }, { id: 'b', title: 'B', distance: 200 }]} onSelected={onSelected} />)
            const [first, second] = screen.getAllByRole('button')

            fireEvent.keyDown(first, { key: 'Enter' })
            fireEvent.keyDown(second, { key: 'Enter' })
            expect(onSelected).toHaveBeenNthCalledWith(1, 0)
            expect(onSelected).toHaveBeenNthCalledWith(2, 'b')
        })

        test('Enter on a category row unfolds it', () => {
            const onCategorySelected = vi.fn()
            render(<Table headers={['Title', 'Distance']} columns={columns} categories='category'
                onCategorySelected={onCategorySelected}
                data={[{ title: 'A', distance: 100, category: 'Rides' }]} />)

            fireEvent.keyDown(screen.getByText('Rides').closest('[role="button"]'), { key: 'Enter' })
            expect(onCategorySelected).toHaveBeenCalledWith('Rides', true)
        })
    })
})
