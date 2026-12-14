import { EventEmitter } from 'node:events'
import { Inject } from '../../base/decorators'
import { ControllerNavigationService, useControllerNavigation } from './service'

describe('ControllerNavigationService', () => {

    let service: ControllerNavigationService
    let devices: EventEmitter
    let navigated: string[]
    let enabled: boolean

    const press = (key: string) => devices.emit('key-pressed', { key, duration: 100 }, 'udid')

    beforeEach(() => {
        devices = new EventEmitter()
        Inject('DeviceRide', devices)
        enabled = true
        Inject('AppState', { hasFeature: jest.fn((feature: string) => enabled && feature === 'CONTROLLER_NAVIGATION') })
        service = new ControllerNavigationService()
        navigated = []
        service.on('navigate', (action: string) => navigated.push(action))
        jest.spyOn(service, 'logEvent')
    })

    afterEach(() => {
        Inject('DeviceRide', null)
        Inject('AppState', null)
        service.removeAllListeners()
        const singleton = service as unknown as { reset: () => void }
        singleton.reset()
        jest.restoreAllMocks()
        jest.clearAllMocks()
    })

    describe('start', () => {
        test('subscribes to the controller keys once, however often it is called', () => {
            service.start()
            service.start()

            expect(devices.listenerCount('key-pressed')).toBe(1)
        })

        test('a direction key navigates in that direction', () => {
            service.start()
            press('right')
            press('up')

            expect(navigated).toEqual(['right', 'up'])
        })

        test('logs the navigation as a user action', () => {
            service.start()
            press('a')

            expect(service.logEvent).toHaveBeenCalledWith(expect.objectContaining({ message: 'controller navigation', key: 'a', action: 'select', eventSource: 'user' }))
        })
    })

    describe('stop', () => {
        test('unsubscribes from the controller keys', () => {
            service.start()
            service.stop()
            press('right')

            expect(devices.listenerCount('key-pressed')).toBe(0)
            expect(navigated).toEqual([])
        })

        test('does nothing when not started', () => {
            expect(() => service.stop()).not.toThrow()
        })
    })

    describe('pause', () => {
        test('no navigation while paused', () => {
            service.start()
            service.pause()
            press('right')

            expect(navigated).toEqual([])
            expect(service.isActive()).toBe(false)
        })
    })

    describe('resume', () => {
        test('every pause needs its own resume', () => {
            service.start()
            service.pause()
            service.pause()

            service.resume()
            expect(service.isActive()).toBe(false)
            service.resume()
            expect(service.isActive()).toBe(true)
        })

        test('an extra resume does not let a later pause through', () => {
            service.start()
            service.resume()
            service.pause()

            expect(service.isActive()).toBe(false)
        })
    })

    describe('isEnabled', () => {
        test('true when the feature toggle is set', () => {
            expect(service.isEnabled()).toBe(true)
        })

        test('false when the feature toggle is not set', () => {
            enabled = false
            expect(service.isEnabled()).toBe(false)
        })

        test('no navigation when the feature toggle is not set', () => {
            enabled = false
            service.start()
            press('right')

            expect(navigated).toEqual([])
            expect(service.logEvent).not.toHaveBeenCalled()
        })
    })

    describe('navigate', () => {
        test('navigates also while paused', () => {
            service.start()
            service.pause()

            expect(service.navigate({ key: 'b' })).toBe(true)
            expect(navigated).toEqual(['back'])
        })

        test('does nothing when the feature toggle is not set', () => {
            enabled = false

            expect(service.navigate({ key: 'b' })).toBe(false)
            expect(navigated).toEqual([])
        })

        test('returns false for a key that does not navigate', () => {
            expect(service.navigate({ key: 'y' })).toBe(false)
            expect(navigated).toEqual([])
        })
    })

    describe('isActive', () => {
        test('false when the feature toggle is not set', () => {
            enabled = false
            service.start()
            expect(service.isActive()).toBe(false)
        })

        test('false before start', () => {
            expect(service.isActive()).toBe(false)
        })

        test('true after start', () => {
            service.start()
            expect(service.isActive()).toBe(true)
        })
    })

    describe('getAction', () => {
        test.each([
            ['up', 'up'],
            ['down', 'down'],
            ['left', 'left'],
            ['right', 'right'],
            ['a', 'select'],
            ['b', 'back'],
        ])('%s: %s', (key, action) => {
            expect(service.getAction(key)).toBe(action)
        })

        test.each(['y', 'z', 'r-shift-up', 'l-shift-down', 'r-power', 'constructor', ''])('%s does not navigate', (key) => {
            expect(service.getAction(key)).toBeUndefined()
        })

        test('a key that does not navigate emits nothing', () => {
            service.start()
            press('r-shift-up')

            expect(navigated).toEqual([])
            expect(service.logEvent).not.toHaveBeenCalled()
        })
    })

    describe('useControllerNavigation', () => {
        test('returns the singleton', () => {
            expect(useControllerNavigation()).toBe(service)
        })
    })
})
