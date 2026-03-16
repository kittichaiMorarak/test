FROM nginx:1.25-alpine
RUN rm /etc/nginx/conf.d/default.conf
COPY nginx.conf /etc/nginx/nginx.conf
# NOTE: TLS/HTTPS is managed by Railway at the edge
# Services in Railway should listen on HTTP (port 80) only
EXPOSE 80