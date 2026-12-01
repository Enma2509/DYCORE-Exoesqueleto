# Publicar DYCORE en GitHub y generar el QR

## 1. Crear repositorio

1. Entra en https://github.com/new con la cuenta que administrará el proyecto.
2. Nombre sugerido: `DYCORE-Exoesqueleto` (es **solo una sugerencia**, no es un repositorio existente).
3. Selecciona **Public** si el QR debe ser accesible a cualquier persona, sin iniciar sesión.
4. Crea el repositorio **sin** generar README, .gitignore ni licencia en GitHub; este paquete ya incluye los dos primeros.

## 2. Subir exactamente esta carpeta

Abre Terminal o Git Bash en la raíz de esta carpeta y ejecuta, reemplazando `TU_USUARIO` y `TU_REPOSITORIO` por los valores reales:

```bash
git init
git branch -M main
git add .
git commit -m "Publicar proyecto académico DYCORE"
git remote add origin https://github.com/TU_USUARIO/TU_REPOSITORIO.git
git push -u origin main
```

> Antes de ejecutar revisa `git status` y los datos públicos que serán compartidos. Puedes utilizar GitHub Desktop para subir la carpeta si no quieres usar comandos.

## 3. Verificar

En GitHub comprueba que se ven `android/`, `firmware/`, `README.md`, `LEEME.md`, `Dycore.apk` y `presentacion/`. La acción *Compilar APK* debe aparecer en la pestaña Actions.

## 4. Código QR

Copia la URL de la página principal **real** del repositorio (`https://github.com/<usuario>/<repo>`). Genera un QR desde esa URL (ejemplo: con la opción *Crear código QR* del navegador, si está disponible). Prueba el QR con otro teléfono y una ventana de incógnito para asegurarte de que abre el repositorio.

No imprimas un QR que apunte a una página inexistente o a un repositorio privado si el profesor necesita acceder sin autorización.
