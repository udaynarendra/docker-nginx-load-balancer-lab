
# Load-Balanced Node.js Backend with Nginx, HAProxy & Docker Compose

A hands-on project demonstrating containerized backend services, load balancing, health checks, and Active-Passive failover using Docker Compose, Nginx, and HAProxy.

## Table of Contents

- [Overview](#overview)
- [Architecture](#architecture)
- [Technology Stack](#technology-stack)
- [Project Structure](#project-structure)
- [How It Works](#how-it-works)
- [Prerequisites](#prerequisites)
- [Run the Project](#run-the-project)
- [Test Load Balancing](#test-load-balancing)
- [Test Active-Passive Failover](#test-active-passive-failover)
- [Configuration Explained](#configuration-explained)
- [Useful Docker Commands](#useful-docker-commands)
- [Troubleshooting](#troubleshooting)
- [Production Considerations](#production-considerations)
- [Learning Outcomes](#learning-outcomes)

---

## Overview

This project demonstrates how to build a load-balanced backend architecture using Docker, Docker Compose, Nginx, and HAProxy.

The application consists of:

- Three Node.js/Express backend containers.
- Two Nginx instances acting as reverse proxies and load balancers.
- One HAProxy gateway that manages traffic between the two Nginx instances.

The project demonstrates two important concepts:

1. **Load Balancing:** Nginx distributes incoming requests across multiple backend application instances.
2. **High Availability:** HAProxy monitors two Nginx instances and automatically switches traffic to the backup when the primary becomes unavailable.

## Architecture

### System Architecture

```text
                   CLIENT / BROWSER
                          |
                          |
                          v
                  HAProxy Gateway
                     Port 80
                          |
                 Health Check Monitoring
                          |
             +------------+------------+
             |                         |
             v                         v
       NGINX 1                      NGINX 2
       PRIMARY                      BACKUP
       nginx1:80                    nginx2:80
             |                         |
             |                         |
             +------------+------------+
                          |
                 Backend Load Balancing
                          |
           +--------------+--------------+
           |              |              |
           v              v              v
        APP 1           APP 2           APP 3
       server-1        server-2        server-3
       Node.js         Node.js         Node.js
       Port 5000       Port 5000       Port 5000
```

### Normal Operation

When both Nginx instances are healthy:

```text
Client
  |
  v
HAProxy
  |
  v
Nginx 1 (Primary)
  |
  v
Backend Load Balancer
  |
  +----> App 1
  +----> App 2
  +----> App 3
```

### When Primary Nginx Fails

If Nginx 1 becomes unavailable:

```text
Client
  |
  v
HAProxy
  |
  v
Nginx 2 (Backup)
  |
  v
Backend Load Balancer
  |
  +----> App 1
  +----> App 2
  +----> App 3
```

HAProxy detects the failure using HTTP health checks and automatically redirects new requests to Nginx 2.

When Nginx 1 becomes healthy again, it can return to its primary role.

---

## Technology Stack

| Technology | Purpose |
|---|---|
| Node.js | Backend runtime |
| Express.js | HTTP server framework |
| Docker | Containerization |
| Docker Compose | Multi-container orchestration |
| Nginx | Reverse proxy and backend load balancer |
| HAProxy | Gateway and Active-Passive failover |
| Docker Networking | Communication between containers |

---

## Project Structure

```text
load-balanced-implementation/
│
├── app/
│   ├── src/
│   │   └── server.js
│   ├── package.json
│   └── Dockerfile
│
├── nginx/
│   └── nginx.conf
│
├── haproxy/
│   └── haproxy.cfg
│
├── docker-compose.yml
├── .dockerignore
└── README.md
```

The backend folder structure may differ depending on your implementation.

---

## How It Works

### 1. Docker Compose

Docker Compose starts all the containers and connects them through a shared Docker network.

Services can communicate using their Compose service names.

For example:

```text
nginx1:80
nginx2:80

app1:5000
app2:5000
app3:5000
```

Containers communicate using internal container ports. Host port mappings are not required for internal communication.

### 2. HAProxy

HAProxy acts as the main gateway.

It performs the following tasks:

- Accepts incoming client requests.
- Checks the health of Nginx instances.
- Sends traffic to the primary Nginx instance.
- Switches to the backup when the primary fails.
- Returns to the primary when it becomes healthy again.

### 3. Nginx

Nginx acts as a reverse proxy and load balancer.

It distributes requests across three backend services:

- app1
- app2
- app3

The default Nginx upstream balancing method is round-robin.

---

## Prerequisites

Install the following:

- Docker Desktop
- Docker Compose V2
- Git (optional)
- PowerShell or another terminal

Verify Docker installation:

```powershell
docker --version
docker compose version
```

Make sure Docker Desktop is running.

---

## Run the Project

Open PowerShell and navigate to the project directory:

```powershell
cd D:\codingProjects\load-balanced-implementation
```

### Step 1: Validate Docker Compose

```powershell
docker compose config
```

This checks the Docker Compose configuration.

### Step 2: Build and Start Containers

```powershell
docker compose up -d --build
```

Explanation:

- `up` creates and starts containers.
- `-d` runs containers in the background.
- `--build` builds images before starting services.

### Step 3: Check Container Status

```powershell
docker compose ps
```

### Step 4: Access the Application

If HAProxy is mapped to port 8082:

```text
http://localhost:8082
```

Or use:

```powershell
curl.exe http://localhost:8082
```

The response depends on the Express route implemented in your backend.

---

## Test Load Balancing

Each backend should return its own server identifier.

Example Express route:

```javascript
app.get("/", (req, res) => {
    res.json({
        message: "Request handled successfully",
        server: process.env.SERVER_ID
    });
});
```

Send multiple requests:

```powershell
1..10 | ForEach-Object {
    curl.exe -s http://localhost:8082
}
```

You should see requests handled by different backend server IDs over multiple requests.

---

## Test Active-Passive Failover

This is the most important experiment in this project.

### Test 1: Primary Nginx Working

Send a request:

```powershell
curl.exe http://localhost:8082
```

Expected request flow:

```text
Client -> HAProxy -> Nginx 1 -> Backend Apps
```

### Test 2: Stop Primary Nginx

```powershell
docker compose stop nginx1
```

Wait approximately 5 seconds for HAProxy health checks to detect the failure.

Send another request:

```powershell
curl.exe http://localhost:8082
```

Expected request flow:

```text
Client -> HAProxy -> Nginx 2 -> Backend Apps
```

Nginx 2 automatically receives new requests because Nginx 1 is unavailable.

### Test 3: Restart Primary Nginx

```powershell
docker compose start nginx1
```

Wait for HAProxy to detect that Nginx 1 is healthy again.

Send another request:

```powershell
curl.exe http://localhost:8082
```

Nginx 1 should become the preferred server again.

### Test 4: Monitor HAProxy Logs

```powershell
docker compose logs -f haproxy
```

Watch the logs to observe health-check state changes.

### Test 5: Stop Both Nginx Instances

```powershell
docker compose stop nginx1 nginx2
```

Now no Nginx server is available.

Requests through HAProxy will fail.

Restore both:

```powershell
docker compose start nginx1 nginx2
```

---

## Configuration Explained

### 1. Nginx Configuration

File: `nginx/nginx.conf`

```nginx
events {}

http {
    upstream backend {
        server app1:5000;
        server app2:5000;
        server app3:5000;
    }

    server {
        listen 80;

        location / {
            proxy_pass http://backend;

            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
            proxy_set_header X-Forwarded-Proto $scheme;
        }

        location = /health {
            access_log off;
            default_type text/plain;
            return 200 "Nginx is healthy";
        }
    }
}
```

Important concepts:

- `events {}`: Required main Nginx configuration block.
- `http {}`: Defines HTTP server configuration.
- `upstream backend`: Defines backend application servers.
- `server app1:5000`: Points to the first backend container.
- `proxy_pass`: Forwards incoming requests to the backend pool.
- `/health`: Returns HTTP 200 for HAProxy health checks.

**Important:** Mount this file to:

```text
/etc/nginx/nginx.conf
```

Do not mount the complete configuration containing `events {}` into:

```text
/etc/nginx/conf.d/default.conf
```

### 2. HAProxy Configuration

File: `haproxy/haproxy.cfg`

```haproxy
global
    log stdout format raw local0

defaults
    log global
    mode http
    option httplog
    timeout connect 5s
    timeout client 30s
    timeout server 30s

frontend http_front
    bind *:80
    default_backend nginx_nodes

backend nginx_nodes
    option httpchk GET /health
    http-check expect status 200

    default-server inter 2s fall 2 rise 2

    server nginx1 nginx1:80 check
    server nginx2 nginx2:80 check backup
```

Important concepts:

| Configuration | Meaning |
|---|---|
| `frontend` | Accepts incoming HTTP requests |
| `backend` | Defines available Nginx servers |
| `option httpchk GET /health` | Performs HTTP health checks |
| `inter 2s` | Checks every 2 seconds |
| `fall 2` | Marks a server down after 2 failed checks |
| `rise 2` | Marks a server healthy after 2 successful checks |
| `check` | Enables health checking |
| `backup` | Makes Nginx 2 a standby server |

### 3. Docker Compose

The following is an illustrative example of the services.

Keep your existing backend build paths and Dockerfile settings if they differ.

```yaml
services:

  app1:
    build: .
    environment:
      SERVER_ID: server-1
      PORT: 5000

  app2:
    build: .
    environment:
      SERVER_ID: server-2
      PORT: 5000

  app3:
    build: .
    environment:
      SERVER_ID: server-3
      PORT: 5000

  nginx1:
    image: nginx:stable-alpine
    ports:
      - "8080:80"
    volumes:
      - ./nginx/nginx.conf:/etc/nginx/nginx.conf:ro
    depends_on:
      - app1
      - app2
      - app3

  nginx2:
    image: nginx:stable-alpine
    ports:
      - "8081:80"
    volumes:
      - ./nginx/nginx.conf:/etc/nginx/nginx.conf:ro
    depends_on:
      - app1
      - app2
      - app3

  haproxy:
    image: haproxy:alpine
    ports:
      - "8082:80"
    volumes:
      - ./haproxy/haproxy.cfg:/usr/local/etc/haproxy/haproxy.cfg:ro
    depends_on:
      - nginx1
      - nginx2
```

Docker Compose automatically creates a default network.

All services can communicate using their service names.

### Optional: Expose Only HAProxy

After testing failover successfully, you can make HAProxy the only public entry point.

Remove the `ports` mappings from `nginx1` and `nginx2`.

Change HAProxy to:

```yaml
ports:
  - "8080:80"
```

Restart the services:

```powershell
docker compose up -d
```

Now access the application through:

```text
http://localhost:8080
```

Nginx remains accessible internally through the Docker network.

---

## Useful Docker Commands

| Command | Description |
|---|---|
| `docker compose up -d` | Start containers |
| `docker compose up -d --build` | Build and start containers |
| `docker compose ps` | Show container status |
| `docker compose ps -a` | Show all containers |
| `docker compose logs -f` | Follow all logs |
| `docker compose logs -f haproxy` | Follow HAProxy logs |
| `docker compose logs -f nginx1` | Follow primary Nginx logs |
| `docker compose stop nginx1` | Stop primary Nginx |
| `docker compose start nginx1` | Start primary Nginx |
| `docker compose restart` | Restart services |
| `docker compose down` | Stop and remove containers and network |
| `docker compose up -d --force-recreate` | Recreate containers |

---

## Troubleshooting

### 1. Nginx Container Exits

Check logs:

```powershell
docker compose logs nginx1
```

If you see:

```text
"events" directive is not allowed here
```

Check the volume mapping.

Correct:

```yaml
volumes:
  - ./nginx/nginx.conf:/etc/nginx/nginx.conf:ro
```

### 2. HAProxy Cannot Connect to Nginx

Check container status:

```powershell
docker compose ps
```

Check HAProxy logs:

```powershell
docker compose logs haproxy
```

Verify the service names in `haproxy.cfg`:

```haproxy
server nginx1 nginx1:80 check
server nginx2 nginx2:80 check backup
```

### 3. Health Check Fails

Check the Nginx health endpoints:

```powershell
curl.exe -i http://localhost:8080/health
curl.exe -i http://localhost:8081/health
```

Both should return HTTP 200 when the respective Nginx instances are running and their ports are published.

### 4. Port Already in Use

Change the host-side port mapping.

Example:

```yaml
ports:
  - "8082:80"
```

The left side is the host port.

The right side is the container port.

### 5. Configuration Changes Not Applied

Recreate the relevant containers:

```powershell
docker compose up -d --force-recreate haproxy nginx1 nginx2
```

For backend source changes, rebuild the backend services:

```powershell
docker compose up -d --build app1 app2 app3
```

---

## Production Considerations

This project is designed for learning and experimentation.

A production environment needs additional considerations:

1. **HAProxy High Availability:** A single HAProxy instance is a single point of failure. Use redundant gateways and an external failover mechanism.
2. **Health Checks:** The basic Nginx `/health` endpoint only confirms that Nginx can answer that endpoint. It does not prove that every backend is healthy.
3. **Readiness Checks:** Configure meaningful application readiness checks.
4. **Graceful Shutdown:** Handle in-flight requests when stopping backend containers.
5. **Monitoring:** Add metrics, structured logs, and alerts.
6. **Security:** Configure TLS, protect secrets, and restrict exposed ports.
7. **Resource Management:** Configure suitable CPU and memory limits.
8. **Persistent Storage:** Store important data outside disposable container layers.

Failover is not always instantaneous. Existing connections can be interrupted when a proxy becomes unavailable.

---

## Learning Outcomes

By completing this project, you will understand:

- Docker containerization.
- Docker Compose.
- Docker networking.
- Running multiple Node.js backend instances.
- Nginx reverse proxy.
- Round-robin load balancing.
- HAProxy gateway.
- Active-Passive failover.
- HTTP health checks.
- Container monitoring and logs.
- Failure detection and recovery.
- High availability fundamentals.

---

## Future Improvements

Possible next steps:

- Add health checks to the backend containers.
- Add Redis for shared caching.
- Add Prometheus and Grafana monitoring.
- Add HTTPS using TLS certificates.
- Run multiple HAProxy instances.
- Add an external load balancer for HAProxy failover.
- Deploy the architecture to a cloud server.

---

## License

Add a license if you intend to publish or distribute this project. Without a license, the default copyright rules apply.
