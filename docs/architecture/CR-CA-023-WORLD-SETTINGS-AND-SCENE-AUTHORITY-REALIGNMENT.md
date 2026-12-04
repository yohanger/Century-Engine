# CR-CA-023 — World Settings and Scene Authority Realignment

Ratificado 28/11/2026 por el titular. Amplía CR-CA-021/022 sin reabrir sus requisitos. S01 aprobado y cierre documental autorizado con las observaciones existentes; no convierte QA pendiente en PASS.

1. Unreal Engine 4.1 referencia técnica obligatoria, adaptada al motor.
2. Scene: identidad, contenido, nodos, jerarquía, terreno y referencias.
3. SceneGraph: instanciación, actualización y ciclo de vida.
4. World Settings: configuración especializada del mundo y selección GameMode.
5. GameMode predeterminado de proyecto y override por mapa.
6. Evolución del GameManager existente, sin duplicar sistema, reutilizando recurso, editor y persistencia.
7. Reglas y capacidades del jugador pertenecen a GameMode/configuración especializada del jugador.
8. World como contexto de coordinación, sin recuperar World meteorológico.
9. Autoridades independientes para render, iluminación, física, agua, audio y gameplay.
10. Panel World Settings nativo, referencia UE4.1.
11. Simplificación integral de Inspector Scene.
12. Reorganización limitada a archivos y consumidores afectados; sin compatibilidad artificial.
13. Conservación de funciones, identidades, contratos, historial y evidencia.
14. S02 un único Gate; evolución funcional GameMode S03, Renderer S04, Radiance S05.
15. Radiance íntegro y suspendido.
16. Acreditar pruebas, compilación, QA funcional, persistencia y paridad Editor/Runtime.
17. No trasladar unilateralmente requisitos pendientes.

Listo. CENTURY-ENGINE-ARCHITECTURE-REALIGNMENT-S02-G001-SCENE-AND-WORLD-SETTINGS-AUTHORITY autoriza comenzar
