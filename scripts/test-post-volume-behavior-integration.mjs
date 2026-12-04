// @author: ArielByx
// Fecha: 03/12/2026
// Descripcion del archivo: Composición temporal de volúmenes reales, autoridad espacial y overrides.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import { volumeRender } from '../engine/runtime/render/postvolumes.js'
import { PROFILE_EFFECTS } from '../engine/runtime/render/profiles.js'
const base=Object.fromEntries(PROFILE_EFFECTS.flatMap(e=>e.params.map(p=>[p.key,p.def])))
const profiles=[{id:'p',name:'Scene.post',fx:{color:{on:true,saturation:.2,contrast:1.3}}}]
const scene=new THREE.Group(), camera=new THREE.PerspectiveCamera(), nodes=new Map()
const make=(id,props={})=>{const root=new THREE.Group(),visual=new THREE.Group();scene.add(root);root.add(visual);visual.scale.set(4,4,4);root.userData.visual=visual;nodes.set(id,root);return {id,type:'postvolume',visible:true,props:{enabled:true,profile:'p',shape:'box',blendDistance:1,blendTime:0,weight:.5,behavior:'intermittent',behaviorMin:.2,behaviorMax:.8,behaviorSpeed:1,behaviorPhase:0,...props}}}
const mix=w=>base.saturation+(.2-base.saturation)*w
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,`${a} != ${b}`)
const evalAt=(list,t,temporal=null,dt=0,disabled=null)=>volumeRender(base,list,nodes,camera,profiles,temporal,dt,t,disabled)
test('PBI-01 · peso espacial, base y señal se multiplican sin alterar el recurso',()=>{const a=make('a');const before=JSON.stringify(profiles);camera.position.set(1.5,0,0);near(evalAt([a],.25).render.saturation,mix(.5*.5*.8));near(evalAt([a],.75).render.saturation,mix(.5*.5*.2));assert.equal(JSON.stringify(profiles),before);camera.position.set(3,0,0);assert.equal(evalAt([a],.25).active,false)})
test('PBI-02 · instancias, Timeline y preview editorial permanecen independientes',()=>{camera.position.set(0,0,0);const a=make('b'),b=make('c',{behaviorMin:.4,behaviorMax:.4});near(evalAt([a],.25).render.saturation,mix(.4));near(evalAt([b],.25).render.saturation,mix(.2));nodes.get('b').userData.timelinePostProps={behavior:'steady'};near(evalAt([a],.25).render.saturation,mix(.5));delete nodes.get('b').userData.timelinePostProps;near(evalAt([a],.25,null,0,new Set(['b'])).render.saturation,mix(.5));assert.equal(a.props.behavior,'intermittent')})
test('PBI-03 · memoria de suavizado no se contamina con oscilación',()=>{camera.position.set(0,0,0);const a=make('d',{blendTime:1});const weights=new Map();evalAt([a],.25,weights,1);const w=weights.get('d');near(w,.5*(1-Math.exp(-5)));near(evalAt([a],.75,weights,0).render.saturation,mix(w*.2));near(weights.get('d'),w)})
