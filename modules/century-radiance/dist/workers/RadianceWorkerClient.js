import { RadianceError } from '../core/RadianceError.js';
export class RadianceWorkerClient {
    worker;
    pending = new Map();
    nextRequestId = 1;
    disposed = false;
    channelFailed = false;
    started = 0;
    completed = 0;
    cancelled = 0;
    failed = 0;
    transferredBytes = 0;
    progressEvents = 0;
    onMessage = (event) => {
        const message = event.data;
        if (!message || !['progress', 'success', 'failure'].includes(message.kind)) {
            this.failChannel(new RadianceError('WORKER_FAILED', 'Invalid Worker response'));
            return;
        }
        const pending = this.pending.get(message.requestId);
        if (!pending)
            return;
        if (message.kind === 'progress') {
            if (!Number.isFinite(message.fraction) || message.fraction < 0 || message.fraction > 1) {
                this.failChannel(new RadianceError('WORKER_FAILED', 'Invalid Worker progress'));
                return;
            }
            if (pending.idle && message.fraction > pending.idle.lastProgress) {
                pending.idle.lastProgress = message.fraction;
                clearTimeout(pending.timeout);
                pending.timeout = this.startTimeout(pending.idle.durationMs);
            }
            this.progressEvents += 1;
            try {
                pending.onProgress?.(message.fraction);
            }
            catch (error) {
                this.failChannel(new RadianceError('WORKER_FAILED', 'Worker progress callback failed', error));
            }
            return;
        }
        if (message.kind === 'success' && (!message.result || !(message.result.buffer instanceof ArrayBuffer) ||
            message.result.bytes !== message.result.buffer.byteLength || !Number.isSafeInteger(message.result.checksum))) {
            this.failChannel(new RadianceError('WORKER_FAILED', 'Invalid Worker result'));
            return;
        }
        if (message.kind === 'failure' && (!message.error || typeof message.error.message !== 'string' ||
            !['WORKER_CANCELLED', 'WORKER_FAILED'].includes(message.error.code))) {
            this.failChannel(new RadianceError('WORKER_FAILED', 'Invalid Worker failure'));
            return;
        }
        this.releasePending(message.requestId, pending);
        if (message.kind === 'success') {
            if (pending.signal?.aborted) {
                this.cancelled += 1;
                pending.reject(new RadianceError('WORKER_CANCELLED', 'Worker request was cancelled'));
                return;
            }
            this.completed += 1;
            pending.resolve(message.result);
            return;
        }
        if (message.error.code === 'WORKER_CANCELLED') {
            this.cancelled += 1;
            pending.reject(new RadianceError('WORKER_CANCELLED', message.error.message));
        }
        else {
            this.failed += 1;
            pending.reject(new RadianceError('WORKER_FAILED', message.error.message));
        }
    };
    onFailure = (event) => {
        const message = 'message' in event && typeof event.message === 'string' ? event.message : 'Worker channel failed';
        this.failChannel(new RadianceError('WORKER_FAILED', message));
    };
    constructor(worker) {
        this.worker = worker;
        worker.addEventListener('message', this.onMessage);
        worker.addEventListener('error', this.onFailure);
        worker.addEventListener('messageerror', this.onFailure);
    }
    runTransferDiagnostic(buffer, options = {}) {
        return this.runCommand({ kind: 'transfer-diagnostic', buffer, chunkBytes: options.chunkBytes ?? 64 * 1024, delayMs: options.delayMs ?? 0 }, options);
    }
    buildGeometry(buffer, options = {}) {
        return this.runCommand({ kind: 'build-geometry', buffer }, options);
    }
    bakeLighting(request, options = {}) {
        return this.runCommand({ kind: 'bake-lighting', request }, options);
    }
    bakeVolume(request, options = {}) { return this.runCommand({ kind: 'bake-volume', request }, options); }
    runCommand(command, options) {
        const buffers = (command.kind === 'bake-lighting' || command.kind === 'bake-volume') ? [...command.request.scene.geometries.flatMap(g => [g.geometry, g.tree, ...(g.uvs ?? []).flatMap(uv => uv ? [uv.buffer] : []), ...(g.colors ? [g.colors.buffer] : []), ...(g.normals ? [g.normals.buffer] : []), ...(g.tangents ? [g.tangents.buffer] : [])]), ...command.request.scene.materials.flatMap(m => Object.values(m.descriptor.maps ?? {}).map(t => t.rgba.buffer))] : [command.buffer];
        if (this.disposed)
            return Promise.reject(new RadianceError('WORKER_DISPOSED', 'Worker client is disposed'));
        if (this.channelFailed)
            return Promise.reject(new RadianceError('WORKER_FAILED', 'Worker channel failed'));
        const idleTimeoutMs = options.timeoutMs === undefined ? options.idleTimeoutMs : undefined;
        const timeoutMs = options.timeoutMs ?? idleTimeoutMs ?? 30_000;
        const chunkBytes = options.chunkBytes ?? 64 * 1024;
        const delayMs = options.delayMs ?? 0;
        if (!Number.isSafeInteger(timeoutMs) || timeoutMs <= 0 || timeoutMs > 2_147_483_647 ||
            !Number.isSafeInteger(chunkBytes) || chunkBytes <= 0 ||
            !Number.isSafeInteger(delayMs) || delayMs < 0 || delayMs > 2_147_483_647) {
            return Promise.reject(new RadianceError('INVALID_ARGUMENT', 'Worker diagnostic limits must be finite valid integers'));
        }
        if (options.signal?.aborted)
            return Promise.reject(new RadianceError('WORKER_CANCELLED', 'Worker request was cancelled'));
        if (command.kind !== 'bake-lighting' && command.kind !== 'bake-volume' && buffers[0].byteLength === 0) {
            return Promise.reject(new RadianceError('INVALID_ARGUMENT', 'Transfer diagnostic requires a non-empty buffer'));
        }
        const requestId = this.nextRequestId;
        this.nextRequestId += 1;
        this.started += 1;
        const transferBytes = buffers.reduce((n, b) => n + b.byteLength, 0);
        return new Promise((resolve, reject) => {
            const abort = options.signal
                ? () => {
                    try {
                        this.worker.postMessage({ kind: 'cancel', requestId });
                    }
                    catch (error) {
                        this.failChannel(new RadianceError('WORKER_FAILED', 'Worker cancellation could not be posted', error));
                    }
                }
                : undefined;
            const pending = {
                resolve,
                reject,
                onProgress: options.onProgress,
                signal: options.signal,
                abort,
                timeout: this.startTimeout(timeoutMs),
                idle: idleTimeoutMs === undefined ? undefined : { durationMs: idleTimeoutMs, lastProgress: 0 },
            };
            this.pending.set(requestId, pending);
            if (abort)
                options.signal?.addEventListener('abort', abort, { once: true });
            try {
                this.worker.postMessage({
                    kind: 'request',
                    requestId,
                    command: {
                        ...command,
                    },
                }, buffers);
                this.transferredBytes += transferBytes;
            }
            catch (error) {
                this.failChannel(new RadianceError('WORKER_FAILED', 'Worker request could not be posted', error));
            }
        });
    }
    startTimeout(durationMs) {
        return setTimeout(() => this.failChannel(new RadianceError('WORKER_FAILED', 'Worker request timed out')), durationMs);
    }
    getDiagnostics() {
        return Object.freeze({
            state: this.disposed ? 'disposed' : this.channelFailed ? 'failed' : this.started === 0 ? 'idle' : 'ready',
            started: this.started,
            completed: this.completed,
            cancelled: this.cancelled,
            failed: this.failed,
            inFlight: this.pending.size,
            transferredBytes: this.transferredBytes,
            progressEvents: this.progressEvents,
        });
    }
    dispose() {
        if (this.disposed)
            return;
        this.disposed = true;
        this.detachListeners();
        if (!this.channelFailed) {
            try {
                this.worker.postMessage({ kind: 'dispose' });
            }
            catch {
                // Termination below remains authoritative when the channel already failed.
            }
            this.terminate();
        }
        for (const [requestId, pending] of this.pending) {
            this.releasePending(requestId, pending);
            pending.reject(new RadianceError('WORKER_DISPOSED', 'Worker client was disposed'));
        }
    }
    failChannel(error) {
        if (this.channelFailed || this.disposed)
            return;
        this.channelFailed = true;
        this.detachListeners();
        this.failed += this.pending.size;
        for (const [requestId, pending] of this.pending) {
            this.releasePending(requestId, pending);
            pending.reject(error);
        }
        this.terminate();
    }
    detachListeners() {
        this.worker.removeEventListener('message', this.onMessage);
        this.worker.removeEventListener('error', this.onFailure);
        this.worker.removeEventListener('messageerror', this.onFailure);
    }
    terminate() {
        try {
            this.worker.terminate();
        }
        catch { /* The channel is already terminal. */ }
    }
    releasePending(requestId, pending) {
        clearTimeout(pending.timeout);
        this.pending.delete(requestId);
        if (pending.abort)
            pending.signal?.removeEventListener('abort', pending.abort);
    }
}
//# sourceMappingURL=RadianceWorkerClient.js.map