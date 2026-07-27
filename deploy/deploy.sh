#!/bin/bash
# =============================================================================
# deploy.sh - Phypi: Despliegue inicial en AWS Amplify Hosting (Manual Deploy)
# =============================================================================
# Este script realiza el setup completo:
#   1. Build de produccion
#   2. Crea la app en AWS Amplify
#   3. Crea un branch para deploy manual
#   4. Empaqueta y sube el build como ZIP
#   5. Inicia el deployment
#
# Requisitos:
#   - AWS CLI v2 configurado (aws configure)
#   - Node.js + npm instalados
#   - Permisos IAM: AmplifyFullAccess (o amplify:*)
#   - jq instalado (para parsear JSON)
#
# Uso:
#   chmod +x deploy/deploy.sh
#   ./deploy/deploy.sh
# =============================================================================

set -euo pipefail

# --- CONFIGURACION -----------------------------------------------------------
APP_NAME="${PHYPI_APP_NAME:-PhypiDemo}"
BRANCH_NAME="${PHYPI_BRANCH:-main}"
REGION="${AWS_REGION:-us-east-1}"
PROJECT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
DIST_DIR="$PROJECT_DIR/dist"
CONFIG_FILE="$PROJECT_DIR/deploy/.deploy-config"
ZIP_FILE="/tmp/phypi-deploy.zip"
# -----------------------------------------------------------------------------

# Colores para output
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
echo "  Phypi - Deploy to AWS Amplify Hosting"
echo "  (Manual Deploy - Sin conexion a Git)"
echo "======================================================="
echo ""

# Verificar dependencias
for cmd in aws node npm jq zip; do
    if ! command -v "$cmd" &> /dev/null; then
        log_error "'$cmd' no esta instalado."
        case $cmd in
            aws) echo "  → https://docs.aws.amazon.com/cli/latest/userguide/getting-started-install.html" ;;
            jq)  echo "  → sudo apt install jq  /  brew install jq" ;;
            zip) echo "  → sudo apt install zip  /  brew install zip" ;;
        esac
        exit 1
    fi
done

# Verificar credenciales AWS
if ! aws sts get-caller-identity &> /dev/null; then
    log_error "AWS CLI no esta configurado. Ejecuta: aws configure"
    exit 1
fi

ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
log_info "Cuenta AWS: $ACCOUNT_ID"
log_info "Region: $REGION"
log_info "App Name: $APP_NAME"
log_info "Branch: $BRANCH_NAME"

echo ""
read -p "Continuar con el despliegue? (y/N): " confirm
if [[ "$confirm" != "y" && "$confirm" != "Y" ]]; then
    echo "Cancelado."
    exit 0
fi

# --- PASO 1: BUILD -----------------------------------------------------------
echo ""
log_step "Paso 1/5: Build de produccion..."

cd "$PROJECT_DIR"

if [ ! -d "node_modules" ]; then
    log_info "Instalando dependencias..."
    npm install
fi

npm run build 2>&1 | tail -5

if [ ! -d "$DIST_DIR" ]; then
    log_error "Build fallido: no se genero la carpeta dist/"
    exit 1
fi

BUILD_SIZE=$(du -sh "$DIST_DIR" | cut -f1)
log_ok "Build completado ($BUILD_SIZE)"

# --- PASO 2: CREAR APP EN AMPLIFY --------------------------------------------
echo ""
log_step "Paso 2/5: Creando app en AWS Amplify..."

# Verificar si la app ya existe
EXISTING_APP_ID=""
if [ -f "$CONFIG_FILE" ]; then
    source "$CONFIG_FILE"
    if [ -n "${APP_ID:-}" ]; then
        # Verificar que la app aun existe en AWS
        if aws amplify get-app --app-id "$APP_ID" --region "$REGION" &> /dev/null; then
            EXISTING_APP_ID="$APP_ID"
            log_warn "App existente encontrada: $APP_ID. Reutilizando."
        fi
    fi
fi

if [ -z "$EXISTING_APP_ID" ]; then
    # Crear nueva app
    APP_OUTPUT=$(aws amplify create-app \
        --name "$APP_NAME" \
        --description "Phypi - Educational 2D platform game with mathematical mechanics" \
        --platform "WEB" \
        --region "$REGION" \
        --output json)

    APP_ID=$(echo "$APP_OUTPUT" | jq -r '.app.appId')
    DEFAULT_DOMAIN=$(echo "$APP_OUTPUT" | jq -r '.app.defaultDomain')

    log_ok "App creada: $APP_ID"
else
    APP_ID="$EXISTING_APP_ID"
    DEFAULT_DOMAIN=$(aws amplify get-app --app-id "$APP_ID" --region "$REGION" \
        --query 'app.defaultDomain' --output text)
    log_ok "App reutilizada: $APP_ID"
