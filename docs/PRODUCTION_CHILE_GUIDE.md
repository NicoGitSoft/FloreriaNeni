# Neni — Guía de Despliegue Productivo y Seguridad en Chile (2026)

## 1. Arquitectura recomendada de bajo costo y alta seguridad

- **Dominio `.cl` (NIC Chile):** Delegado a **Cloudflare DNS (Plan Free: $0/mes)** para obtener WAF, mitigación DDoS, SSL `Full (Strict)` y reglas anti-bot.
- **Storefront (`floresneni.cl`):** Publicado en **Cloudflare Pages ($0/mes)** desde `apps/storefront`. Sirve desde el nodo Edge de Cloudflare en Santiago (latencia 3–10 ms y ancho de banda ilimitado).
- **Fotografías futuras (Fase 17):** **Cloudflare R2 ($0/mes hasta 10 GB y $0 por egress)** conectado con `@medusajs/file-s3`.
- **Backend + PostgreSQL + Redis (`api.floresneni.cl`):** Corriendo mediante `infra/prod/compose.prod.yaml` en una VM Linux Ubuntu LTS con mínimo **4 GB de RAM** físicamente ubicada en **Santiago de Chile**:
  1. **Opción costo $0/mes:** **Oracle Cloud Región Santiago (`sa-santiago-1`)** actualizando la cuenta a *Pay-As-You-Go* y manteniéndose dentro del cupo *Always Free* ARM Ampere A1 (ej. 2 OCPU + 12 GB RAM + 80 GB disco = $0 USD/mes, con alerta presupuestaria en $5 USD).
  2. **Opción VPS pagado internacional en Santiago:** **Vultr Santiago** (2 vCPU / 4 GB RAM, ~$20–$24 USD/mes, datacenter certificado PCI DSS / SOC 2).
  3. **Opción VPS local con factura chilena SII:** **EcoHosting VPS XS** (4 Cores / 4 GB RAM, ~$29.900 CLP/mes en Santiago).

## 2. Paso a paso de puesta en marcha

1. **Delegar DNS en `nic.cl`:** Apuntar los servidores de nombre de tu dominio `.cl` a los dos *Nameservers* entregados por Cloudflare.
2. **Desplegar Storefront en Cloudflare Pages:**
   - Directorio raíz: `apps/storefront`
   - Comando de build: `pnpm build`
   - Directorio de salida: `dist`
   - Variables: `NODE_VERSION=22.22.0`, `PUBLIC_MEDUSA_BACKEND_URL=https://api.floresneni.cl`, `PUBLIC_MEDUSA_PUBLISHABLE_KEY=pk_...`
3. **Endurecer la VM Ubuntu en Santiago:**
   ```bash
   sudo bash scripts/neni-prod-harden-ubuntu.sh
   ```
   Crea 2 GB de Swap, activa parches automáticos, `fail2ban`, backups diarios en `/var/backups/neni-postgres/` y cierra el puerto 443 exclusivamente a las IPs oficiales de Cloudflare.
4. **Proteger el panel Admin de Denise:** Configurar una aplicación gratuita en **Cloudflare Zero Trust Access** sobre `api.floresneni.cl/app*` y `api.floresneni.cl/admin*` exigiendo PIN al correo autorizado antes de llegar a Medusa.
5. **Levantar contenedores e inicializar catálogo:**
   ```bash
   cp infra/prod/.env.prod.example infra/prod/.env.prod
   chmod 600 infra/prod/.env.prod
   # Completar secretos generados con: openssl rand -hex 32

   docker compose -f infra/prod/compose.prod.yaml --env-file infra/prod/.env.prod up -d --build
   docker compose -f infra/prod/compose.prod.yaml --env-file infra/prod/.env.prod exec medusa pnpm exec medusa db:migrate
   docker compose -f infra/prod/compose.prod.yaml --env-file infra/prod/.env.prod exec medusa pnpm exec medusa exec ./src/scripts/prepare-search-indexes.ts
   docker compose -f infra/prod/compose.prod.yaml --env-file infra/prod/.env.prod exec medusa pnpm exec medusa exec ./src/scripts/seed-catalogo-neni.ts
   ```
