/** Retain bounded completed attempts independently of GPU resource lifetime. */
export class CaptureHistory {
    capacity;
    eventLimit;
    attempts = [];
    sequence = 0;
    failures = 0;
    lastFailure = null;
    constructor(capacity = 24, eventLimit = 128) {
        this.capacity = capacity;
        this.eventLimit = eventLimit;
    }
    run(capture, generation, operation) {
        const id = ++this.sequence, start = performance.now(), events = [];
        let droppedEvents = 0, error = null, failed = false;
        try {
            return operation(event => { if (events.length < this.eventLimit || event.errors.length) {
                if (events.length >= this.eventLimit) {
                    events.shift();
                    droppedEvents++;
                }
                events.push({ ...event, errors: [...event.errors] });
            }
            else
                droppedEvents++; });
        }
        catch (e) {
            failed = true;
            error = e instanceof Error ? e.message : String(e);
            throw e;
        }
        finally {
            const attempt = { id, capture, generation, status: failed ? 'FAIL' : 'PASS', durationMs: performance.now() - start, error, events, droppedEvents };
            this.attempts.push(attempt);
            if (this.attempts.length > this.capacity)
                this.attempts.shift();
            if (failed) {
                this.failures++;
                this.lastFailure = attempt;
            }
        }
    }
    latest() { return this.attempts.length ? structuredClone(this.attempts[this.attempts.length - 1]) : null; }
    diagnostics() { return { total: this.sequence, failures: this.failures, lastFailure: structuredClone(this.lastFailure), attempts: structuredClone(this.attempts) }; }
}
//# sourceMappingURL=CaptureHistory.js.map