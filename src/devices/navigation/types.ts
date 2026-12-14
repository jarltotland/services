/**
 * What a controller button does in the app outside a ride
 */
export type ControllerNavigationAction = 'up' | 'down' | 'left' | 'right' | 'select' | 'back'

/**
 * A key of a controller, as the 'key-pressed' event of the device ride service reports it
 */
export interface ControllerKeyEvent {
    key: string
    duration?: number
    deviceType?: string
}
