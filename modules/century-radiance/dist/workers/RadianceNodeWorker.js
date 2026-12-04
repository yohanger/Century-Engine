import { parentPort } from 'node:worker_threads';
import { RadianceWorkerHost } from './RadianceWorkerHost.js';
if (!parentPort)
    throw new Error('Century Radiance Node worker requires parentPort');
const port = parentPort;
const host = new RadianceWorkerHost({
    postMessage: (message, transfer = []) => port.postMessage(message, [...transfer]),
    close: () => port.close(),
});
port.on('message', (message) => host.receive(message));
//# sourceMappingURL=RadianceNodeWorker.js.map