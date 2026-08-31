# ☁️ Estrategia de Despliegue — AWS Free Tier

> Guía paso a paso para desplegar Phy-P1 como aplicación web estática en AWS sin costos recurrentes.

---

## 📋 Resumen

| Aspecto | Detalle |
|---------|---------|
| Tipo de aplicación | Web estática (HTML + JS + Assets) |
| Servicios AWS | S3 + CloudFront |
| Costo mensual objetivo | $0 USD |
| Backend requerido | Ninguno |
| Persistencia | LocalStorage (navegador) |
| Certificado SSL | Incluido con CloudFront |

---

## 🏗️ Arquitectura de Despliegue

```
┌──────────────────┐
│  npm run build   │  ← Build local (Vite + TypeScript)
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│    dist/         │  ← Archivos estáticos generados
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│   Amazon S3      │  ← Almacenamiento de archivos
│   (bucket)       │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│  CloudFront      │  ← CDN + HTTPS + URL pública
│  (distribución)  │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│   Navegador      │  ← El jugador accede al juego
│   del jugador    │
└──────────────────┘
```

---

## 🚀 Paso 1: Build de Producción

Antes de subir a AWS, generar los archivos optimizados:

```bash
npm run build
```

Esto genera la carpeta `dist/` con:
- `index.html`
- Bundles JavaScript minificados
- Assets (sprites, audio, mapas)

Verificar que funciona localmente:

```bash
npm run preview
```

---

## 🪣 Paso 2: Crear Bucket S3

### Configuración del bucket

| Parámetro | Valor |
|-----------|-------|
| Nombre | `phy-p1-demo-web` (o el que prefieras) |
| Región | La más cercana a tu audiencia |
| Bloquear acceso público | **Sí** (CloudFront accederá mediante OAC) |
| Versionado | Desactivado |

### Comandos AWS CLI

```bash
# Crear el bucket
aws s3 mb s3://phy-p1-demo-web --region us-east-1

# Subir archivos del build
aws s3 sync dist/ s3://phy-p1-demo-web --delete
```

> **Nota:** No habilitar "Static Website Hosting" directamente en S3. CloudFront se encargará de servir el contenido.

---

## 🌐 Paso 3: Crear Distribución CloudFront

### Configuración

| Parámetro | Valor |
|-----------|-------|
| Origin | Bucket S3 (`phy-p1-demo-web`) |
| Origin Access | Origin Access Control (OAC) |
| Viewer Protocol Policy | Redirect HTTP to HTTPS |
| Default Root Object | `index.html` |
| Compress Objects | Sí |
| Price Class | Use Only North America and Europe (menor costo) |
| Cache Policy | CachingOptimized |

### Error Pages (SPA routing)

| HTTP Error Code | Response Page | Response Code |
|-----------------|---------------|---------------|
| 403 | `/index.html` | 200 |
| 404 | `/index.html` | 200 |

Esto permite que Phaser maneje la navegación interna correctamente.

### Comando CLI

```bash
aws cloudfront create-distribution \
  --origin-domain-name phy-p1-demo-web.s3.us-east-1.amazonaws.com \
  --default-root-object index.html
```

> Después de crear la distribución, copiar el **Distribution Domain Name** (ej: `d1234abcd.cloudfront.net`). Esa es la URL pública del juego.

---

## 🔐 Paso 4: Política de Bucket (OAC)

Configurar el bucket para que solo CloudFront pueda leer los archivos:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "AllowCloudFrontServicePrincipal",
      "Effect": "Allow",
      "Principal": {
        "Service": "cloudfront.amazonaws.com"
      },
      "Action": "s3:GetObject",
      "Resource": "arn:aws:s3:::phy-p1-demo-web/*",
      "Condition": {
        "StringEquals": {
          "AWS:SourceArn": "arn:aws:cloudfront::ACCOUNT_ID:distribution/DISTRIBUTION_ID"
        }
      }
    }
  ]
}
```

Reemplazar `ACCOUNT_ID` y `DISTRIBUTION_ID` con los valores reales.

---

## 🔄 Paso 5: Proceso de Actualización

Cada vez que haya cambios en el juego:

```bash
# 1. Build
npm run build

# 2. Subir archivos al bucket
aws s3 sync dist/ s3://phy-p1-demo-web --delete

