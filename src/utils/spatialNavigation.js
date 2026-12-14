// Spatial (arrow key) navigation: which element is "next" in a direction, from screen geometry.
// Pure functions on plain rects ({left,top,right,bottom}), so they can be tested without a DOM.

export const DIRECTIONS = {
    ArrowLeft: 'left',
    ArrowRight: 'right',
    ArrowUp: 'up',
    ArrowDown: 'down',
}

// How much the distance across the direction counts against the distance along it. Higher keeps
// the move in the same row/column instead of jumping diagonally to something that is closer.
const CROSS_WEIGHT = 2
const OFF_AXIS_PENALTY = 1e6

const center = (r) => ({ x: (r.left + r.right) / 2, y: (r.top + r.bottom) / 2 })

// distance between two ranges on one axis, 0 when they overlap
const gap = (a1, a2, b1, b2) => {
    if (b2 < a1) return a1 - b2
    if (b1 > a2) return b1 - a2
    return 0
}

/**
 * Score of moving from `from` to `to` in `direction`. Lower is better, undefined when `to` is not
 * in that direction at all.
 */
export const getNavigationScore = (from, to, direction) => {
    let along, across

    switch (direction) {
        case 'right':
            if (center(to).x <= center(from).x) return undefined
            along = Math.max(0, to.left - from.right)
            across = gap(from.top, from.bottom, to.top, to.bottom)
            break
        case 'left':
            if (center(to).x >= center(from).x) return undefined
            along = Math.max(0, from.left - to.right)
            across = gap(from.top, from.bottom, to.top, to.bottom)
            break
        case 'down':
            if (center(to).y <= center(from).y) return undefined
            along = Math.max(0, to.top - from.bottom)
            across = gap(from.left, from.right, to.left, to.right)
            break
        case 'up':
            if (center(to).y >= center(from).y) return undefined
            along = Math.max(0, from.top - to.bottom)
            across = gap(from.left, from.right, to.left, to.right)
            break
        default:
            return undefined
    }

    // tie breaker: the centre distance, so of two elements in the same row the nearer one wins
    const c1 = center(from), c2 = center(to)
    const centerDistance = Math.hypot(c2.x - c1.x, c2.y - c1.y)

    // something in the same row/column (overlapping across the move) always wins over something
    // diagonal, however near: that is what a grid of tiles makes you expect
    const offAxis = across > 0 ? OFF_AXIS_PENALTY : 0

    return offAxis + along + CROSS_WEIGHT * across + centerDistance / 1000
}

/**
 * The index of the best candidate in `direction` from `from`, or -1 when there is none.
 * @param from the rect of the focused element
 * @param candidates rects of the elements that can get the focus
 */
export const findNextInDirection = (from, candidates, direction) => {
    let best = -1
    let bestScore = Infinity

    candidates.forEach((rect, idx) => {
        const score = getNavigationScore(from, rect, direction)
        if (score !== undefined && score < bestScore) {
            best = idx
            bestScore = score
        }
    })
    return best
}

/**
 * The index of the element to focus when nothing has the focus yet: the top left one
 * (rows first, so a row of tiles starts at its left end).
 */
export const findFirst = (candidates) => {
    let best = -1
    candidates.forEach((rect, idx) => {
        if (best === -1)
            best = idx
        else {
            const b = candidates[best]
            const sameRow = Math.abs(rect.top - b.top) < Math.min(rect.bottom - rect.top, b.bottom - b.top) / 2
            if ((sameRow && rect.left < b.left) || (!sameRow && rect.top < b.top))
                best = idx
        }
    })
    return best
}
