// @author: ArielByx
// Fecha: 02/12/2026
// Descripcion del archivo: Conserva la estructura de slots PBR durante las vinculaciones ópticas temporales.
import type * as THREE from 'three';
export type PBRMaterial = THREE.MeshStandardMaterial;
export type PBRSlots = PBRMaterial|PBRMaterial[];
export type PBRMesh = THREE.Mesh<THREE.BufferGeometry,PBRSlots>;
export const materialsOf=(value:PBRSlots):PBRMaterial[]=>Array.isArray(value)?value:[value];
export function mapSlots(value:PBRSlots,fn:(m:PBRMaterial)=>PBRMaterial):PBRSlots{return Array.isArray(value)?value.map(fn):fn(value);}
export function disposeSlots(value:PBRSlots):void{for(const material of new Set(materialsOf(value)))material.dispose();}
