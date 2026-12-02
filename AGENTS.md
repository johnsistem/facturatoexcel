# AGENTS.md — Reglas Técnicas del Proyecto

Este repositorio implementa **Facturas a Excel (Multi-País LatAm)**. Cualquier cambio hecho por desarrolladores o agentes de IA debe respetar estas reglas no negociables:

## 1. Privacidad Radical ("Cero Almacenamiento")
- **Nunca** guardar imágenes, PDFs, base64 ni datos extraídos de facturas en base de datos, disco, buckets o logs del servidor.
- Todas las llamadas a la API de Gemini en `api/leer-factura.ts` deben mantener `store: false`.
- Los archivos del usuario viven únicamente en memoria del navegador (`ObjectURL`) y en memoria efímera durante la petición HTTP.

## 2. Validación Matemática Determinista Obligatoria
- La IA **solo extrae** campos estructurados; **nunca** se confía ciegamente en su aritmética.
- Toda validación de sumas (`±0.05`), coherencia de impuesto por perfil fiscal (`±1.00`), fechas y semáforo (`OK` / `REVISAR`) debe vivir en código puro y determinista en `src/lib/validadorFactura.ts`.
- El descargo de responsabilidad contable debe mantenerse visible tanto al pie de la tabla como en el archivo Excel exportado.

## 3. SDK y Modelo de Gemini
- Usar exclusivamente el SDK oficial `@google/genai` (nunca el paquete deprecado `@google/generative-ai`).
- Usar la API `interactions.create` con `response_format` JSON Schema estricto y un modelo vigente (`gemini-4-hydrogen`).

## 4. Telemetría Sin Datos Privados
- Usar únicamente `src/lib/analytics.ts` para eventos agregados (`factura_procesada`, `excel_descargado`, `cuota_gratis_alcanzada`, `contacto_clic`).
- **Prohibido** enviar nombres de proveedores, montos, IDs fiscales, fechas o nombres de archivos en eventos de analítica.

## 5. Verificación Antes de Desplegar
Antes de hacer merge o deploy a Vercel, ejecutar y verificar en verde:
```bash
npm test
npm run build
```
