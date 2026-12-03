# Facturas a Excel (Multi-País LatAm)

Herramienta web para contadores y pequeños negocios de Latinoamérica que convierte fotos y PDFs de facturas de compras en un archivo **Excel (`.xlsx`) limpio, validado matemáticamente y listo para contabilidad**.

## Principios del MVP
- **Sin almacenamiento propio:** Las imágenes y PDFs se procesan en memoria y se descartan al instante (`store: false`, sin base de datos ni login obligatorio). En la prueba gratuita se procesan mediante la API pública de Google Gemini (recomendado para pruebas); los planes privados usan API pagada/empresarial sin entrenamiento.
- **Revisión asistida (Human-in-the-Loop):** La IA extrae los datos estructurados; el validador determinista (`src/lib/validadorFactura.ts`) verifica la matemática y muestra un semáforo (🟢 `OK` / 🟡 `REVISAR`) junto a la foto original con zoom.
- **Excel con fórmulas vivas:** Exportación 100% en el navegador con `xlsx` (SheetJS), incluyendo fórmulas `=SUM(...)` y desglose por moneda `=SUMIF(...)`.

---

## Guía rápida en 3 pasos

### Paso 1: Obtén tu `GEMINI_API_KEY` gratis en Google AI Studio
1. Entra a [Google AI Studio — API Keys](https://aistudio.google.com/apikey) con tu cuenta de Google.
2. Haz clic en **Create API key** y copia la clave generada.
3. En la raíz de este proyecto, crea tu archivo `.env` a partir del ejemplo:
   ```bash
   cp .env.example .env
   ```
   y pega tu clave en `GEMINI_API_KEY=...`.

### Paso 2: Prueba en local con fotos reales
1. Instala dependencias y ejecuta el servidor de desarrollo:
   ```bash
   npm install
   npm run dev
   ```
2. Abre `http://localhost:5173`.
3. Selecciona tu perfil fiscal (o deja **Automático**), arrastra de 1 a 5 fotos/PDFs de facturas reales, revisa cada fila junto a su comprobante original y descarga el `.xlsx`.
4. Para correr las pruebas unitarias del validador y exportador Excel:
   ```bash
   npm test
   ```

### Paso 3: Despliega gratis en Vercel
1. Sube este proyecto a un repositorio en GitHub (verifica que `.env` esté ignorado por `.gitignore`).
2. Entra a [vercel.com](https://vercel.com), haz clic en **Add New → Project** e importa tu repositorio.
3. En **Environment Variables**, agrega `GEMINI_API_KEY` con tu clave de Google AI Studio y haz clic en **Deploy**.
   - Vercel detectará automáticamente Vite para el frontend y `api/leer-factura.ts` como Serverless Function.
