import { IncyclistService } from '../../base/service'
import { Singleton } from '../../base/types'
import { Injectable } from '../../base/decorators'
import { useDeviceRide } from '../ride'
import { useAppState } from '../../appstate'
import { CONTROLLER_NAVIGATION_FEATURE, ControllerKeyEvent, ControllerNavigationAction } from './types'

// The controller keys (as named by incyclist-devices) that navigate. The Zwift Click v2 reports its
// +/- buttons as up/down, a Zwift Play/Ride has a direction pad and A/B buttons.
const KEY_ACTIONS = new Map<string, ControllerNavigationAction>([
    ['up', 'up'],
    ['down', 'down'],
    ['left', 'left'],
    ['right', 'right'],
    ['a', 'select'],
    ['b', 'back'],
])

/**
 * Turns the buttons of a controller (Zwift Click, Play, Ride, ...) into navigation of the app
 * outside a ride: the direction buttons move, A selects, B goes back. During a ride the buttons
 * shift and steer the ride instead (RideDisplayService), so the navigation is paused then.
 *
 * Front-ends listen to the `navigate` event (with a {@link ControllerNavigationAction}) and map
 * it to their own focus handling.
 *
 * Only works while the feature toggle CONTROLLER_NAVIGATION is set, so the app behaves as before
 * unless the user enables it.
 */
@Singleton
export class ControllerNavigationService extends IncyclistService {

    protected started = false
    protected pauseCount = 0
    protected readonly keyHandler = this.onKeyPressed.bind(this)

    constructor() {
        super('ControllerNavigation')
    }

    /**
     * Starts listening to the controller keys. Further calls do nothing.
     */
    start(): void {
        if (this.started)
            return
        this.getDeviceRide().on('key-pressed', this.keyHandler)
        this.started = true
    }

    /**
     * Stops listening to the controller keys.
     */
    stop(): void {
        if (!this.started)
            return
        this.getDeviceRide().off('key-pressed', this.keyHandler)
        this.started = false
    }

    /**
     * Pauses the navigation while something else uses the controller keys (a ride).
     * Every call needs its own {@link resume}.
     */
    pause(): void {
        this.pauseCount++
    }

    /**
     * Ends a {@link pause}.
     */
    resume(): void {
        this.pauseCount = Math.max(0, this.pauseCount - 1)
    }

    /**
     * Whether the user has enabled the controller navigation (feature toggle CONTROLLER_NAVIGATION).
     *
     * @returns true when enabled
     */
    isEnabled(): boolean {
        return Boolean(this.getAppState().hasFeature(CONTROLLER_NAVIGATION_FEATURE))
    }

    /**
     * Whether a controller key currently navigates.
     *
     * @returns true when enabled, started and not paused
     */
    isActive(): boolean {
        return this.started && this.pauseCount === 0 && this.isEnabled()
    }

    /**
     * The navigation action of a controller key.
     *
     * @param key the key as incyclist-devices names it ('up', 'a', 'r-shift-up', ...)
     * @returns the action, or undefined if the key does not navigate
     */
    getAction(key: string): ControllerNavigationAction | undefined {
        return KEY_ACTIONS.get(key)
    }

    /**
     * Navigates with a controller key, also while the navigation is paused. Used during a ride
     * while a menu (the ride settings) is shown.
     *
     * @param event the key event
     * @returns true if the key navigated
     */
    navigate(event: ControllerKeyEvent): boolean {
        if (!this.isEnabled())
            return false

        const action = this.getAction(event?.key)
        if (!action)
            return false

        this.logEvent({ message: 'controller navigation', key: event.key, action, eventSource: 'user' })
        this.emit('navigate', action)
        return true
    }

    protected onKeyPressed(event: ControllerKeyEvent): void {
        if (!this.isActive())
            return
        this.navigate(event)
    }

    @Injectable
    protected getDeviceRide() {
        return useDeviceRide()
    }

    @Injectable
    protected getAppState() {
        return useAppState()
    }
}

/**
 * The controller navigation service.
 *
 * @returns the singleton
 */
export const useControllerNavigation = () => new ControllerNavigationService()
