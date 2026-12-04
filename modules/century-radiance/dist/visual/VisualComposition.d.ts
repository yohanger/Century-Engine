import type { Vec3 } from '../spatial/Math.js';
export interface VisualSettings {
    exposure: number;
    autoExposure: number;
    adaptationSpeed: number;
    bloomStrength: number;
    bloomThreshold: number;
    saturation: number;
    contrast: number;
    aoStrength: number;
    aoRadius: number;
}
export interface VisualVolume {
    id: string;
    priority: number;
    weight: number;
    blendRadius: number;
    bounds: {
        min: Vec3;
        max: Vec3;
    } | null;
    overrides: Partial<VisualSettings>;
}
export declare const defaultVisualSettings: Readonly<VisualSettings>;
export declare function visualSettings(settings?: Partial<VisualSettings>): VisualSettings;
/** La distancia a la superficie y el radio de transición deben estar en las mismas unidades. */
export declare function visualVolumeWeight(distance: number, radius: number, weight: number, smooth?: boolean): number;
export declare class VisualVolumeRegistry {
    private volumes;
    private ordered;
    set(volume: VisualVolume): void;
    remove(id: string): void;
    reset(): void;
    private sort;
    resolve(base: VisualSettings, position: Vec3): VisualSettings;
    get count(): number;
}
//# sourceMappingURL=VisualComposition.d.ts.map