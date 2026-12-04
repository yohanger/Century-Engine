export class RadianceError extends Error {
    code;
    cause;
    constructor(code, message, cause) {
        super(message);
        this.name = 'RadianceError';
        this.code = code;
        if (cause !== undefined)
            this.cause = cause;
    }
}
export function asRadianceError(error, fallback) {
    if (error instanceof RadianceError)
        return error;
    return new RadianceError(fallback, error instanceof Error ? error.message : String(error), error);
}
//# sourceMappingURL=RadianceError.js.map