import { invalid } from '../spatial/Math.js';
/** Decode an IEEE 754 binary16 bit pattern without a float framebuffer read. */
export function decodeHalf(bits) {
    const sign = bits & 0x8000 ? -1 : 1, exponent = (bits >>> 10) & 31, fraction = bits & 1023;
    return sign * (exponent === 31 ? (fraction ? NaN : Infinity) : exponent === 0 ? fraction * 2 ** -24 : (1 + fraction / 1024) * 2 ** (exponent - 15));
}
/** Two RGBA8 texels carry the three half-floats and two validation bytes. */
export function decodeHDRFace(bytes, size) {
    if (!Number.isSafeInteger(size) || size < 1 || size > 64 || bytes.length !== size * size * 8)
        invalid('Invalid packed HDR face dimensions');
    const rgb = [];
    for (let y = 0; y < size; y++)
        for (let x = 0; x < size; x++) {
            // GL rows are bottom-up; the optical cubemap uses the opposite horizontal axis.
            const i = ((size - 1 - y) * size + (size - 1 - x)) * 8;
            if (bytes[i + 6] !== 90 || bytes[i + 7] !== 165)
                invalid(`Incomplete HDR readback at ${x},${y}`);
            for (let k = 0; k < 6; k += 2) {
                const value = decodeHalf(bytes[i + k] | (bytes[i + k + 1] << 8));
                if (!Number.isFinite(value) || value < 0)
                    invalid(`Invalid HDR radiance at ${x},${y}`);
                rgb.push(value);
            }
        }
    return rgb;
}
export function validateCaptureBudget(count, max = 4) {
    if (!Number.isSafeInteger(count) || !Number.isSafeInteger(max) || max < 1 || count < 0)
        invalid('Invalid capture count');
    if (count === 0)
        invalid('No reflection captures registered; register a Sphere or Box before building');
    if (count > max)
        invalid(`Compatibility capture budget exceeded: ${count}/${max} captures`);
}
//# sourceMappingURL=HDRReadback.js.map