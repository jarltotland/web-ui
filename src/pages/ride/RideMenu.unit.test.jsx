import React from 'react'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'

import { RideMenu } from './RideMenu'

const { ride } = vi.hoisted(() => ({ ride: { onRideMenuOpened: vi.fn(), onRideMenuClosed: vi.fn() } }))
vi.mock('incyclist-services', () => ({
    useRideDisplay: () => ride,
}))
vi.mock('../../components/modules/Ride/settings', () => ({
    ActiveRideSettings: ({ area }) => <div>settings {area}</div>,
}))

describe('RideMenu', () => {
    afterEach(() => { cleanup(); vi.clearAllMocks() })

    test('shows the ride settings with the given props', () => {
        render(<RideMenu area='Ride' />)
        expect(screen.getByText('settings Ride')).toBeTruthy()
    })

    test('tells the ride display service while it is shown', () => {
        const { unmount } = render(<RideMenu area='Ride' />)
        expect(ride.onRideMenuOpened).toHaveBeenCalledTimes(1)
        expect(ride.onRideMenuClosed).not.toHaveBeenCalled()

        unmount()
        expect(ride.onRideMenuClosed).toHaveBeenCalledTimes(1)
    })
})
