import type { Tutorial } from '../../types';

export const DOCKER: Record<string, Tutorial> = {
  'docker/containers': {
    goal: 'Run software in containers, look inside them, and know what is kept when they are gone.',
    steps: [
      {
        title: 'Images and containers',
        body: `An image is a read-only template with your app and everything it needs. A container is a running instance of it. The relation is like a class and an object: one image, many containers.

An image is made of layers. Each build step adds a read-only layer of file changes. Layers are cached and shared between images, so similar images take little extra space.`,
        code: {
          lang: 'shell',
          src: `docker pull nginx        # download an image from a registry
docker images            # images on this machine
docker run nginx         # create and start a container from it`,
        },
      },
      {
        title: 'Lighter than a virtual machine',
        body: `A virtual machine brings a whole operating system with its own kernel. Containers share the host's kernel, so they start in a moment and use far less memory.

Two Linux features make that safe. Namespaces isolate a container, so it sees only its own processes, files and network. Cgroups limit how much CPU and memory it may use.`,
        code: {
          lang: 'text',
          src: `Virtual machine:  app + libraries + full guest OS  (gigabytes, slow start)
Container:        app + libraries, host's kernel   (megabytes, starts at once)`,
        },
      },
      {
        title: 'Running containers',
        body: `- \`-d\` runs detached, in the background.
- \`-p 8080:80\` publishes a port: host first, then container. Port 8080 on your machine goes to port 80 inside. Without \`-p\`, the app cannot be reached from your host, even if it is listening.
- \`--name\` gives it a name you can use later.
- \`--rm\` removes the container automatically when it exits.`,
        code: {
          lang: 'shell',
          src: `docker run -d --name web -p 8080:80 nginx:1.27
curl http://localhost:8080

docker run --rm -it node:22-alpine node     # try Node, leave nothing behind`,
        },
        tryIt: 'Run nginx on port 8080, open it in your browser, then start a second one on port 8081.',
      },
      {
        title: 'Looking inside and cleaning up',
        body: `\`docker ps\` lists running containers, and \`docker ps -a\` includes stopped ones. \`docker logs\` shows a container's output. \`docker exec -it web sh\` opens a shell inside the running container.

\`docker stop\` asks the app to finish, and stops it by force only if it does not. Then \`docker rm\` removes containers, while \`docker rmi\` removes images.`,
        code: {
          lang: 'shell',
          src: `docker ps -a
docker logs -f web
docker exec -it web sh
docker stop web && docker rm web
docker rmi nginx:1.27`,
        },
      },
      {
        title: 'Containers are disposable',
        body: `Files written inside a container belong to that container. Remove it, and they are lost. That is by design: you replace containers instead of repairing them.

Anything you need to keep, such as a database's files, goes in a volume, which lives outside the container.`,
        code: {
          lang: 'shell',
          src: `docker run -d --name db \\
  -e POSTGRES_PASSWORD=dev \\
  -v pgdata:/var/lib/postgresql/data \\
  postgres:17`,
        },
      },
      {
        title: 'Registries and tags',
        body: `A registry stores and distributes images. Docker Hub is the best-known public one, and GitHub has GHCR.

The part after the colon is the tag, usually the version: \`nginx:1.27\`. If you leave it out, you get \`latest\`. Avoid \`latest\` in production: the tag can point at a different image tomorrow, so two deploys may not run the same thing.`,
        code: {
          lang: 'shell',
          src: `docker tag myapp ghcr.io/ada/myapp:1.4.0
docker push ghcr.io/ada/myapp:1.4.0`,
        },
      },
    ],
    mistakes: [
      'Mixing up the order in `-p`: it is host first, then container.',
      'Keeping data inside a container without a volume.',
      'Deploying `latest` and not knowing what is running.',
    ],
    recap: [
      'An image is the template; a container is a running instance.',
      'Containers share the host kernel; namespaces isolate and cgroups limit.',
      '`run`, `ps`, `logs`, `exec`, `stop` and `rm` cover daily work.',
      'Data that must survive belongs in a volume.',
    ],
  },
  'docker/dockerfile': {
    goal: 'Write a Dockerfile that builds fast, stays small and runs safely.',
    steps: [
      {
        title: 'The instructions',
        body: `- \`FROM\`: the base image to start from.
- \`WORKDIR\`: sets the folder for the instructions that follow.
- \`COPY\`: copies files into the image. Prefer it to \`ADD\`, which has surprising extras.
- \`RUN\`: runs a command during the build.
- \`ENV\`: sets an environment variable.
- \`EXPOSE\`: documents the port the app listens on. It does not publish it; \`-p\` does.
- \`CMD\`: the default command when a container starts.`,
        code: {
          lang: 'dockerfile',
          caption: 'Dockerfile',
          src: `FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
EXPOSE 3000
CMD ["node", "server.js"]`,
        },
      },
      {
        title: 'Build context and .dockerignore',
        body: `\`docker build -t myapp .\` builds an image named \`myapp\`. The dot is the build context: the folder whose files are sent to the builder, and the only files \`COPY\` can use.

\`.dockerignore\` leaves files out of that context. Builds get faster, and nothing private ends up in the image by accident.`,
        code: {
          lang: 'shell',
          caption: '.dockerignore',
          src: `node_modules
.git
.env
dist
*.log`,
        },
      },
      {
        title: 'Use the layer cache',
        body: `Docker saves the result of each instruction. If nothing changed, it reuses the layer. When one changes, that layer and every layer after it are rebuilt.

So put what rarely changes first. Copy \`package.json\` and the lockfile, install, and only then copy your source. Editing code no longer reinstalls every dependency.`,
        code: {
          lang: 'dockerfile',
          src: `# slow: any code change reinstalls everything
COPY . .
RUN npm ci

# fast: reinstalls only when the dependencies change
COPY package*.json ./
RUN npm ci
COPY . .`,
        },
        tryIt: 'Build the image twice, change one line of code, build again, and see which steps say CACHED.',
      },
      {
        title: 'Multi-stage builds',
        body: `Building needs compilers and development packages. Running does not. A multi-stage build uses one stage to build and copies only the result into a clean final stage, with \`COPY --from\`.

In the final stage, \`npm ci --omit=dev\` installs only production dependencies. The result is a smaller image with less to attack.`,
        code: {
          lang: 'dockerfile',
          src: `FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY --from=build /app/dist ./dist
USER node
CMD ["node", "dist/server.js"]`,
        },
      },
      {
        title: 'Choose and pin the base',
        body: `\`slim\` and \`alpine\` variants leave out most of the operating system. \`node:22-alpine\` is usually the smallest Node image. Alpine uses a different C library, so if a native package fails, try \`slim\`.

Pin the version: \`node:22.11-alpine\` gives the same base every time, while \`node:latest\` may change under you.`,
        code: {
          lang: 'text',
          src: `node:22          about 1 GB
node:22-slim     about 250 MB
node:22-alpine   about 150 MB`,
        },
      },
      {
        title: 'Safe and well behaved',
        body: `- Run as a non-root user, so a break-in can do less. Official Node images include one: \`USER node\`.
- Never put secrets in \`ENV\` or \`ARG\`: they stay readable in the image's layers and history. Pass them when the container starts.
- Write \`CMD\` as a list (exec form). The app then runs as process 1 and receives the stop signal directly. With the shell form, a shell sits in between and the signal may never arrive.
- \`HEALTHCHECK\` runs a command regularly, so Docker knows whether the app is healthy, not just started.`,
        code: {
          lang: 'dockerfile',
          src: `USER node
HEALTHCHECK --interval=30s --timeout=3s \\
  CMD wget -qO- http://localhost:3000/health || exit 1
CMD ["node", "server.js"]`,
        },
      },
    ],
    mistakes: [
      'Copying all the code before installing dependencies.',
      'Putting a password in `ENV`.',
      'Thinking that `EXPOSE` makes the port reachable.',
    ],
    recap: [
      '`RUN` happens at build time, `CMD` at start.',
      'Order instructions from rarely changed to often changed to use the cache.',
      'Multi-stage builds keep build tools out of the final image.',
      'Pin the base, use `.dockerignore`, and run as a non-root user.',
    ],
  },
  'docker/compose': {
    goal: 'Start a whole application (API, database, cache) with one command.',
    steps: [
      {
        title: 'One file, many services',
        body: `\`compose.yaml\` describes your services: which image or build, ports, variables and volumes. \`docker compose up -d\` starts them all in the background. Add \`--build\` to rebuild the images first.

Ports work as with \`docker run\`: \`"8080:3000"\` sends host port 8080 to container port 3000.`,
        code: {
          lang: 'yaml',
          caption: 'compose.yaml',
          src: `services:
  api:
    build: .
    ports: ["8080:3000"]
    environment:
      DATABASE_URL: postgres://app:\${DB_PASSWORD}@db:5432/app
    depends_on:
      db:
        condition: service_healthy
  db:
    image: postgres:17
    environment:
      POSTGRES_USER: app
      POSTGRES_PASSWORD: \${DB_PASSWORD}
    volumes: [pgdata:/var/lib/postgresql/data]
volumes:
  pgdata:`,
        },
      },
      {
        title: 'Services find each other by name',
        body: `Compose puts all services on one network, where each service name works as a hostname. The API reaches the database at \`db:5432\`, not at \`localhost\`. Inside a container, \`localhost\` is that container itself.

Because of this, the database needs no published port. In production, leave it out: publishing it exposes the database to anyone who can reach the host.`,
        code: {
          lang: 'text',
          src: `from the api container:  postgres://app:...@db:5432/app      works
from the api container:  postgres://app:...@localhost:5432   wrong`,
        },
      },
      {
        title: 'Volumes and bind mounts',
        body: `A named volume is storage that Docker manages. It survives when containers are removed, so it is right for database files.

A bind mount connects a specific folder on your machine to the container. It is great for development: edit the code, and the container sees the change at once.

\`docker compose down\` removes containers and networks but keeps named volumes. Only \`down -v\` deletes them, with your data.`,
        code: {
          lang: 'yaml',
          src: `services:
  api:
    volumes:
      - ./src:/app/src                        # bind mount: live code
  db:
    volumes:
      - pgdata:/var/lib/postgresql/data       # named volume: kept`,
        },
        tryIt: 'Add a row to the database, run `docker compose down`, start again, and check that the row is still there.',
      },
      {
        title: 'Start in the right order',
        body: `A plain \`depends_on: [db]\` starts the database container first, but does not wait until it accepts connections. Your API may start too early and crash.

Give the database a health check and wait for \`condition: service_healthy\`. For Postgres, the check is usually \`pg_isready\`.

\`restart: unless-stopped\` brings a container back after a crash or a reboot, unless you stopped it yourself.`,
        code: {
          lang: 'yaml',
          src: `  db:
    image: postgres:17
    restart: unless-stopped
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U app"]
      interval: 5s
      retries: 10`,
        },
      },
      {
        title: 'Variables and secrets',
        body: `Set variables with \`environment\`, or load a file with \`env_file\`. Compose also reads a \`.env\` file next to it to fill in \`\${DB_PASSWORD}\`.

Never write real passwords in the YAML you commit. Keep them in an env file that Git ignores, or use Docker secrets.`,
        code: {
          lang: 'yaml',
          src: `services:
  api:
    env_file: .env          # not committed
    environment:
      NODE_ENV: production`,
        },
      },
      {
        title: 'Daily commands',
        body: 'Profiles mark optional services. They start only when you ask for their profile, which suits tools such as a database admin page.',
        code: {
          lang: 'shell',
          src: `docker compose up -d --build
docker compose ps
docker compose logs -f api            # follow one service's log
docker compose exec db psql -U app
docker compose up -d --scale api=3    # three instances (no fixed host port)
docker compose --profile tools up -d  # include optional services
docker compose down`,
        },
      },
    ],
    mistakes: [
      'Connecting to `localhost` from inside a container instead of the service name.',
      'Running `docker compose down -v` without meaning to delete the data.',
      'Trusting a plain `depends_on` to wait until the database is ready.',
    ],
    recap: [
      '`compose.yaml` describes services, and `docker compose up -d` starts them.',
      'Services reach each other by service name.',
      'Named volumes keep data; bind mounts share your code.',
      'Use a health check with `service_healthy` to start in order.',
    ],
  },
};