# 3. Invalidar caché de CloudFront
aws cloudfront create-invalidation \
  --distribution-id DISTRIBUTION_ID \
  --paths "/*"
```

---

## 🤖 CI/CD (Opcional — GitHub Actions)

Para automatizar el deploy en cada push a `master`:

```yaml
# .github/workflows/deploy.yml
name: Deploy to AWS

on:
  push:
    branches: [master]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - uses: actions/setup-node@v4
        with:
          node-version: 20

      - run: npm ci
      - run: npm run build

      - uses: aws-actions/configure-aws-credentials@v4
        with:
          aws-access-key-id: ${{ secrets.AWS_ACCESS_KEY_ID }}
          aws-secret-access-key: ${{ secrets.AWS_SECRET_ACCESS_KEY }}
          aws-region: us-east-1

      - run: aws s3 sync dist/ s3://phy-p1-demo-web --delete

      - run: |
          aws cloudfront create-invalidation \
            --distribution-id ${{ secrets.CLOUDFRONT_DISTRIBUTION_ID }} \
            --paths "/*"
```

### Secrets necesarios en GitHub

| Secret | Descripción |
|--------|-------------|
| `AWS_ACCESS_KEY_ID` | Clave de acceso del usuario IAM |
| `AWS_SECRET_ACCESS_KEY` | Clave secreta del usuario IAM |
| `CLOUDFRONT_DISTRIBUTION_ID` | ID de la distribución CloudFront |

---

## 🚫 Servicios a Evitar

Estos servicios **no son necesarios** para la demo y pueden generar costos:

| Servicio | Razón para evitar |
|----------|-------------------|
| EC2 | Costo por instancia en ejecución |
| ECS / Fargate | Infraestructura de contenedores innecesaria |
| RDS | Costo fijo por base de datos activa |
| NAT Gateway | Costos inesperados por tráfico |
| Load Balancer | No requerido para hosting estático |
| Elastic Beanstalk | Demasiada infraestructura para una app estática |

---

## 📊 Límites Free Tier Relevantes

| Servicio | Límite Free Tier (12 meses) |
|----------|-----------------------------|
| S3 | 5 GB almacenamiento, 20,000 GET, 2,000 PUT |
| CloudFront | 1 TB transferencia, 10,000,000 requests HTTP/HTTPS |

Para una demo educativa, estos límites son más que suficientes.

---

## 🔒 Reglas de Seguridad

- ✅ Solo HTTPS (forzado por CloudFront)
- ✅ No exponer credenciales AWS en el código del juego
- ✅ No incluir claves secretas en los archivos estáticos
- ✅ Bucket S3 sin acceso público directo
- ✅ Usuario IAM con permisos mínimos para deploy

### Política IAM mínima para deploy

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "s3:PutObject",
        "s3:DeleteObject",
        "s3:ListBucket"
      ],
      "Resource": [
        "arn:aws:s3:::phy-p1-demo-web",
        "arn:aws:s3:::phy-p1-demo-web/*"
      ]
    },
    {
      "Effect": "Allow",
      "Action": "cloudfront:CreateInvalidation",
      "Resource": "arn:aws:cloudfront::ACCOUNT_ID:distribution/DISTRIBUTION_ID"
    }
  ]
}
```

---

## 📈 Ruta de Expansión Futura

```
Fase 1 (actual)          Fase 2                    Fase 3
─────────────────        ─────────────────         ─────────────────
S3 + CloudFront    →     + API Gateway        →    + Cognito
LocalStorage             + Lambda                   + CloudWatch
                         + DynamoDB                 + Analytics
                         (cuentas de usuario)       (plataforma educativa)
```

Cada fase se agrega solo cuando la anterior está validada y funcionando.

---

## ✅ Checklist de Despliegue

- [ ] `npm run build` exitoso sin errores
- [ ] `npm run preview` funciona correctamente en local
- [ ] Bucket S3 creado con acceso bloqueado
- [ ] Archivos subidos al bucket
- [ ] Distribución CloudFront creada
- [ ] OAC configurado (CloudFront → S3)
- [ ] Política de bucket aplicada
- [ ] URL pública accesible vía HTTPS
- [ ] El juego carga y funciona en el navegador
- [ ] Sin servicios de costo fijo activos

---

> La arquitectura debe servir al juego, no convertirse en la complejidad del proyecto.