fi

# --- PASO 3: CREAR BRANCH ----------------------------------------------------
echo ""
log_step "Paso 3/5: Configurando branch para deploy manual..."

# Verificar si el branch ya existe
if aws amplify get-branch --app-id "$APP_ID" --branch-name "$BRANCH_NAME" --region "$REGION" &> /dev/null; then
    log_warn "Branch '$BRANCH_NAME' ya existe. Reutilizando."
else
    aws amplify create-branch \
        --app-id "$APP_ID" \
        --branch-name "$BRANCH_NAME" \
        --description "Production deployment" \
        --stage "PRODUCTION" \
        --region "$REGION" \
        --output json > /dev/null

    log_ok "Branch '$BRANCH_NAME' creado"
fi

# --- PASO 4: EMPAQUETAR Y SUBIR ----------------------------------------------
echo ""
log_step "Paso 4/5: Empaquetando y subiendo archivos..."

# Crear ZIP del build
cd "$DIST_DIR"
rm -f "$ZIP_FILE"
zip -r -q "$ZIP_FILE" .
cd "$PROJECT_DIR"

ZIP_SIZE=$(du -sh "$ZIP_FILE" | cut -f1)
log_info "ZIP creado: $ZIP_SIZE"

# Crear deployment y obtener URL de upload
DEPLOY_OUTPUT=$(aws amplify create-deployment \
    --app-id "$APP_ID" \
    --branch-name "$BRANCH_NAME" \
    --region "$REGION" \
    --output json)

JOB_ID=$(echo "$DEPLOY_OUTPUT" | jq -r '.jobId')
UPLOAD_URL=$(echo "$DEPLOY_OUTPUT" | jq -r '.zipUploadUrl')

log_info "Job ID: $JOB_ID"

# Subir ZIP a la URL pre-firmada
curl -s -T "$ZIP_FILE" "$UPLOAD_URL" > /dev/null

log_ok "Archivos subidos exitosamente"

# --- PASO 5: INICIAR DEPLOYMENT ----------------------------------------------
echo ""
log_step "Paso 5/5: Iniciando deployment..."

aws amplify start-deployment \
    --app-id "$APP_ID" \
    --branch-name "$BRANCH_NAME" \
    --job-id "$JOB_ID" \
    --region "$REGION" \
    --output json > /dev/null

log_ok "Deployment iniciado!"

# Esperar a que termine
log_info "Esperando propagacion (puede tomar 1-3 minutos)..."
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
        log_error "Deployment fallido con estado: $STATUS"
        exit 1
    fi

    printf "."
    sleep 10
    RETRIES=$((RETRIES + 1))
done
echo ""

if [ "$STATUS" != "SUCCEED" ]; then
    log_warn "Timeout esperando deployment. Verifica en la consola AWS."
else
    log_ok "Deployment completado exitosamente!"
fi

# --- GUARDAR CONFIGURACION ---------------------------------------------------
DEMO_URL="https://${BRANCH_NAME}.${DEFAULT_DOMAIN}"

cat > "$CONFIG_FILE" << EOF
# Phypi Deploy Configuration (AWS Amplify)
# Generado por deploy.sh el $(date)
# NO EDITAR MANUALMENTE
APP_ID=$APP_ID
APP_NAME=$APP_NAME
BRANCH_NAME=$BRANCH_NAME
REGION=$REGION
DEFAULT_DOMAIN=$DEFAULT_DOMAIN
DEMO_URL=$DEMO_URL
ACCOUNT_ID=$ACCOUNT_ID
EOF

log_ok "Configuracion guardada en: deploy/.deploy-config"

# Limpiar ZIP temporal
rm -f "$ZIP_FILE"

# --- RESULTADO FINAL ---------------------------------------------------------
echo ""
echo "======================================================="
echo -e "  ${GREEN}DESPLIEGUE COMPLETADO EXITOSAMENTE${NC}"
echo "======================================================="
echo ""
echo "  App ID:        $APP_ID"
echo "  Branch:        $BRANCH_NAME"
echo "  Region:        $REGION"
echo ""
echo -e "  ${GREEN}URL Publica (HTTPS):${NC}"
echo -e "  ${CYAN}$DEMO_URL${NC}"
echo ""
echo "  NOTA: La URL puede tardar 1-2 minutos en estar"
echo "  disponible tras el primer deploy."
echo ""
echo "======================================================="
echo ""
echo "  Comandos disponibles:"
echo "    ./deploy/update.sh     → Re-deploy con cambios nuevos"
echo "    ./deploy/teardown.sh   → APAGAR demo (eliminar costos)"
echo "    ./deploy/activate.sh   → REACTIVAR demo"
echo ""
echo "======================================================="
