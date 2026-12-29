FROM nginx:stable-alpine
COPY nginx.conf /etc/nginx/nginx.conf
COPY index.html index.html.gz /srv/classroom/
USER 101:101
ENTRYPOINT ["nginx"]
CMD ["-g", "daemon off;"]
