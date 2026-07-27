#!/bin/bash
# =============================================================================
# activate.sh - Phypi: REACTIVAR la demo en AWS Amplify
# =============================================================================
# Este script re-crea la app en Amplify y despliega el build mas reciente.
# Usa despues de ejecutar teardown.sh para volver a poner la demo online.
#
# Flujo:
#   1. Hace build de produccion (o usa el existente)
#   2. Crea nueva app en Amplify
#   3. Despliega el build
#   4. Genera nueva URL publica
#
# Uso:
#   ./deploy/activate.sh
#   ./deploy/activate.sh --skip-build   (usa build existente en dist/)
# =============================================================================

set -euo pipefail

# --- CONFIGURACION -----------------------------------------------------------
PROJECT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
CONFIG_FILE="$PROJECT_DIR/deploy/.deploy-config"
INACTIVE_CONFIG="${CONFIG_FILE}.inactive"
DIST_DIR="$PROJECT_DIR/dist"
ZIP_FILE="/tmp/phypi-deploy.zip"
SKIP_BUILD=false

# Parsear argumentos
for arg in "$@"; do
    case $arg in
        --skip-build) SKIP_BUILD=true ;;
    esac
done

# Cargar configuracion previa si existe
if [ -f "$INACTIVE_CONFIG" ]; then
    source "$INACTIVE_CONFIG"
elif [ -f "$CONFIG_FILE" ]; then
    source "$CONFIG_FILE"
    # Si la config activa existe, verificar si la app aun funciona
    if aws amplify get-app --app-id "${APP_ID:-none}" --region "${REGION:-us-east-1}" &> /dev/null 2>&1; then
        echo ""
        echo "La demo ya esta ACTIVA."
        echo "  URL: ${DEMO_URL:-https://${BRANCH_NAME:-main}.${DEFAULT_DOMAIN:-unknown}}"
        echo ""
        echo "Si quieres re-desplegar con cambios nuevos, usa:"
        echo "  ./deploy/update.sh"
        exit 0
    fi
fi

# Defaults
APP_NAME="${APP_NAME:-PhypiDemo}"
BRANCH_NAME="${BRANCH_NAME:-main}"
REGION="${REGION:-us-east-1}"
# -----------------------------------------------------------------------------

# Colores
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
NC='\033[0m'

log_info()  { echo -e "${BLUE}[INFO]${NC} $1"; }
log_ok()    { echo -e "${GREEN}[  OK]${NC} $1"; }
log_warn()  { echo -e "${YELLOW}[WARN]${NC} $1"; }
log_error() { echo -e "${RED}[ERROR]${NC} $1"; }
log_step()  { echo -e "${CYAN}[STEP]${NC} $1"; }

# --- VERIFICACIONES ----------------------------------------------------------
echo ""
echo "======================================================="
echo -e "  ${GREEN}Phypi - REACTIVAR Demo${NC}"
echo "======================================================="
echo ""

for cmd in aws node npm jq zip curl; do
    if ! command -v "$cmd" &> /dev/null; then
        log_error "'$cmd' no esta instalado."
        exit 1
    fi
done

if ! aws sts get-caller-identity &> /dev/null; then
    log_error "AWS CLI no esta configurado."
    exit 1
fi

log_info "Region: $REGION"
log_info "App Name: $APP_NAME"
log_info "Branch: $BRANCH_NAME"
echo ""

# --- PASO 1: BUILD -----------------------------------------------------------
log_step "Paso 1/4: Preparando build..."

cd "$PROJECT_DIR"

if [ "$SKIP_BUILD" = true ] && [ -d "$DIST_DIR" ]; then
    log_info "Usando build existente (--skip-build)"
else
    if [ ! -d "node_modules" ]; then
        log_info "Instalando dependencias..."
        npm install
    fi
    npm run build 2>&1 | tail -5
fi

if [ ! -d "$DIST_DIR" ]; then
    log_error "No se encontro carpeta dist/. Ejecuta 'npm run build' primero."
    exit 1
fi

BUILD_SIZE=$(du -sh "$DIST_DIR" | cut -f1)
log_ok "Build listo ($BUILD_SIZE)"

# --- PASO 2: CREAR APP -------------------------------------------------------
log_step "Paso 2/4: Creando app en AWS Amplify..."

APP_OUTPUT=$(aws amplify create-app \
    --name "$APP_NAME" \
    --description "Phypi - Educational 2D platform game with mathematical mechanics" \
    --platform "WEB" \
    --region "$REGION" \
    --output json)

