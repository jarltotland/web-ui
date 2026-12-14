import React from 'react'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'

import { RideMenu } from './RideMenu'

const { ride } = vi.hoisted(() => ({ ride: { onRideMenuOpened: vi.fn(), onRideMenuClosed: vi.fn() } }))
vi.mock('incyclist-services', () => ({
    useRideDisplay: () => ride,
}))
vi.mock('../../components/modules/Ride/settings', () => ({
    ActiveRideSettings: ({ area, onOK }) => <div>settings {area} {onOK ? 'esc' : 'no-esc'}</div>,
}))
const { navigation } = vi.hoisted(() => ({ navigation: { on: false } }))
vi.mock('../../hooks/ui/useKeyboardNavigation', () => ({
    isKeyboardNavigationEnabled: () => navigation.on,
}))

describe('RideMenu', () => {
    afterEach(() => { cleanup(); vi.clearAllMocks(); navigation.on = false })

    test('shows the ride settings with the given props', () => {
        render(<RideMenu area='Ride' />)
        expect(screen.getByText('settings Ride no-esc')).toBeTruthy()
    })

    test('tells the ride display service while it is shown', () => {
        const { unmount } = render(<RideMenu area='Ride' />)
        expect(ride.onRideMenuOpened).toHaveBeenCalledTimes(1)
        expect(ride.onRideMenuClosed).not.toHaveBeenCalled()

        unmount()
        expect(ride.onRideMenuClosed).toHaveBeenCalledTimes(1)
    })

    test('with the arrow navigation, Esc continues the ride', () => {
        navigation.on = true
        render(<RideMenu area='Ride' onContinue={vi.fn()} />)
        expect(screen.getByText('settings Ride esc')).toBeTruthy()
    })

    test('without Continue (ride finished) Esc does nothing', () => {
        navigation.on = true
        render(<RideMenu area='Activity' />)
        expect(screen.getByText('settings Activity no-esc')).toBeTruthy()
    })
})
