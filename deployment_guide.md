# Guía de Despliegue Gratuito - NachoApp

Para que puedas usar tu aplicación en cualquier parte (desde tu celular, tablet o cualquier computadora) de forma gratuita, te recomiendo la siguiente combinación estándar de la industria:
1.  **Frontend (React)**: Desplegado en **Vercel** (Gratis, rápido y con HTTPS automático).
2.  **Backend (Node.js/Express)**: Desplegado en **Render** (Servicio web gratuito para Node.js).

Sigue estos sencillos pasos para publicar tu aplicación en la nube en unos minutos.

---

## Paso 1: Subir tu Código a GitHub
Ambos servicios de hosting (Vercel y Render) se conectan directamente a tu cuenta de GitHub para compilar la aplicación.

1.  Crea un repositorio en tu cuenta de GitHub (ej: `nachoapp`).
2.  Inicializa git en la carpeta raíz (`appNacho`) y sube tu código:
    ```bash
    git init
    git add .
    git commit -m "Inicializar NachoApp"
    git branch -M main
    git remote add origin https://github.com/TU_USUARIO/nachoapp.git
    git push -u origin main
    ```

---

## Paso 2: Desplegar el Backend en Render (Gratis)
Render ofrece alojamiento gratuito para servicios web de Node.js.

1.  Crea una cuenta gratuita en **[Render.com](https://render.com/)** (puedes iniciar sesión con tu cuenta de GitHub).
2.  En el panel, haz clic en **New +** y selecciona **Web Service**.
3.  Conecta tu repositorio de GitHub `nachoapp`.
4.  Configura las siguientes opciones en el formulario:
    *   **Name**: `nachoapp-backend`
    *   **Language**: `Node`
    *   **Root Directory**: `backend` *(¡Importante! Esto le dice a Render que la carpeta del backend está ahí)*.
    *   **Build Command**: `npm install`
    *   **Start Command**: `node index.js`
    *   **Instance Type**: `Free`
5.  Despliega hacia abajo y haz clic en **Advanced**, luego en **Add Environment Variable** para definir:
    *   `GEMINI_API_KEY`: `tu_clave_de_gemini`
6.  Haz clic en **Create Web Service**. 
7.  *Espera unos minutos a que compile.* Al finalizar, Render te dará una URL pública arriba a la izquierda (ej: `https://nachoapp-backend.onrender.com`). **Copia esa URL.**

> [!NOTE]
> **Sobre la persistencia en el plan gratuito de Render:**
> Los servidores gratuitos de Render se reinician periódicamente. Para evitar que tus pesos registrados o metas se borren en cada reinicio, puedes usar el servicio de **Persistent Disk** en Render ($1 USD al mes) para montar la carpeta de la base de datos y fotos, o usar bases de datos gratuitas en la nube como MongoDB Atlas. Para uso personal, la opción local en tu PC o el disco de Render son excelentes opciones.

---

## Paso 3: Desplegar el Frontend en Vercel (Gratis)
Vercel es el mejor host gratuito para aplicaciones de React/Vite.

1.  Crea una cuenta en **[Vercel.com](https://vercel.com/)** (inicia sesión con GitHub).
2.  Haz clic en **Add New** -> **Project**.
3.  Selecciona tu repositorio `nachoapp` y haz clic en **Import**.
4.  Configura los siguientes parámetros en la pantalla de configuración:
    *   **Framework Preset**: Selecciona `Vite` (se detectará automáticamente).
    *   **Root Directory**: Haz clic en *Edit* y selecciona la carpeta **`frontend`** *(¡Crucial para compilar solo el cliente React!)*.
5.  Despliega la pestaña **Environment Variables** (Variables de Entorno) y agrega:
    *   **Key**: `VITE_API_URL`
    *   **Value**: *La URL de tu backend en Render que copiaste en el Paso 2* (ej: `https://nachoapp-backend.onrender.com`).
6.  Haz clic en **Deploy**.
7.  ¡Listo! En menos de 1 minuto, Vercel te dará una URL pública súper estética (ej: `https://nachoapp.vercel.app`) donde podrás entrar y usar tu app desde cualquier dispositivo.
