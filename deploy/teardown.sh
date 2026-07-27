#!/bin/bash
# =============================================================================
# teardown.sh - Phypi: APAGAR la demo (eliminar app de Amplify)
# =============================================================================
# Este script ELIMINA completamente la app de AWS Amplify para detener
# cualquier costo asociado. La URL publica dejara de funcionar inmediatamente.
#
# Para volver a activar la demo, ejecuta: ./deploy/activate.sh
#
# IMPORTANTE:
#   - Esto ELIMINA la app de Amplify (no solo la desactiva)
#   - La URL publica dejara de funcionar
#   - No se pierden archivos locales (el codigo sigue intacto)
#   - Para reactivar, activate.sh creara una nueva app y re-deploy
#
# Uso:
#   ./deploy/teardown.sh
# =============================================================================

set -euo pipefail

# --- CONFIGURACION -----------------------------------------------------------
PROJECT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
CONFIG_FILE="$PROJECT_DIR/deploy/.deploy-config"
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

# --- VERIFICACIONES ----------------------------------------------------------
echo ""
echo "======================================================="
echo -e "  ${RED}Phypi - APAGAR Demo (Teardown)${NC}"
echo "======================================================="
echo ""

# Verificar AWS CLI
if ! command -v aws &> /dev/null; then
    log_error "AWS CLI no esta instalado."
    exit 1
fi

if ! aws sts get-caller-identity &> /dev/null; then
    log_error "AWS CLI no esta configurado."
    exit 1
fi

# Verificar config
if [ ! -f "$CONFIG_FILE" ]; then
    log_error "No se encontro archivo de configuracion."
    echo "  Esperado en: $CONFIG_FILE"
    echo "  Parece que no hay un deploy activo."
    exit 1
fi

source "$CONFIG_FILE"

# Verificar variables requeridas
if [ -z "${APP_ID:-}" ]; then
    log_error "APP_ID no encontrado en la configuracion."
    exit 1
fi

# Verificar que la app existe en AWS
if ! aws amplify get-app --app-id "$APP_ID" --region "${REGION:-us-east-1}" &> /dev/null; then
    log_warn "La app '$APP_ID' no existe en AWS (ya fue eliminada?)."
    log_info "Limpiando archivo de configuracion..."
    rm -f "$CONFIG_FILE"
    log_ok "Configuracion limpiada. No hay costos activos."
    exit 0
fi

# Obtener info actual
CURRENT_URL=$(aws amplify get-app --app-id "$APP_ID" --region "${REGION:-us-east-1}" \
    --query 'app.defaultDomain' --output text 2>/dev/null || echo "desconocida")

echo -e "  App ID:      ${CYAN}$APP_ID${NC}"
echo -e "  App Name:    ${APP_NAME:-PhypiDemo}"
echo -e "  Region:      ${REGION:-us-east-1}"
echo -e "  URL actual:  https://${BRANCH_NAME:-main}.$CURRENT_URL"
echo ""
echo -e "  ${RED}ATENCION: Esto eliminara la app de Amplify.${NC}"
echo -e "  ${RED}La URL publica dejara de funcionar inmediatamente.${NC}"
echo ""
echo "  Para reactivarla despues: ./deploy/activate.sh"
echo ""

read -p "Estas seguro de APAGAR la demo? (escribir 'apagar' para confirmar): " confirm
if [[ "$confirm" != "apagar" ]]; then
    echo ""
    echo "Cancelado. La demo sigue activa."
    exit 0
fi

# --- ELIMINAR APP -------------------------------------------------------------
echo ""
log_info "Eliminando app de AWS Amplify..."

aws amplify delete-app \
    --app-id "$APP_ID" \
    --region "${REGION:-us-east-1}" \
    --output json > /dev/null

log_ok "App eliminada de AWS Amplify"

# --- MARCAR CONFIGURACION COMO INACTIVA --------------------------------------
# Renombrar config para que activate.sh sepa los datos previos
mv "$CONFIG_FILE" "${CONFIG_FILE}.inactive"

cat >> "${CONFIG_FILE}.inactive" << EOF

# === TEARDOWN ===
# App eliminada el: $(date)
# Estado: INACTIVA
# Para reactivar: ./deploy/activate.sh
TEARDOWN_DATE=$(date -u +"%Y-%m-%dT%H:%M:%SZ")
STATUS=INACTIVE
EOF

log_ok "Configuracion marcada como inactiva"

# --- RESULTADO ----------------------------------------------------------------
echo ""
echo "======================================================="
echo -e "  ${GREEN}DEMO APAGADA EXITOSAMENTE${NC}"
echo "======================================================="
echo ""
echo "  La app ha sido eliminada de AWS."
echo "  No se generaran mas costos."
echo ""
echo "  Que se elimino:"
echo "    - App de Amplify Hosting"
echo "    - URL publica (HTTPS)"
echo "    - CDN y certificado SSL asociados"
echo ""
echo "  Que se conserva:"
echo "    - Todo el codigo fuente (local)"
echo "    - La configuracion previa (deploy/.deploy-config.inactive)"
echo "    - Los sprites y assets"
echo ""
echo "  Para REACTIVAR la demo:"
echo -e "    ${CYAN}./deploy/activate.sh${NC}"
echo ""
echo "======================================================="
