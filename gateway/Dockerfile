# Gateway: builds the worker portal and serves everything on one origin.
#   /portal/*  -> portal (static)      /api/v1/* -> backend      everything else -> web (Next.js)
FROM node:22-alpine AS portal
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
ARG VITE_SUPABASE_URL
ARG VITE_SUPABASE_ANON_KEY
ENV VITE_SUPABASE_URL=$VITE_SUPABASE_URL \
    VITE_SUPABASE_ANON_KEY=$VITE_SUPABASE_ANON_KEY \
    VITE_API_BASE_URL=/api/v1 \
    VITE_WEB_URL= \
    VITE_BASE_PATH=/portal/
RUN npm run build

FROM nginx:1.27-alpine
COPY --from=gateway nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=portal /app/dist /usr/share/nginx/html/portal
EXPOSE 80
