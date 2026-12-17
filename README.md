# Ocaso Seguridad (React Native + Expo)

App para tablet/celular del personal de seguridad. Consume el API `APIOcaso` → `api/seguridad-palco`.

- Servidor por defecto: `http://201.174.154.242:9099` (se puede cambiar en la app: **Ajustes ⚙️ → Servidor API**).
- Expo SDK 58 · React Native 0.88 · Expo Router.

## Módulos

| Módulo | Estado |
| --- | --- |
| Registro de visitantes | ✅ Listo |
| Paquetería | ⏳ Siguiente (capa API ya creada) |
| Bitácora de empleados | ⏳ (capa API ya creada) |
| Pases de salida | ⏳ (capa API ya creada) |

Todos los endpoints del controlador ya están en `src/api/seguridadPalco.ts`.

## Ejecutar en la tablet

```bash
npm install
```

### Opción A · Tablet conectada por USB (recomendada)
1. En la tablet: activa **Opciones de desarrollador → Depuración USB** y acepta la huella de la PC.
2. Comprueba que la ve: `adb devices`
3. Compila e instala la app de desarrollo:
   ```bash
   npx expo run:android
   ```
   (requiere Android Studio / SDK y JDK 17; la primera vez tarda varios minutos).

### Opción B · Expo Go (rápida, sin compilar)
1. Instala **Expo Go** en la tablet desde Play Store.
2. `npx expo start` y escanea el QR (tablet y PC en la misma red Wi‑Fi).
   Con USB también puedes usar `npx expo start --android`.

> La tablet debe poder llegar a `201.174.154.242:9099`. La app permite tráfico HTTP (`usesCleartextTraffic`).

## Estructura

```
src/
  app/                 Rutas (Expo Router)
    login.tsx          Inicio de turno: guardia + sucursal (+ alta de guardia)
    index.tsx          Panel principal con indicadores y módulos
    ajustes.tsx        URL del API y prueba de conexión
    visitantes/
      index.tsx        "Dentro ahora" (registrar salida) y bitácoras por fecha
      nueva.tsx        Nueva bitácora con varias personas
      [id].tsx         Detalle de bitácora, salida individual o de todo el grupo
  api/                 Cliente HTTP y endpoints de SeguridadPalco
  components/          UI (tarjetas, botones, toasts, confirmaciones)
  context/             Sesión del guardia (AsyncStorage)
  theme/               Colores (azul marino + dorado Ocaso)
```

## Notas sobre el API (verificado contra el servidor el 17/12/2026)
- Las fechas se envían en hora local sin zona (`yyyy-MM-ddTHH:mm:ss`) porque el servidor usa `DateTime.Now`.
- `idGuardia` en `POST visitantes` se envía como **texto** (`"56"`); así lo acepta el API.
- `vehiculo` es **booleano**; la descripción del vehículo (marca/color) se agrega a `observaciones`.
- `tipoRegistro` usa un código de una letra: `V` Visitante, `P` Proveedor, `C` Contratista, `O` Otro (solo `V` está confirmado en datos existentes).
- `guardiaEntrada` se envía con el nombre del guardia.
- ⚠️ `PUT visitantes/personas/{id}/salida` responde 400 "An error occurred while saving the entity changes" tanto con el nombre como con el id del guardia: es un problema del lado del servidor/BD (revisar la columna `GuardiaSalida`/`HoraSalida` de `VisitantesPersonas`).

## Probar rápido
Doble clic en `probar-en-tablet.bat` con la tablet conectada por USB.
