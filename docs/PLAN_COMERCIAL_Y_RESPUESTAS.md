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

## 3. Cómo activar a un cliente de pago en 3 minutos (sin tocar código)

El sistema ya incluye soporte para **`CLIENT_PINS`**. Cuando un cliente te confirme el pago:

1. **Pasa tu API de Gemini a Paid Tier** (solo la primera vez):
   - Entra a [Google AI Studio](https://aistudio.google.com/), vincula una tarjeta de facturación en Google Cloud Billing para tu proyecto.
   - Con esto desaparecen los límites estrictos de RPM (`429`) y los datos quedan cubiertos por los términos de servicios pagados (sin uso para entrenamiento).
2. **Agrega el código del cliente en Vercel (toma 2 minutos incluso desde el celular):**
   - Entra a tu proyecto en Vercel → **Settings** → **Environment Variables**.
   - Crea o edita la variable `CLIENT_PINS` agregando un código único para ese despacho (separados por coma si tienes varios), por ejemplo:
     ```text
     CLIENT_PINS=LOPEZ2026,CONTABLECR
     ```
   - Haz clic en **Redeploy** en el último deployment de Vercel.
3. **Envía el acceso al cliente por WhatsApp:**
   > *"¡Listo! Ya quedó activado tu acceso privado. Entra al enlace, haz clic en **Acceso despacho** arriba a la derecha e ingresa tu código: `LOPEZ2026`. Con eso se desbloquea el límite diario."*

---

## 4. Qué hacer si te piden algo extra (personalización)
- *"¿Pueden poner las columnas en otro orden para mi sistema contable?"*
  → *"Sí, para planes de despacho podemos adaptar el formato de exportación. Te lo cotizo aparte como ajuste único o dentro del plan anual."*
- *"¿Puedo subir un solo PDF que trae 30 facturas pegadas?"*
  → *"Actualmente procesa 1 factura por archivo/PDF (de 1 o 2 páginas). Si necesitan dividir PDFs multipágina automáticamente, lo podemos habilitar para su despacho."*

---

## 5. Checklist antes de empezar a promocionar en redes
- [ ] `GEMINI_API_KEY` configurada en Vercel.
- [ ] `VITE_WHATSAPP_NUMBER` configurada en Vercel con tu número real (sin `+`, ej. `50588888888`).
- [ ] Probar 1 factura en producción en tu dominio `.vercel.app` (foto + PDF).
- [ ] Grabar un video de 30–40 segundos subiendo 3 facturas reales y descargando el Excel cuadrado para compartirlo en grupos de contadores.
