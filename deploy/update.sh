#!/bin/bash
# =============================================================================
# update.sh - Phypi: Actualizar deploy existente en Amplify
# =============================================================================
# Re-despliega el build mas reciente sin recrear la app.
# Usa este script cuando hagas cambios al codigo y quieras actualizar la demo.
#
# Uso:
#   ./deploy/update.sh
#   ./deploy/update.sh --skip-build   (sube dist/ existente sin re-compilar)
# =============================================================================

set -euo pipefail

# --- CONFIGURACION -----------------------------------------------------------
PROJECT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
CONFIG_FILE="$PROJECT_DIR/deploy/.deploy-config"
DIST_DIR="$PROJECT_DIR/dist"
ZIP_FILE="/tmp/phypi-deploy.zip"
SKIP_BUILD=false

for arg in "$@"; do
    case $arg in
        --skip-build) SKIP_BUILD=true ;;
    esac
done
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
echo "  Phypi - Actualizar Deploy"
echo "======================================================="
echo ""

if [ ! -f "$CONFIG_FILE" ]; then
    log_error "No hay deploy activo."
    echo "  Ejecuta primero: ./deploy/deploy.sh"
    echo "  O reactiva con:  ./deploy/activate.sh"
    exit 1
fi

source "$CONFIG_FILE"

# Verificar que la app existe
if ! aws amplify get-app --app-id "$APP_ID" --region "$REGION" &> /dev/null; then
    log_error "La app '$APP_ID' no existe en AWS."
    echo "  Probablemente fue eliminada con teardown.sh"
    echo "  Usa: ./deploy/activate.sh para reactivar"
    exit 1
fi

log_info "App: $APP_NAME ($APP_ID)"
log_info "URL: $DEMO_URL"
echo ""

# --- BUILD -------------------------------------------------------------------
log_step "Paso 1/3: Build..."

cd "$PROJECT_DIR"

if [ "$SKIP_BUILD" = true ] && [ -d "$DIST_DIR" ]; then
    log_info "Usando build existente (--skip-build)"
else
    npm run build 2>&1 | tail -5
fi

if [ ! -d "$DIST_DIR" ]; then
    log_error "No se encontro carpeta dist/"
    exit 1
fi

log_ok "Build listo"

# --- EMPAQUETAR Y SUBIR ------------------------------------------------------
log_step "Paso 2/3: Subiendo archivos..."

cd "$DIST_DIR"
rm -f "$ZIP_FILE"
zip -r -q "$ZIP_FILE" .
cd "$PROJECT_DIR"

DEPLOY_OUTPUT=$(aws amplify create-deployment \
    --app-id "$APP_ID" \
    --branch-name "$BRANCH_NAME" \
    --region "$REGION" \
    --output json)

JOB_ID=$(echo "$DEPLOY_OUTPUT" | jq -r '.jobId')
UPLOAD_URL=$(echo "$DEPLOY_OUTPUT" | jq -r '.zipUploadUrl')

curl -s -T "$ZIP_FILE" "$UPLOAD_URL" > /dev/null

log_ok "Archivos subidos (Job: $JOB_ID)"

# --- DEPLOY ------------------------------------------------------------------
log_step "Paso 3/3: Desplegando..."

aws amplify start-deployment \
    --app-id "$APP_ID" \
    --branch-name "$BRANCH_NAME" \
    --job-id "$JOB_ID" \
    --region "$REGION" \
    --output json > /dev/null

# Esperar
RETRIES=0
MAX_RETRIES=20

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
    sleep 8
    RETRIES=$((RETRIES + 1))
done
echo ""

# Limpiar
rm -f "$ZIP_FILE"

if [ "$STATUS" = "SUCCEED" ]; then
    log_ok "Update completado!"
else
    log_warn "Timeout. Verifica en consola AWS."
fi

# --- RESULTADO ----------------------------------------------------------------
echo ""
echo "======================================================="
echo -e "  ${GREEN}DEMO ACTUALIZADA${NC}"
echo "======================================================="
echo ""
echo -e "  URL: ${CYAN}$DEMO_URL${NC}"
echo ""
echo "  Los cambios estan disponibles inmediatamente."
echo ""
echo "======================================================="
