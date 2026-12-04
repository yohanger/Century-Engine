import { bakeWorkLimits } from '../lightmass/WorkPolicy.js';
import { computeBake, computeVolume } from '../lightmass/Transport.js';
import { unpackGeometry, geometryTreeAsync, encodeTree } from '../spatial/Geometry.js';
import { RadianceError } from '../core/RadianceError.js';
import type { TransferDiagnosticCommand, WorkerCommand } from './RadianceWorkerProtocol.js';

export interface ProcessingContext {
  readonly signal: AbortSignal;
  readonly progress: (fraction: number) => void;
}

const yieldToQueue = (delayMs: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, delayMs));

export async function processCommand(
  command: WorkerCommand,
  context: ProcessingContext,
): Promise<{ buffer: ArrayBuffer; checksum: number; bytes: number }> {
  switch (command.kind) {
    case 'bake-volume':
    case 'bake-lighting': {
      const result = command.kind==='bake-volume'?await computeVolume(command.request,context):await computeBake(command.request, context);
      const buffer = new TextEncoder().encode(JSON.stringify(result)).buffer as ArrayBuffer;
      if(buffer.byteLength>bakeWorkLimits.resultBytes) throw new RadianceError('INVALID_ARGUMENT','Lightmass result exceeds serialization budget');
      if(context.signal.aborted) throw new RadianceError('WORKER_CANCELLED','Lightmass cancelled');
      context.progress(1);
      return {buffer, bytes:buffer.byteLength, checksum:checksumBuffer(buffer)};
    }
    case 'build-geometry': {
      await yieldToQueue(0);
      if(context.signal.aborted) throw new RadianceError('WORKER_CANCELLED', 'Geometry build cancelled');
      const tree=await geometryTreeAsync(unpackGeometry(command.buffer),async fraction=>{
        context.progress(fraction);await yieldToQueue(0);
        if(context.signal.aborted)throw new RadianceError('WORKER_CANCELLED','Geometry build cancelled');
      });
      const buffer = encodeTree(tree);
      await yieldToQueue(0);
      if(context.signal.aborted) throw new RadianceError('WORKER_CANCELLED', 'Geometry build cancelled');
      context.progress(1);
      return {buffer, bytes: buffer.byteLength, checksum: checksumBuffer(buffer)};
    }
    case 'transfer-diagnostic':
      return processTransfer(command, context);
  }
}

async function processTransfer(
  command: TransferDiagnosticCommand,
  context: ProcessingContext,
): Promise<{ buffer: ArrayBuffer; checksum: number; bytes: number }> {
  if (!Number.isSafeInteger(command.chunkBytes) || command.chunkBytes <= 0 ||
      !Number.isSafeInteger(command.delayMs) || command.delayMs < 0 || command.delayMs > 2_147_483_647) {
    throw new RadianceError('INVALID_ARGUMENT', 'Invalid Worker processing limits');
  }
  const bytes = new Uint8Array(command.buffer);
  const chunkBytes = Math.max(1, Math.min(command.chunkBytes, 4 * 1024 * 1024));
  let checksum = 2166136261;
  for (let offset = 0; offset < bytes.length; offset += chunkBytes) {
    if (context.signal.aborted) {
      throw new RadianceError('WORKER_CANCELLED', 'Worker request was cancelled');
    }
    const end = Math.min(bytes.length, offset + chunkBytes);
    for (let index = offset; index < end; index += 1) {
      checksum ^= bytes[index] ?? 0;
      checksum = Math.imul(checksum, 16777619) >>> 0;
    }
    context.progress(bytes.length === 0 ? 1 : end / bytes.length);
    if (end < bytes.length) await yieldToQueue(command.delayMs);
  }
  if (bytes.length === 0) context.progress(1);
  return { buffer: command.buffer, checksum, bytes: bytes.byteLength };
}

function checksumBuffer(buffer: ArrayBuffer): number { let hash=2166136261; for(const value of new Uint8Array(buffer)){hash=Math.imul(hash^value,16777619)>>>0;}return hash;}