APP_ID=$(echo "$APP_OUTPUT" | jq -r '.app.appId')
DEFAULT_DOMAIN=$(echo "$APP_OUTPUT" | jq -r '.app.defaultDomain')

log_ok "App creada: $APP_ID"

# Crear branch
aws amplify create-branch \
    --app-id "$APP_ID" \
    --branch-name "$BRANCH_NAME" \
    --description "Production deployment" \
    --stage "PRODUCTION" \
    --region "$REGION" \
    --output json > /dev/null

log_ok "Branch '$BRANCH_NAME' configurado"

# --- PASO 3: EMPAQUETAR Y SUBIR ----------------------------------------------
log_step "Paso 3/4: Empaquetando y subiendo..."

cd "$DIST_DIR"
rm -f "$ZIP_FILE"
zip -r -q "$ZIP_FILE" .
cd "$PROJECT_DIR"

# Crear deployment
DEPLOY_OUTPUT=$(aws amplify create-deployment \
    --app-id "$APP_ID" \
    --branch-name "$BRANCH_NAME" \
    --region "$REGION" \
    --output json)

JOB_ID=$(echo "$DEPLOY_OUTPUT" | jq -r '.jobId')
UPLOAD_URL=$(echo "$DEPLOY_OUTPUT" | jq -r '.zipUploadUrl')

# Subir ZIP
curl -s -T "$ZIP_FILE" "$UPLOAD_URL" > /dev/null

log_ok "Archivos subidos"

# --- PASO 4: INICIAR DEPLOY --------------------------------------------------
log_step "Paso 4/4: Iniciando deployment..."

aws amplify start-deployment \
    --app-id "$APP_ID" \
    --branch-name "$BRANCH_NAME" \
    --job-id "$JOB_ID" \
    --region "$REGION" \
    --output json > /dev/null

# Esperar
log_info "Esperando propagacion..."
RETRIES=0
MAX_RETRIES=30

while [ $RETRIES -lt $MAX_RETRIES ]; do
    STATUS=$(aws amplify get-job \
        --app-id "$APP_ID" \
        --branch-name "$BRANCH_NAME" \
        --job-id "$JOB_ID" \
        --region "$REGION" \
        --query 'job.summary.status' \
        --output text 2>/dev/null || echo "PENDING")

    if [ "$STATUS" = "SUCCEED" ]; then
        break
    elif [ "$STATUS" = "FAILED" ] || [ "$STATUS" = "CANCELLED" ]; then
        log_error "Deployment fallido: $STATUS"
        exit 1
    fi

    printf "."
    sleep 10
    RETRIES=$((RETRIES + 1))
done
echo ""

if [ "$STATUS" != "SUCCEED" ]; then
    log_warn "Timeout. Verifica en la consola AWS Amplify."
else
    log_ok "Deployment exitoso!"
fi

# --- GUARDAR CONFIGURACION ---------------------------------------------------
DEMO_URL="https://${BRANCH_NAME}.${DEFAULT_DOMAIN}"

cat > "$CONFIG_FILE" << EOF
# Phypi Deploy Configuration (AWS Amplify)
# Generado por activate.sh el $(date)
# NO EDITAR MANUALMENTE
APP_ID=$APP_ID
APP_NAME=$APP_NAME
BRANCH_NAME=$BRANCH_NAME
REGION=$REGION
DEFAULT_DOMAIN=$DEFAULT_DOMAIN
DEMO_URL=$DEMO_URL
ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
EOF

# Limpiar config inactiva si existe
rm -f "$INACTIVE_CONFIG"
rm -f "$ZIP_FILE"

# --- RESULTADO ----------------------------------------------------------------
echo ""
echo "======================================================="
echo -e "  ${GREEN}DEMO REACTIVADA EXITOSAMENTE${NC}"
echo "======================================================="
echo ""
echo "  App ID:    $APP_ID"
echo "  Region:    $REGION"
echo ""
echo -e "  ${GREEN}Nueva URL Publica:${NC}"
echo -e "  ${CYAN}$DEMO_URL${NC}"
echo ""
echo "  NOTA: La URL puede tardar 1-2 min en propagarse."
echo "  (La URL cambia cada vez que se reactiva)"
echo ""
echo "======================================================="
echo ""
echo "  Recordar:"
echo "    ./deploy/teardown.sh   → Apagar cuando termine la demo"
echo "    ./deploy/update.sh     → Actualizar con cambios nuevos"
echo ""
echo "======================================================="
