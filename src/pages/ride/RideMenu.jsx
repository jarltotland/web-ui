import React, { useEffect } from 'react'
import { useRideDisplay } from 'incyclist-services'
import { ActiveRideSettings } from '../../components/modules/Ride/settings'

/**
 * The ride menu (ride settings dialog). While it is shown, the ride display service knows it:
 * a controller then navigates the menu instead of shifting (feature toggle CONTROLLER_NAVIGATION).
 */
export const RideMenu = (props) => {
    useEffect(() => {
        const ride = useRideDisplay()
        ride.onRideMenuOpened()
        return () => { ride.onRideMenuClosed() }
    }, [])

    return <ActiveRideSettings {...props} />
}
