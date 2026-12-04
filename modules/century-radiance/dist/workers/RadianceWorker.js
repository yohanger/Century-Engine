import { RadianceWorkerHost } from './RadianceWorkerHost.js';
const workerScope = self;
const host = new RadianceWorkerHost({
    postMessage: (message, transfer = []) => workerScope.postMessage(message, [...transfer]),
    close: () => workerScope.close(),
});
workerScope.onmessage = (event) => host.receive(event.data);
//# sourceMappingURL=RadianceWorker.js.map