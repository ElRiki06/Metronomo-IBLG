# Setlist Tempo · Studio Edition

Plan de rediseño para músicos, preparado sobre master en ff29fb9. El producto público conserva el nombre Setlist Tempo. Este directorio contiene solo documentación. No autoriza instalaciones, modificaciones de producción, operaciones remotas ni commits.

## Entrada rápida

1. Consultar [progreso](10-PROGRESS.md) y localizar la primera unidad disponible. El punto inicial es **0.1**.
2. Ver su fila en [plan y trazabilidad](06-MASTER-EXECUTION-PLAN.md) y copiar el bloque correspondiente de [prompts](08-AGENT-PROMPTS.md). Cada ficha indica el fragmento de contrato y los archivos necesarios. No cargar todos los documentos en cada sesión.
3. Si hay una decisión pendiente, comprobar [registro](09-DECISIONS-AND-RISKS.md) y preguntar antes de asumir. La autoridad de producto es el propietario. Registrar pruebas y revisión en 10. Nunca mezclar aprobación técnica con permiso de publicación.

## Índice por responsabilidad

- [00-PRODUCT-SPEC](00-PRODUCT-SPEC.md) · Producto aprobado y códigos R00–R17.
- [01-CURRENT-STATE-AUDIT](01-CURRENT-STATE-AUDIT.md) · Hechos, limitaciones y mediciones de la aplicación de partida.
- [02-TARGET-ARCHITECTURE](02-TARGET-ARCHITECTURE.md) · Módulos, orden de carga, navegación y ciclo de vida.
- [03-DESIGN-SYSTEM](03-DESIGN-SYSTEM.md) · Identidad, componentes, dial y adaptación por pantalla.
- [04-MOTION-SYSTEM](04-MOTION-SYSTEM.md) · Once categorías, perfiles, interrupción y hápticos.
- [05-DATA-AND-AUDIO-CONTRACTS](05-DATA-AND-AUDIO-CONTRACTS.md) · Datos D1/D2, sesión M1 y transporte A1–A3.
- [06-MASTER-EXECUTION-PLAN](06-MASTER-EXECUTION-PLAN.md) · Secuencia de 13 fases, matriz de 31 tareas y modelos.
- [07-QA-AND-COMPATIBILITY](07-QA-AND-COMPATIBILITY.md) · Dependencias, bancos, comandos y baterías Q0–Q22.
- [08-AGENT-PROMPTS](08-AGENT-PROMPTS.md) · Instrucciones copiables de ejecución y revisión.
- [09-DECISIONS-AND-RISKS](09-DECISIONS-AND-RISKS.md) · Acuerdos, alternativas, riesgos, secreto local y preguntas pendientes.
- [10-PROGRESS](10-PROGRESS.md) · Estados, evidencias, responsable y autorizaciones.

- [12](12-UPDATE-AND-DISTRIBUTION.md) · Contrato nativo de actualización, firma y distribución estable.

**Lectura de evidencia.** Los resultados de escritorio no acreditan plataformas físicas. La arquitectura propuesta requiere validación real de AudioTrack, bloqueo y foco. Mantener el problema HTTPS de Huawei aparte. La única vía de compilación del APK es GitHub Actions. El candidato estable se firma localmente según el [procedimiento privado](13-PRIVATE-CANDIDATE-OPERATIONS.md). El canal estable público requiere autorización específica después de la evaluación privada. La clave local de Sonovault se planifica en backend/.env para 12.1, sin incluir valores en este directorio.

**Ruta vigente.** 0.3, 9.3 y 9.4 están aplazadas. La compilación usa build-apk.yml en GitHub Actions y la entrega es manual con las puertas de [12](12-UPDATE-AND-DISTRIBUTION.md). La ficha [1.1](08-AGENT-PROMPTS.md#t1-1) es la siguiente y requiere autorización propia.
