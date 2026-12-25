
FROM node:22-alpine AS build

WORKDIR /app

COPY app/package*.json ./
RUN npm install

COPY app/ .

# "true" builds the public demo (one-click demo logins, demo banner)
ARG VITE_DEMO_MODE=false
ENV VITE_DEMO_MODE=$VITE_DEMO_MODE
RUN npm run build

# Production stage
FROM nginx:alpine

# Copy built frontend assets
COPY --from=build /app/dist /usr/share/nginx/html

# Copy nginx configuration
COPY nginx/default.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
