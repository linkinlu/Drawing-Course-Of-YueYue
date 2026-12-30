FROM nginx:stable-alpine
COPY delivery/web/nginx.conf /etc/nginx/nginx.conf
COPY dist-web/ /srv/classroom/
USER 101:101
ENTRYPOINT ["nginx"]
CMD ["-g", "daemon off;"]
