import React from 'react'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'

import { SearchingDevice } from './index'

describe('SearchingDevice', () => {
    afterEach(() => { cleanup(); vi.clearAllMocks() })

    test('a click reports the capability', () => {
        const onClick = vi.fn()
        render(<SearchingDevice title='Controller' capability='control' helpText='Remote buttons' onClick={onClick} />)

        fireEvent.click(screen.getByRole('button'))
        expect(onClick).toHaveBeenCalledWith('control')
    })

    test('the tile can be reached with the keyboard and Enter selects it', () => {
        const onClick = vi.fn()
        render(<SearchingDevice title='Controller' capability='control' helpText='Remote buttons' onClick={onClick} />)
        const tile = screen.getByRole('button')

        expect(tile.getAttribute('tabindex')).toBe('0')
        fireEvent.keyDown(tile, { key: 'Enter' })
        expect(onClick).toHaveBeenCalledWith('control')
    })
})
