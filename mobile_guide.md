# Guía de Instalación: App Móvil (APK) y Widget de Escritorio - NachoApp

¡Tu aplicación NachoApp ha sido empaquetada como una app nativa para Android (APK) y cuenta con un Widget de escritorio totalmente funcional! El código ya está sincronizado y subido a tu repositorio de GitHub.

---

## 📲 Cómo Instalar la App en tu Celular

Hemos dejado el archivo compilado listo para usar en la raíz de tu proyecto como **`NachoApp.apk`**.

1. **Transfiere el APK a tu celular**:
   Puedes pasártelo por cable USB, subirlo a tu Google Drive y descargarlo en el celular, o enviártelo por WhatsApp Web / correo.
2. **Instala el APK**:
   Abre el archivo desde el explorador de archivos de tu celular e instálalo.
   * *Nota: Como es una app de desarrollo compilada por nosotros mismos, Android podría mostrarte una alerta de "Fuentes desconocidas". Solo dale en **Instalar de todas formas**.*
3. **¡Listo!**:
   La app se abrirá en pantalla completa y cargará automáticamente todos tus datos sincronizados en tiempo real desde la base de datos de la nube (Render).

---

## 🖼️ Cómo Agregar el Widget a tu Pantalla de Inicio

El widget nativo te permite ver tu último peso registrado y el progreso de tus metas financieras directamente en el escritorio del celular, sin necesidad de abrir la app.

1. Ve a la pantalla de inicio de tu celular (donde están tus apps).
2. Mantén presionado un espacio vacío y selecciona **Widgets** (o Widgets de pantalla).
3. Busca **NachoApp** en la lista y presiona sobre él.
4. Arrastra el widget a la pantalla donde quieras colocarlo.
5. **Sincronizar**: El widget cargará de inmediato la información de la nube. Puedes presionar el botón **Sync** en cualquier momento dentro del widget para refrescar y traer los datos más recientes de tu base de datos de Render al instante.

---

## 🛠️ Cómo Compilar y Actualizar el APK (Desarrolladores)

Si haces cambios en el diseño web (frontend React) y quieres generar una nueva versión del APK:

1. **Compila y Sincroniza la Web**:
   Abre la consola en la carpeta `frontend` y ejecuta:
   ```bash
   npm run build
   npx cap sync
   ```
   Esto compila la interfaz React moderna y copia todos los archivos estáticos en la carpeta de Android de forma automática.

2. **Compilar el APK desde Consola (PowerShell)**:
   Dado que compilar apps de Android requiere una versión de Java moderna (JDK 11+), puedes ejecutar el compilador usando la versión de Java que viene integrada en tu Android Studio:
   ```powershell
   $env:JAVA_HOME = 'C:\Program Files\Android\Android Studio\jbr'
   .\gradlew assembleDebug
   ```
   *Nota: Ejecuta esto en la carpeta `frontend/android`.*
   Al terminar, tu APK actualizado se generará en:
   `frontend/android/app/build/outputs/apk/debug/app-debug.apk`

3. **Compilar desde la interfaz de Android Studio**:
   * Abre Android Studio.
   * Selecciona **Open** y abre la carpeta `frontend/android`.
   * En el menú superior ve a **Build** -> **Build Bundle(s) / APK(s)** -> **Build APK(s)**.
   * ¡Listo! Android Studio compilará el archivo y te mostrará un globo para ubicar el archivo `app-debug.apk`.
