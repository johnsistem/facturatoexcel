# ROADMAP — Facturas a Excel → Suite para Despachos Contables

> **Regla de ejecución:** No construir la siguiente fase hasta que la fase actual tenga usuarios reales pidiéndolo o pagando.

> **Estado actual (2026-12-03):** Fase 1 **construida y verificada en local** (`npm test` 9/9, `npm run build` en verde, pruebas reales con facturas de Nicaragua + lote de 4 trampas). **Siguiente hito inmediato:** subir a GitHub, desplegar en Vercel y validar con los primeros 3 a 5 contadores reales.

---

## Fase 1: MVP — Digitalizador de Facturas a Excel *(EN CURSO — LISTA PARA DESPLEGAR Y VALIDAR)*
- **Objetivo:** Ganar confianza en 15 segundos resolviendo el dolor más pesado del mes (digitar facturas a mano) sin pedir registro ni tarjeta.
- **Progreso actual:**
  - [x] Subida en lote (fotos JPG/PNG/WebP y PDFs hasta 4 MB) con compresión ligera en navegador.
  - [x] Extracción estructurada con `@google/genai` (`store: false`) y cascada de 3 modelos + reintentos ante `429`/`503`.
  - [x] Validación matemática determinista (`±0.05` en suma, `±1.00` en tasa por país) con semáforo 🟢 `OK` / 🟡 `REVISAR`.
  - [x] Visor lateral con zoom y rotación en pantalla partida (desktop) / modal (móvil) + edición en vivo.
  - [x] Soporte multi-país LatAm (Automático, NI, HN, CR, GT, SV, MX, PA, Otro).
  - [x] Exportación a `.xlsx` en navegador con fórmulas vivas `=SUM(...)` / `=SUMIF(...)` separadas por moneda y descargo de responsabilidad contable.
  - [x] Telemetría ligera sin PII (`factura_procesada`, `excel_descargado`, `cuota_gratis_alcanzada`, `contacto_clic`, `feedback_usuario`), tarjeta de feedback de 1 clic post-descarga, WhatsApp Web + QR offline en PC y soporte anticipado de `CLIENT_PINS` para activar primeros clientes sin tocar código.
  - [ ] Desplegar en Vercel con `GEMINI_API_KEY` y `VITE_WHATSAPP_NUMBER`.
  - [ ] Grabar un par de videos cortos (30–45s) con facturas reales para publicitarlo en redes y grupos de contadores.
  - [ ] Validar en campo con 3 a 5 contadores reales y recopilar feedback.
- **Señal para avanzar a Fase 2:** Contadores reales agotando la cuota gratis (`cuota_gratis_alcanzada`) y escribiendo por WhatsApp (`contacto_clic`) para pedir más volumen.

---

## Fase 2: Monetización, Volumen y Columnas Configurables *(PENDIENTE)*
- **Privacidad empresarial:** Migrar la API de Gemini a Paid Tier (entorno privado sin entrenamiento de datos y sin límites `429`) + Upstash Redis para control real de cuotas.
- **Excel a la medida del contador:**
  - Plantillas prearmadas por autoridad fiscal (ej. Anexo de Compras DGI Nicaragua, Hacienda CR, SAR Honduras).
  - Editor simple para activar/desactivar y reordenar columnas y guardar la plantilla del despacho.
- **Modelos de cobro a validar:**
  1. **Plan Mensual / Paquetes de facturas** (el servicio incluye la IA).
  2. **Licencia Pago Único + BYOK** (el contador conecta su propia API Key y no paga mensualidad).

---

## Fase 3: Tablero Administrativo para Despachos Contables *(PENDIENTE)*
- **El problema que resuelve:** Contadores independientes que llevan de 5 a 30 PYMEs y quieren controlar sus clientes desde cualquier lugar (PC o celular) sin perder datos ni exponer información confidencial.
- **Módulos:**
  - **Acceso privado en la nube:** Login + base de datos aislada (Supabase Auth + PostgreSQL con RLS, o **instancia privada "llave en mano"** en la propia cuenta del despacho para máxima confidencialidad).
  - **Cartera de clientes (empresas):** Ficha básica de cada cliente (RUC/NIT, régimen, fechas clave).
  - **Semáforo mensual de obligaciones:** Estado por cliente de recepción de facturas, DGI, INSS y Alcaldía (*Pendiente / En proceso / Presentado / Pagado*) con alertas de vencimiento.
  - **Integración directa con Fase 1:** Los lotes de facturas procesados se guardan organizados por cliente y mes.

---

## Fase 4: Automatización Completa del Despacho *(A FUTURO)*
- **Nómina masiva multi-empresa:** Subir Excel de empleados por cliente ➔ cálculo determinista de INSS, IR, aguinaldo y liquidaciones ➔ descarga de planilla Excel + colillas en PDF (reutilizando lógica probada).
- **Buzón por Telegram (opcional):** El cliente del contador manda fotos de sus facturas por Telegram durante el mes y caen pre-clasificadas al mes correspondiente del tablero.
