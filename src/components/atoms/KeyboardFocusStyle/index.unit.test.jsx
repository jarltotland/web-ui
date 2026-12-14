import React from 'react'
import { afterEach, describe, expect, test } from 'vitest'
import { cleanup, render } from '@testing-library/react'
import { KeyboardFocusStyle } from '.'

// jsdom does not evaluate :focus-visible rules, so this only checks that the global style mounts
// without rendering anything visible; the colour is checked in the app
describe('KeyboardFocusStyle', () => {
    afterEach(cleanup)

    test('renders no markup of its own', () => {
        const { container } = render(<KeyboardFocusStyle />)
        expect(container.innerHTML).toBe('')
    })
})
