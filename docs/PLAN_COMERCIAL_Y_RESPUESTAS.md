# Plan Comercial y Guía de Respuestas (Para No Improvisar)

Este documento es tu guía operativa cuando un contador o despacho te escriba por WhatsApp interesado en usar **Facturas a Excel** de forma seria.

---

## 1. Qué responder en WhatsApp si alguien escribe en horario laboral

### Si estás ocupado en tu trabajo (respuesta de 10 segundos desde el celular):
> *"¡Hola! Qué gusto saludarte. Ahorita estoy en una reunión de trabajo, pero hoy por la tarde/noche te escribo con calma para ver cuántas facturas procesan al mes y activarles su acceso privado."*

### Cuando ya puedes atenderlo (las 3 preguntas clave):
> *"¡Excelente! Estamos habilitando accesos privados para despachos contables con tarifa de fundador. Para prepararte el acceso a la medida, cuéntame 3 cosas:*
> *1. ¿Cuántas facturas de compras procesan al mes aproximadamente?*
> *2. ¿Las reciben en foto, PDF o ambos?*
> *3. ¿Las columnas actuales del Excel te funcionan bien o necesitas un orden específico para tu sistema contable (Odoo, QuickBooks, Monica, etc.)?"*

---

## 2. Qué plan ofrecer (Simple, sin complicarse)

No ofrezcas 4 planes distintos. Empieza con **1 solo plan piloto**:

- **Plan Despacho (Tarifa Fundador):** **\$15 a \$25 USD / mes** (o equivalente en moneda local)
  - Incluye: **hasta 300 – 500 facturas al mes** en un enlace privado sin límite de 5/día.
  - Procesamiento en entorno privado de API pagada (Google no usa los datos para entrenar ni mejorar modelos públicos).
- **Tu costo real aproximado:**
  - En Google AI Studio **Paid Tier (Pay-as-you-go)**, procesar 500 facturas de 1 página cuesta desde centavos hasta pocos dólares al mes (sin mínimo mensual: si un mes no se usa, pagas \$0).
- **Forma de cobro inicial:** Transferencia bancaria local, depósito o PayPal. No necesitas pasarela automática para tus primeros 5 a 10 clientes.

---

## 3. Cómo activar (y desactivar) a un cliente de pago en 3 minutos

**Importante:** No tienes que crear una página web nueva por cliente. Todos entran a **tu misma web**, pero el cliente que paga recibe un **código privado (PIN)** que le quita el límite de 5 facturas al día.

### Paso a paso cuando un cliente te paga:
1. **Activa el plan de pago en Google AI Studio (solo se hace una sola vez):**
   - Entra a [Google AI Studio](https://aistudio.google.com/) → sección de facturación (*Billing*) y vincula tu tarjeta.
   - A partir de ahí desaparecen los bloqueos `429` y Google trata tus peticiones como servicio pagado privado.
2. **Crea el código del cliente en Vercel (2 minutos, incluso desde el celular):**
   - Entra a tu proyecto en Vercel → pestaña **Settings** → **Environment Variables**.
   - Busca o crea la variable llamada `CLIENT_PINS`.
   - Escribe el código que inventes para ese cliente. Si tienes varios clientes, sepáralos con coma sin espacios:
     ```text
     CLIENT_PINS=LOPEZ2026,CONTABLECR,ESTUDIOMX
     ```
   - Guarda el cambio, ve a la pestaña **Deployments**, abre el menú `...` del último despliegue y haz clic en **Redeploy** (espera ~1 minuto a que termine).
3. **Mándale su código por WhatsApp:**
   > *"¡Listo! Ya quedó activado tu Plan Despacho. Entra a la página, haz clic arriba a la derecha en **Acceso despacho** e ingresa tu código: `LOPEZ2026`. Con eso queda desbloqueado el límite de 5 facturas diarias."*
4. **Si el cliente deja de pagar al mes siguiente:**
   - Solo borras su código de `CLIENT_PINS` en Vercel y le das **Redeploy**. Al instante vuelve al límite gratuito de 5 facturas/día.

---

## 4. Dudas frecuentes de contadores (y cómo responder)

- **"¿Puedo subir varios PDFs o fotos a la vez?"**
  - **SÍ.** Si tiene 20 archivos sueltos (`factura1.pdf`, `factura2.pdf`, `foto3.jpg`...), los selecciona todos juntos, los arrastra a la web y el Excel sale con las 20 filas.
- **"¿Y si escaneé 30 facturas juntas dentro de UN SOLO archivo PDF de 30 páginas?"**
  - Hoy la herramienta lee **1 factura por archivo** (ya sea de 1 o 2 páginas).
  - **Respuesta sugerida:** *"Actualmente procesa 1 factura por cada archivo PDF o foto (puedes subir muchos archivos a la vez). Si en tu despacho suelen escanear 30 facturas pegadas en un solo PDF, podemos agregar el separador automático para su plan."*
- **"¿Pueden cambiar el orden de las columnas del Excel para mi sistema contable?"**
  - **Respuesta sugerida:** *"Sí, para planes de despacho podemos adaptar el orden de las columnas a tu sistema (Odoo, QuickBooks, Monica, etc.). Te lo cotizamos como un ajuste único o incluido en el plan anual."*

---

## 5. Checklist práctico antes de publicar en redes

Haz estos 5 pasos en orden **antes** de grabar y compartir el video:

1. **Subir el código a GitHub** (tu archivo `.env` no se sube porque está protegido en `.gitignore`).
2. **Crear el proyecto en Vercel:** conectar ese repositorio de GitHub.
3. **Configurar las 2 variables obligatorias en Vercel** (*Settings → Environment Variables*):
   - `GEMINI_API_KEY` = tu clave de Google AI Studio.
   - `VITE_WHATSAPP_NUMBER` = tu número real de WhatsApp con código de país y sin `+` (ej. `50588888888`).
4. **Hacer una prueba real en tu enlace público (`.vercel.app`):**
   - Sube 1 foto y 1 PDF real.
   - Descarga el Excel y ábrelo para comprobar que cuadra.
   - Haz clic en el botón de WhatsApp (y prueba el QR desde tu celular) para confirmar que el mensaje llega a tu número correcto.
5. **Grabar 1 o 2 videos cortos (30–45 segundos):**
   - Muestra el antes y después: arrastrar 3 o 4 facturas → ver cómo atrapa un descuadre en amarillo → corregir al lado de la foto → descargar el Excel ya sumado con fórmulas.
   - Publicarlo en grupos de contadores, Facebook, LinkedIn o TikTok con el enlace de tu web.
