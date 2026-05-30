# Guía de la App Móvil V2: Escáner de Capturas, Onboarding y Widget - NachoApp

¡Tu aplicación NachoApp ha sido actualizada con éxito a la **Versión 2 (V2)**! Eliminamos por completo la compleja y molesta integración con la API de Gmail/OAuth, reemplazándola por un sistema mucho más ágil y moderno de **Escaneo de Capturas de Pantalla por Inteligencia Artificial (Gemini Vision)** y un **Widget de escritorio inteligente** que cambia según la hora.

El código ya está sincronizado, probado y subido a tu repositorio de GitHub.

---

## 📲 Cómo Instalar la App en tu Celular

Hemos dejado el archivo compilado listo para usar en la raíz de tu proyecto como **`NachoApp.apk`**.

1. **Transfiere el APK a tu celular**:
   Pásate el archivo `NachoApp.apk` por cable USB, súbelo a Google Drive y descárgalo, o envíatelo por WhatsApp Web.
2. **Instala la aplicación**:
   Abre el archivo desde el celular e instálalo (si Android te advierte sobre "Fuentes desconocidas", dale en *Instalar de todas formas*).
3. **Configuración Inicial (Onboarding)**:
   Al abrir la app por primera vez, verás una pantalla de bienvenida donde debes registrar:
   * Tu dinero disponible actual (billeteras/cuenta corriente).
   * Tu dinero ahorrado total.
   * Tu peso actual en kg.
   
   ¡Esto configurará tus balances iniciales y desbloqueará el panel completo!

---

## 📸 Cómo Registrar Gastos con Capturas de Pantalla (OCR / IA)

Para registrar un gasto de Mercado Pago (o cualquier otra app bancaria):

1. Toma una captura de pantalla (screenshot) del comprobante de pago en tu celular.
2. Abre NachoApp, ve a **Finanzas** y presiona en la zona de **Escáner de Boletas** (puedes subir la imagen directamente).
3. **Escaneo con IA**: Verás una animación láser que indica que Gemini Vision está leyendo la imagen en segundo plano.
4. **Confirmación**: La IA extraerá automáticamente el monto, comercio, fecha y categoría. Si el comercio es confuso, te preguntará amigablemente: *"Nacho, ¿a qué categoría corresponde este gasto?"* con botones rápidos para clasificarlo con un solo toque.
5. Al confirmar, tu saldo disponible se actualizará automáticamente tanto en la app como en el Widget del celular.

---

## 🌅 Widget Inteligente y Dinámico

El widget de escritorio en tu celular cambiará su diseño, textos y saludos automáticamente a lo largo del día:

* **Mañana (06:00 - 12:00) 🌅**: Te saluda con un *"¡Buenos días, Nacho!"*, te muestra tu **Saldo Disponible** actual y tu **Último Peso** registrado para motivar tu día.
* **Tarde (12:00 - 20:00) ⚡**: Te saluda con un *"¡Buenas tardes!"*, muestra tu **Dinero Ahorrado** total y el **Saldo Disponible** restante.
* **Noche (20:00 - 06:00) 🌙**: Cambia a modo recordatorio de cierre diario con un diseño llamativo: *"¡Check financiero! - Sube tu pantallazo de hoy"* para que no olvides registrar tus compras del día.

---

## 🛠️ Cómo Compilar y Actualizar el APK (Desarrolladores)

Si en el futuro deseas realizar modificaciones en la interfaz web (React) y recompilar el APK tú mismo:

1. **Compila y Sincroniza la Web**:
   En la consola dentro de la carpeta `/frontend` ejecuta:
   ```bash
   npm run build
   npx cap sync
   ```
2. **Compila el APK desde Consola (PowerShell)**:
   En la carpeta `/frontend/android` ejecuta el comando apuntando al JDK de Android Studio:
   ```powershell
   $env:JAVA_HOME = 'C:\Program Files\Android\Android Studio\jbr'
   .\gradlew assembleDebug
   ```
   Tu APK actualizado se generará en:
   `frontend/android/app/build/outputs/apk/debug/app-debug.apk`
