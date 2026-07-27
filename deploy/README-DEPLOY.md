# ☁️ Phypi - Guia de Despliegue en AWS Amplify

> Despliega la demo de Phypi en AWS Free Tier usando Amplify Hosting.
> Incluye mecanismo para **apagar** y **reactivar** la demo bajo demanda,
> garantizando $0 de costo cuando no esta en uso.

---

## 📋 Tabla de Contenidos

- [Arquitectura](#-arquitectura)
- [Requisitos](#-requisitos)
- [Primer Despliegue](#-primer-despliegue)
- [Flujo de Trabajo Diario](#-flujo-de-trabajo-diario)
- [Control de Costos](#-control-de-costos)
- [Scripts Disponibles](#-scripts-disponibles)
- [Costos Estimados](#-costos-estimados)
- [Troubleshooting](#-troubleshooting)
- [Politica IAM Minima](#-politica-iam-minima)

---

## 🏗️ Arquitectura

```
┌───────────────┐      ┌─────────────────────────┐      ┌──────────────┐
│  Build Local  │      │   AWS Amplify Hosting    │      │   Internet   │
│  (Vite+TS)   │─────▶│  • CDN Global            │─────▶│   Usuarios   │
│  → dist/     │ ZIP  │  • HTTPS automatico      │      │              │
└───────────────┘      │  • URL *.amplifyapp.com  │      └──────────────┘
                       └─────────────────────────┘
```

**Tipo de deploy:** Manual (sin conexion a Git)
- Se sube un ZIP del build localmente
- No requiere configurar webhooks ni CI/CD
- Control total sobre cuando se activa/desactiva

---

## 📦 Requisitos

### Software local

| Herramienta | Version minima | Verificar con |
|-------------|---------------|---------------|
| Node.js | 18+ | `node --version` |
| npm | 9+ | `npm --version` |
| AWS CLI | v2 | `aws --version` |
| jq | 1.6+ | `jq --version` |
| zip | cualquiera | `zip --version` |
| curl | cualquiera | `curl --version` |

### Instalacion rapida de dependencias

```bash
# macOS
brew install awscli jq zip

# Ubuntu/Debian
sudo apt update && sudo apt install -y awscli jq zip curl

# Windows (con Chocolatey)
choco install awscli jq zip curl
```

### Cuenta AWS

1. Crear cuenta en [aws.amazon.com](https://aws.amazon.com/) (Free Tier activo 12 meses)
2. Crear usuario IAM con permisos de Amplify (ver [Politica IAM](#-politica-iam-minima))
3. Configurar credenciales:

```bash
aws configure
# AWS Access Key ID: [tu-access-key]
# AWS Secret Access Key: [tu-secret-key]
# Default region name: us-east-1
# Default output format: json
```

---

## 🚀 Primer Despliegue

```bash
# 1. Dar permisos de ejecucion a los scripts
chmod +x deploy/*.sh

# 2. Ejecutar deploy inicial
./deploy/deploy.sh
```

El script:
- Compila el proyecto (`npm run build`)
- Crea una app en AWS Amplify
- Configura un branch de produccion
- Sube y despliega los archivos
- Muestra la URL publica

**Resultado:** URL tipo `https://main.dXXXXXXXXXX.amplifyapp.com`

---

## 🔄 Flujo de Trabajo Diario

### Escenario: "Me piden ver la demo"

```bash
# 1. Activar la demo (si esta apagada)
./deploy/activate.sh

# 2. Compartir la URL que muestra el script

# 3. Cuando terminen de verla, apagar
./deploy/teardown.sh
```

### Escenario: "Hice cambios al codigo"

```bash
# Si la demo esta activa, solo actualizar:
./deploy/update.sh

# Si la demo esta apagada, activar con los cambios nuevos:
./deploy/activate.sh
```

### Escenario: "Quiero apagar todo por seguridad"

```bash
./deploy/teardown.sh
# Escribir 'apagar' cuando pida confirmacion
```

---

## 💰 Control de Costos

### Principio clave

> **App eliminada = $0 de costo. Sin excepciones.**

AWS Amplify cobra por almacenamiento y requests servidos. Si no hay app, no hay cobro.

### Ciclo de encendido/apagado

```
ACTIVA (sirviendo demo)          APAGADA (sin costos)
┌─────────────────────┐          ┌──────────────────────┐
│  App en Amplify     │──────────▶│  App eliminada       │
│  URL funcional      │ teardown  │  URL offline         │
│  Costo: ~$0*       │           │  Costo: $0.00        │
│                     │◀──────────│                      │
│                     │ activate  │  Config guardada     │
└─────────────────────┘          │  localmente          │
                                 └──────────────────────┘
```

*En Free Tier con trafico de demo (< 100 visitas), el costo es efectivamente $0.

### Que pasa al apagar (teardown)

| Recurso | Accion | Recuperable |
|---------|--------|:-----------:|
| App Amplify | Eliminada | Si (activate.sh la recrea) |
| URL publica | Deja de funcionar | Si (nueva URL al reactivar) |
| CDN/Certificado SSL | Eliminados | Si (se regeneran) |
| Codigo fuente local | Intacto | ✅ |
| Configuracion | Guardada como `.inactive` | ✅ |

### Que pasa al reactivar (activate)

- Se crea una **nueva app** en Amplify
- Se genera una **nueva URL** (cambia el subdominio)
- Se sube el build mas reciente
- Tarda 1-3 minutos en estar disponible

> ⚠️ **La URL cambia cada vez que reactivas.** Si necesitas URL fija,
> considera usar un dominio propio (costo adicional).

---

## 📜 Scripts Disponibles

### `deploy.sh` - Primer despliegue

```bash
./deploy/deploy.sh
```

Crea todo desde cero. Solo necesitas ejecutarlo **una vez**.

| Variable de entorno | Default | Descripcion |
|--------------------:|---------|-------------|
| `PHYPI_APP_NAME` | PhypiDemo | Nombre de la app en Amplify |
| `PHYPI_BRANCH` | main | Nombre del branch |
| `AWS_REGION` | us-east-1 | Region de AWS |

### `update.sh` - Actualizar demo activa

```bash
./deploy/update.sh              # Build + deploy
./deploy/update.sh --skip-build # Solo deploy (usa dist/ existente)
```

Rapido. No recrea la app, solo sube archivos nuevos.

### `teardown.sh` - Apagar demo

```bash
./deploy/teardown.sh
```

Elimina la app de Amplify. Requiere confirmacion escribiendo `apagar`.

### `activate.sh` - Reactivar demo

```bash
./deploy/activate.sh              # Build + deploy
./deploy/activate.sh --skip-build # Usa build existente
```

Recrea la app y despliega. Genera nueva URL.

---

## 💵 Costos Estimados

### Con Free Tier activo (primeros 12 meses)

| Uso | Almacenamiento | Build (min) | Transfer | Costo |
|-----|:-:|:-:|:-:|:-:|
| Demo siempre activa | 5 MB de 5 GB | 0 (manual) | ~1 GB de 15 GB | **$0.00** |
| Demo bajo demanda | 5 MB | 0 | < 100 MB | **$0.00** |

### Sin Free Tier (despues de 12 meses)

| Concepto | Precio | Tu uso estimado | Costo/mes |
|----------|--------|:---------------:|:---------:|
| Almacenamiento | $0.023/GB | 5 MB | $0.00 |
| Serving | $0.15/GB | 0.1 GB | $0.015 |
| Build minutes | $0.01/min | 0 (manual) | $0.00 |
| **Total activa** | | | **~$0.02/mes** |
| **Total apagada** | | | **$0.00** |

> Conclusion: Incluso despues de Free Tier, el costo es despreciable
> para una demo con trafico bajo. Pero si quieres $0 garantizado, usa teardown.

---

## 🔧 Troubleshooting

### Error: "App not found"

```
La app fue eliminada (teardown). Ejecuta:
./deploy/activate.sh
```

### Error: "AccessDenied" al crear app

```
Tu usuario IAM no tiene permisos de Amplify.
Agrega la politica AmplifyFullAccess o la politica custom de abajo.
```

### La URL muestra "Access Denied" o pagina en blanco

```
Espera 2-3 minutos. Amplify tarda en propagar el primer deploy.
Si persiste, ejecuta:
./deploy/update.sh
```

### Error: "zip: command not found"

```bash
# macOS
brew install zip

# Linux
sudo apt install zip
```

### Error en el build (TypeScript)

```bash
# Verificar que el build funciona localmente
npm run build

# Si hay errores de TypeScript, corregirlos antes de deploy
```

### Quiero una URL fija (dominio propio)

```bash
# Agregar dominio custom despues del deploy:
aws amplify create-domain-association \
    --app-id <APP_ID> \
    --domain-name tu-dominio.com \
    --sub-domain-settings prefix=www,branchName=main
```
> Nota: Esto requiere un dominio registrado (~$12/anio en Route 53).

---

## 🔐 Politica IAM Minima

Crea una politica custom para el usuario que ejecutara los scripts:

```json
{
    "Version": "2012-10-17",
    "Statement": [
        {
            "Sid": "AmplifyHostingFullAccess",
            "Effect": "Allow",
            "Action": [
                "amplify:CreateApp",
                "amplify:DeleteApp",
                "amplify:GetApp",
                "amplify:ListApps",
                "amplify:CreateBranch",
                "amplify:DeleteBranch",
                "amplify:GetBranch",
                "amplify:CreateDeployment",
                "amplify:StartDeployment",
                "amplify:GetJob",
                "amplify:ListJobs"
            ],
            "Resource": "*"
        },
        {
            "Sid": "STSIdentity",
            "Effect": "Allow",
            "Action": "sts:GetCallerIdentity",
            "Resource": "*"
        }
    ]
}
```

### Crear el usuario paso a paso

1. Ir a **IAM** → **Users** → **Create User**
2. Nombre: `phypi-deployer`
3. Adjuntar politica: Crear la politica custom de arriba
4. Crear Access Key (CLI access)
5. Guardar las credenciales de forma segura
6. Ejecutar `aws configure` con esas credenciales

---

## 📂 Archivos Generados

```
deploy/
├── deploy.sh              → Primer despliegue (setup completo)
├── update.sh              → Actualizar demo activa
├── teardown.sh            → Apagar demo (eliminar costos)
├── activate.sh            → Reactivar demo apagada
├── README-DEPLOY.md       → Esta documentacion
├── .deploy-config         → [generado] Config activa (no commitear)
└── .deploy-config.inactive → [generado] Config tras teardown
```

> **Importante:** No subas `.deploy-config` a Git (contiene IDs de AWS).
> Ya esta incluido en `.gitignore`.

---

## 🎯 Resumen Rapido

| Quiero... | Comando |
|-----------|---------|
| Desplegar por primera vez | `./deploy/deploy.sh` |
| Actualizar con cambios | `./deploy/update.sh` |
| Apagar para no gastar | `./deploy/teardown.sh` |
| Reactivar para una demo | `./deploy/activate.sh` |
| Ver la URL actual | `cat deploy/.deploy-config` |

---

*Documentacion generada para el proyecto Phypi - Bootcamp Codigo Facilito*
