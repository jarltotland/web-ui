import React from 'react'
import { createGlobalStyle } from 'styled-components'
import { AppThemeProvider } from '../../../theme'

// Where the keyboard focus is (arrow key navigation, see hooks/ui/useKeyboardNavigation), for
// elements without a focus style of their own: tiles and table rows made focusable with
// keyboardClickProps. Uses the theme's focus colour (palette.focus in the redesign).
const FocusStyle = createGlobalStyle`
    [role="button"]:focus-visible,
    [tabindex]:not([tabindex="-1"]):focus-visible {
        outline: 3px solid ${p => p.theme?.palette?.focus ?? p.theme?.card?.focusOutline};
        outline-offset: -3px;
    }
`

export const KeyboardFocusStyle = () => <AppThemeProvider><FocusStyle /></AppThemeProvider>
