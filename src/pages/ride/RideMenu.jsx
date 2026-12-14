import React, { useEffect } from 'react'
import { useRideDisplay } from 'incyclist-services'
import { ActiveRideSettings } from '../../components/modules/Ride/settings'
import { isKeyboardNavigationEnabled } from '../../hooks/ui/useKeyboardNavigation'

/**
 * The ride menu (ride settings dialog). While it is shown, the ride display service knows it:
 * a controller then navigates the menu instead of shifting (feature toggle CONTROLLER_NAVIGATION).
 * With the arrow navigation on, Esc (a controller's B) continues the ride, like the Continue button.
 */
export const RideMenu = (props) => {
    useEffect(() => {
        const ride = useRideDisplay()
        ride.onRideMenuOpened()
        return () => { ride.onRideMenuClosed() }
    }, [])

    const escProps = isKeyboardNavigationEnabled() && !props.onOK && props.onContinue ? { onOK: props.onContinue } : {}
    return <ActiveRideSettings {...props} {...escProps} />
}
