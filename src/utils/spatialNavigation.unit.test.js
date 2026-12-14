import { describe, expect, test } from 'vitest'
import { findFirst, findNextInDirection, getNavigationScore } from './spatialNavigation'

const rect = (left, top, width = 100, height = 50) => ({ left, top, right: left + width, bottom: top + height })

// a 3x2 grid of tiles like the pairing page:  0 1 2
//                                              3 4 5
const grid = [
    rect(0, 0), rect(150, 0), rect(300, 0),
    rect(0, 100), rect(150, 100), rect(300, 100),
]

describe('spatial navigation', () => {

    describe('findNextInDirection', () => {
        test('moves within a row', () => {
            expect(findNextInDirection(grid[1], grid, 'right')).toBe(2)
            expect(findNextInDirection(grid[1], grid, 'left')).toBe(0)
        })

        test('moves within a column', () => {
            expect(findNextInDirection(grid[1], grid, 'down')).toBe(4)
            expect(findNextInDirection(grid[4], grid, 'up')).toBe(1)
        })

        test('returns -1 at the edge', () => {
            expect(findNextInDirection(grid[2], grid, 'right')).toBe(-1)
            expect(findNextInDirection(grid[0], grid, 'up')).toBe(-1)
        })

        test('prefers the same row over a nearer element diagonally', () => {
            const from = rect(0, 0)
            const sameRowFar = rect(400, 0)
            const diagonalNear = rect(120, 60)
            expect(findNextInDirection(from, [diagonalNear, sameRowFar], 'right')).toBe(1)
        })

        test('goes to a single wide button below a row of tiles', () => {
            const button = rect(140, 300, 120, 40)
            expect(findNextInDirection(grid[3], [...grid, button], 'down')).toBe(6)
            expect(findNextInDirection(grid[5], [...grid, button], 'down')).toBe(6)
            expect(findNextInDirection(button, [...grid, button], 'up')).toBe(4)
        })

        test('ignores an unknown direction', () => {
            expect(findNextInDirection(grid[0], grid, 'sideways')).toBe(-1)
        })
    })

    describe('getNavigationScore', () => {
        test('undefined for an element behind the move', () => {
            expect(getNavigationScore(grid[1], grid[0], 'right')).toBeUndefined()
            expect(getNavigationScore(grid[4], grid[1], 'down')).toBeUndefined()
        })
    })

    describe('findFirst', () => {
        test('picks the top left element', () => {
            expect(findFirst([grid[4], grid[2], grid[3], grid[1]])).toBe(3)
        })

        test('treats slightly offset tiles as one row', () => {
            expect(findFirst([rect(200, 0), rect(0, 10)])).toBe(1)
        })

        test('-1 without candidates', () => {
            expect(findFirst([])).toBe(-1)
        })
    })
})
