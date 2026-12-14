/**
 * What a controller button does in the app outside a ride
 */
export type ControllerNavigationAction = 'up' | 'down' | 'left' | 'right' | 'select' | 'back'

/**
 * A key of a controller, as the 'key-pressed' event of the device ride service reports it
 */
export interface ControllerKeyEvent {
    key: string
    /** the key as the device reports it, where incyclist-devices renames it (a Click v2 '+' is key 'up', rawKey 'r-shift-up') */
    rawKey?: string
    duration?: number
    deviceType?: string
}

/**
 * The feature toggle (app setting) that enables the navigation with a controller and the
 * controller key mapping for a Zwift Click v2 during a ride. Off by default.
 */
export const CONTROLLER_NAVIGATION_FEATURE = 'CONTROLLER_NAVIGATION'
