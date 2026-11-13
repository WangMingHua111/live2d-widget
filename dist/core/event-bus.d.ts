/**
 * @file Typed event bus (observer pattern).
 * @module core/event-bus
 */
/**
 * A map of event names to their payload types.
 */
export type EventMap = Record<string, unknown>;
/**
 * Handler function for an event.
 */
export type EventHandler<T> = (payload: T) => void;
/**
 * Minimal typed publish/subscribe event bus.
 *
 * Replaces the previous usage of `window.dispatchEvent` with an explicit,
 * testable and instance-scoped event flow.
 */
export declare class EventBus<TEvents extends EventMap = EventMap> {
    private readonly handlers;
    /**
     * Subscribe to an event.
     * @param event - Event name.
     * @param handler - Handler invoked with the event payload.
     * @returns A function that unsubscribes the handler.
     */
    on<K extends keyof TEvents>(event: K, handler: EventHandler<TEvents[K]>): () => void;
    /**
     * Subscribe to an event for a single emission.
     * @param event - Event name.
     * @param handler - Handler invoked once with the event payload.
     * @returns A function that unsubscribes the handler.
     */
    once<K extends keyof TEvents>(event: K, handler: EventHandler<TEvents[K]>): () => void;
    /**
     * Unsubscribe a handler from an event.
     * @param event - Event name.
     * @param handler - Previously registered handler.
     */
    off<K extends keyof TEvents>(event: K, handler: EventHandler<TEvents[K]>): void;
    /**
     * Emit an event to all registered handlers.
     * @param event - Event name.
     * @param payload - Event payload.
     */
    emit<K extends keyof TEvents>(event: K, payload: TEvents[K]): void;
    /**
     * Remove all handlers, optionally only for a given event.
     * @param event - Event name. Removes every handler when omitted.
     */
    clear<K extends keyof TEvents>(event?: K): void;
}
