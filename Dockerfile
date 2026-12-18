###
###   NGINX: REACT using VITE
###

# global variables
# https://hub.docker.com/_/node
ARG ALPINE=node:26.15.1-alpine@sha256:5f34ae846dc28d3666d2929d94301a3cf79ca946c36f467525ee869dfb171e33
# https://hub.docker.com/_/nginx
ARG NGINX=nginx:1.31.11-alpine@sha256:25a0ee122bb000ec1286aa01f6dd34c8e01fb1a2c730e723398c513093cdc2c8
ARG PNPM_VER=12.30.1
ARG APP_DIR='/app/'
ARG OUT_DIR='dist'


##
## STAGE 1: build
##
FROM ${ALPINE} AS builder

ARG PNPM_VER
ARG APP_DIR
ARG OUT_DIR
ARG ENV

WORKDIR ${APP_DIR}

# installs pnpm
RUN npm i -g pnpm@${PNPM_VER}
# the dependencies first, from the files that name them alone: a change in the
# sources reuses this layer instead of installing them again
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ${APP_DIR}
RUN pnpm install --frozen-lockfile
# prepares source files
COPY . ${APP_DIR}
# builds the app
ENV NODE_ENV=production
RUN pnpm build:${ENV}



##
## STAGE 2: exec
##
FROM ${NGINX}

ARG APP_DIR
ARG OUT_DIR
# static assets dir
WORKDIR '/usr/share/nginx/html'
# what does not depend on the build goes first: a new build reuses these layers
# alpine security updates
RUN apk --no-cache -U upgrade
# runs as the image's unprivileged nginx user: the server listens on 8080,
# the pid file moves to /tmp and the cache dir changes owner, the only
# places nginx writes to ("user" only applies when the master is root)
RUN sed -i -e '/^user /d' -e 's#^pid .*#pid /tmp/nginx.pid;#' /etc/nginx/nginx.conf \
	&& chown -R nginx:nginx /var/cache/nginx
# retrieves build app
RUN rm -rf ./*
COPY --from=builder ${APP_DIR}${OUT_DIR} .
COPY --from=builder ${APP_DIR}'nginx.conf' '/etc/nginx/conf.d/default.conf'
USER nginx

# exec command
ENTRYPOINT ["nginx"]
CMD ["-g", "daemon off;"]

EXPOSE 8080/tcp
