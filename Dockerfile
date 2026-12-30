FROM nginx:alpine

COPY --chmod=0644 *.html *.css *.js stats.json /usr/share/nginx/html/

COPY --chmod=0644 robots.txt sitemap.xml /usr/share/nginx/html/
COPY --chmod=0644 nginx.conf /etc/nginx/conf.d/default.conf

# Version local assets by content so unchanged files stay cacheable.
RUN set -eu; cd /usr/share/nginx/html; \
    for file in *.js *.css; do \
        version=$(sha256sum "$file" | cut -c1-16); \
        pattern=$(printf '%s' "$file" | sed 's/[.]/[.]/g'); \
        sed -Ei "s@((src|href)=\"?)${pattern}([?]v=[[:alnum:]_-]+)?([\" >])@\1${file}?v=${version}\4@g" *.html; \
    done

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -q --spider http://127.0.0.1/ || exit 1
