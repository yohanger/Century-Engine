```


  "schema": "century-radiance-playground-diagnostics/v1",
  "timestamp": "2026-11-28T01:12:32.644Z",
  "radiance": {
    "state": "ready",
    "generation": 1,
    "initializeCalls": 1,
    "resets": 0,
    "contextLosses": 0,
    "contextRestores": 0,
    "lastError": null,
    "capabilities": {
      "webgl2": true,
      "renderer": "Brave",
      "vendor": "Brave",
      "version": "WebGL 2.0 (OpenGL ES 3.0 Chromium)",
      "shadingLanguageVersion": "WebGL GLSL ES 3.00 (OpenGL ES GLSL ES 3.0 Chromium)",
      "maxTextureSize": 16384,
      "maxCubeMapTextureSize": 16384,
      "maxDrawBuffers": 8,
      "maxColorAttachments": 8,
      "maxCombinedTextureImageUnits": 32,
      "colorBufferFloat": true,
      "timerQuery": true,
      "offscreenCanvas": true,
      "diagnosticColorFormat": "RGBA8",
      "diagnosticHdrFormat": "RGBA16F"
    },
    "backend": {
      "name": "webgl2",
      "initialized": true,
      "disposed": false,
      "contextLost": false,
      "allocations": 4,
      "releases": 0,
      "liveResources": 4,
      "framebufferChecks": 2,
      "framebufferFailures": 0
    },
    "worker": {
      "state": "ready",
      "started": 11,
      "completed": 11,
      "cancelled": 0,
      "failed": 0,
      "inFlight": 0,
      "transferredBytes": 16786680,
      "progressEvents": 693
    }
  },
  "spatial": {
    "ready": true,
    "mode": "none",
    "registry": {
      "revision": 133,
      "spatialRevision": 125,
      "staticRevision": 6,
      "geometries": 1,
      "materials": 7,
      "primitives": 7,
      "uniqueTriangles": 12,
      "instanceTriangles": 84,
      "blasNodes": 7,
      "tlasNodes": 13,
      "blasBuilds": 1,
      "tlasBuilds": 1,
      "refits": 118,
      "refitNodes": 472,
      "regions": 0,
      "microchunks": 0,
      "rays": 0,
      "volumeQueries": 268,
      "buildMs": 301.40000000596046,
      "blasBuildMs": 300.80000001192093,
      "tlasBuildMs": 0.5999999940395355,
      "workerBuilds": 1,
      "refitMs": 4.200000017881393,
      "queryMs": 6.899999916553497,
      "pendingBuilds": 0,
      "discardedBuilds": 0
    },
    "lastRay": null,
    "regionPoint": null
  },
  "lighting": {
    "directEnabled": true,
    "profile": "Quality",
    "lights": [
      {
        "mobility": "Stationary",
        "enabled": true,
        "castShadow": true,
        "shadowExtent": 9,
        "shadowBias": -0.00015,
        "shadowNormalBias": 0.02,
        "range": 9,
        "innerAngle": 0.3490658503988659,
        "outerAngle": 0.6283185307179586,
        "direction": [
          -0.45267873021259264,
          -0.8148217143826667,
          -0.3621429841700741
        ],
        "priority": 3,
        "id": "sun",
        "kind": "Directional",
        "color": [
          0.010960094003125918,
          0.057805430183792694,
          0.3139887133649649
        ],
        "intensity": 3.2,
        "position": [
          5,
          9,
          4
        ]
      },
      {
        "mobility": "Stationary",
        "enabled": true,
        "castShadow": true,
        "shadowExtent": 9,
        "shadowBias": -0.00015,
        "shadowNormalBias": 0.02,
        "range": 9,
        "innerAngle": 0.3490658503988659,
        "outerAngle": 0.6283185307179586,
        "direction": [
          0,
          -1,
          0
        ],
        "priority": 2,
        "id": "point",
        "kind": "Point",
        "color": [
          0.21586050010324417,
          0.623960391667596,
          1
        ],
        "intensity": 28,
        "position": [
          2,
          3.2,
          1.5
        ]
      },
      {
        "mobility": "Movable",
        "enabled": false,
        "castShadow": true,
        "shadowExtent": 9,
        "shadowBias": -0.00015,
        "shadowNormalBias": 0.02,
        "range": 9,
        "innerAngle": 0.3490658503988659,
        "outerAngle": 0.6283185307179586,
        "direction": [
          0.5773502691896258,
          -0.5773502691896258,
          -0.5773502691896258
        ],
        "priority": 1,
        "id": "spot",
        "kind": "Spot",
        "color": [
          1,
          0.623960391667596,
          0.3231432091022285
        ],
        "intensity": 40,
        "position": [
          -3,
          3,
          2
        ]
      }
    ],
    "registry": {
      "revision": 6,
      "bakeRevision": 5,
      "lights": 3,
      "enabled": true,
      "active": 2
    },
    "shadows": {
      "enabled": true,
      "budget": {
        "resolution": 2048,
        "maxLights": 4,
        "maxFaces": 10,
        "maxTexels": 50331648
      },
      "maxTextureSize": 16384,
      "assigned": 2,
      "faces": 7,
      "reservedTexels": 37748736,
      "denied": [],
      "invalidations": 536,
      "submitted": 532,
      "planBuilds": 275,
      "planningMs": 120.60000002384186,
      "entries": [
        {
          "id": "sun",
          "resolution": 2048,
          "faces": 1,
          "reservedTexels": 4194304,
          "token": 535,
          "needsUpdate": false,
          "affectedPrimitives": 7
        },
        {
          "id": "point",
          "resolution": 2048,
          "faces": 6,
          "reservedTexels": 33554432,
          "token": 536,
          "needsUpdate": false,
          "affectedPrimitives": 7
        }
      ]
    },
    "adapter": {
      "nativeLights": 3,
      "shadowTargets": 2,
      "releases": 10,
      "skippedSubmissions": 0
    },
    "benchmark": {
      "status": "INCOMPLETE",
      "reason": "Benchmark interrumpido: cambió escena, cámara o resolución",
      "records": [
        {
          "mode": "off",
          "rafMs": [],
          "cpuMs": [],
          "shadowSubmissions": 0
        },
        {
          "mode": "on",
          "rafMs": [],
          "cpuMs": [],
          "shadowSubmissions": 0
        },
        {
          "mode": "on-rebuild",
          "rafMs": [],
          "cpuMs": [],
          "shadowSubmissions": 0
        }
      ]
    }
  },
  "lightmass": {
    "state": "complete",
    "progress": 1,
    "builds": 6,
    "published": 6,
    "discarded": 0,
    "valid": false,
    "result": {
      "sceneRevision": 6,
      "lightRevision": 3,
      "settings": {
        "samples": 256,
        "rays": 128,
        "bounces": 3,
        "seed": 1,
        "maxRays": 2000000,
        "maxLightTests": 8000000,
        "importance": [
          -5,
          0,
          -4,
          5,
          4,
          4
        ],
        "importanceWeight": 4
      },
      "samples": 256,
      "stats": {
        "rays": 73077,
        "hits": 38047,
        "occluded": 9534,
        "lightTests": 28513,
        "trajectories": 32768,
        "surfaceTriangles": 72,
        "importanceSamples": 129,
        "prepareMs": 1.2000000178813934,
        "transportMs": 3465.199999988079
      },
      "encodedBytes": 79116
    },
    "snapshotBytes": 1456,
    "snapshotMs": 0.5,
    "workerWallMs": 3470.300000011921,
    "publicationMs": 2.7999999821186066,
    "totalMs": 3474.5999999940395,
    "lastError": null
  },
  "playground": {
    "lighting": "Century Radiance direct authority / Three.js PBR",
    "doorOpen": true,
    "selected": "Point Light",
    "viewport": {
      "width": 749,
      "height": 334
    },
    "performance": {
      "frames": {
        "samples": 29,
        "fps": 58,
        "rafMs": 17.24137931034483,
        "renderCpuMs": 0.8000000036995987
      },
      "gpuTimeMs": null,
      "gpuMemoryBytes": null,
      "drawCalls": 8,
      "triangles": 84,
      "geometries": 2,
      "textures": 4
    }
  },
  "log": [
    {
      "timestamp": "2026-11-28T01:08:23.864Z",
      "level": "Info",
      "message": "Registro espacial construido mediante Worker"
    },
    {
      "timestamp": "2026-11-28T01:08:23.895Z",
      "level": "Info",
      "message": "WebGL 2 inicializado. Directa y sombras bajo autoridad de Radiance."
    },
    {
      "timestamp": "2026-11-28T01:08:23.970Z",
      "level": "Info",
      "message": "Estado del módulo: ready"
    },
    {
      "timestamp": "2026-11-28T01:08:54.076Z",
      "level": "Info",
      "message": "Worker: transferencia de 4 MiB iniciada"
    },
    {
      "timestamp": "2026-11-28T01:08:54.335Z",
      "level": "Info",
      "message": "Worker completado: 4194304 bytes, checksum 1703592277"
    },
    {
      "timestamp": "2026-11-28T01:08:59.950Z",
      "level": "Info",
      "message": "Lightmass: construcción explícita iniciada."
    },
    {
      "timestamp": "2026-11-28T01:09:00.502Z",
      "level": "Info",
      "message": "Lightmass: resultado HDR publicado."
    },
    {
      "timestamp": "2026-11-28T01:09:24.697Z",
      "level": "Info",
      "message": "Lightmass: construcción explícita iniciada."
    },
    {
      "timestamp": "2026-11-28T01:09:25.172Z",
      "level": "Info",
      "message": "Lightmass: resultado HDR publicado."
    },
    {
      "timestamp": "2026-11-28T01:09:36.594Z",
      "level": "Info",
      "message": "Worker: transferencia de 4 MiB iniciada"
    },
    {
      "timestamp": "2026-11-28T01:09:36.778Z",
      "level": "Info",
      "message": "Worker completado: 4194304 bytes, checksum 3608235352"
    },
    {
      "timestamp": "2026-11-28T01:09:46.275Z",
      "level": "Info",
      "message": "Lightmass: construcción explícita iniciada."
    },
    {
      "timestamp": "2026-11-28T01:09:46.746Z",
      "level": "Info",
      "message": "Lightmass: resultado HDR publicado."
    },
    {
      "timestamp": "2026-11-28T01:09:54.156Z",
      "level": "Info",
      "message": "Lightmass: construcción explícita iniciada."
    },
    {
      "timestamp": "2026-11-28T01:09:54.620Z",
      "level": "Info",
      "message": "Lightmass: resultado HDR publicado."
    },
    {
      "timestamp": "2026-11-28T01:10:12.419Z",
      "level": "Info",
      "message": "Propiedades de luz actualizadas"
    },
    {
      "timestamp": "2026-11-28T01:10:14.332Z",
      "level": "Info",
      "message": "Benchmark: sombras OFF / ON en caché / ON reconstruidas."
    },
    {
      "timestamp": "2026-11-28T01:10:15.797Z",
      "level": "Error",
      "message": "Benchmark interrumpido"
    },
    {
      "timestamp": "2026-11-28T01:10:18.130Z",
      "level": "Info",
      "message": "Benchmark: sombras OFF / ON en caché / ON reconstruidas."
    },
    {
      "timestamp": "2026-11-28T01:10:25.846Z",
      "level": "Error",
      "message": "Benchmark interrumpido: cambió escena, cámara o resolución"
    },
    {
      "timestamp": "2026-11-28T01:10:42.395Z",
      "level": "Info",
      "message": "Lightmass: construcción explícita iniciada."
    },
    {
      "timestamp": "2026-11-28T01:10:42.825Z",
      "level": "Info",
      "message": "Lightmass: resultado HDR publicado."
    },
    {
      "timestamp": "2026-11-28T01:10:56.396Z",
      "level": "Info",
      "message": "Lightmass: construcción explícita iniciada."
    },
    {
      "timestamp": "2026-11-28T01:10:59.876Z",
      "level": "Info",
      "message": "Lightmass: resultado HDR publicado."
    },
    {
      "timestamp": "2026-11-28T01:11:11.260Z",
      "level": "Info",
      "message": "Propiedades de luz actualizadas"
    },
    {
      "timestamp": "2026-11-28T01:11:17.812Z",
      "level": "Info",
      "message": "Propiedades de luz actualizadas"
    },
    {
      "timestamp": "2026-11-28T01:11:23.886Z",
      "level": "Info",
      "message": "Propiedades de luz actualizadas"
    },
    {
      "timestamp": "2026-11-28T01:11:35.010Z",
      "level": "Info",
      "message": "Benchmark: sombras OFF / ON en caché / ON reconstruidas."
    },
    {
      "timestamp": "2026-11-28T01:11:46.666Z",
      "level": "Info",
      "message": "Benchmark completado; copia el diagnóstico"
    },
    {
      "timestamp": "2026-11-28T01:11:48.068Z",
      "level": "Info",
      "message": "Worker: transferencia de 4 MiB iniciada"
    },
    {
      "timestamp": "2026-11-28T01:11:48.414Z",
      "level": "Info",
      "message": "Worker completado: 4194304 bytes, checksum 8110531"
    },
    {
      "timestamp": "2026-11-28T01:11:50.170Z",
      "level": "Info",
      "message": "Puerta abierta"
    },
    {
      "timestamp": "2026-11-28T01:11:54.299Z",
      "level": "Info",
      "message": "Benchmark: sombras OFF / ON en caché / ON reconstruidas."
    },
    {
      "timestamp": "2026-11-28T01:11:54.373Z",
      "level": "Error",
      "message": "Benchmark interrumpido: cambió escena, cámara o resolución"
    },
    {
      "timestamp": "2026-11-28T01:12:01.554Z",
      "level": "Info",
      "message": "Worker: transferencia de 4 MiB iniciada"
    },
    {
      "timestamp": "2026-11-28T01:12:01.710Z",
      "level": "Info",
      "message": "Worker completado: 4194304 bytes, checksum 3901453661"
    }
  ]
}
```