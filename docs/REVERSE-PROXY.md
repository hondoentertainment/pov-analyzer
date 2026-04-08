# Reverse proxy (TLS termination)

Put a reverse proxy in front of POV Analyzer when you want **HTTPS**, a public hostname, or to hide the app behind one listener. The Node process stays on **HTTP** (default **127.0.0.1:8787**). The proxy terminates TLS and forwards plain HTTP to the upstream.

**Server environment:** Set **`TRUST_PROXY=1`** so Express treats one proxy hop as trusted and uses **`X-Forwarded-*`** for the client IP and scheme. Set **`ALLOWED_ORIGINS`** to your **public HTTPS origin** (for example `https://pov.example.com`) so CORS matches what browsers send; see [ENVIRONMENT.md](./ENVIRONMENT.md). For same-origin SPA + API behind one hostname, a single explicit origin is usually enough.

## Caddy

Minimal site block: automatic HTTPS for the hostname, reverse proxy to the app.

```caddyfile
pov.example.com {
	reverse_proxy 127.0.0.1:8787
}
```

Run Caddy with appropriate permissions for ports **443** and **80** (HTTP challenge or DNS). Export env for the Node process (systemd, Docker, or your process manager), for example:

```env
TRUST_PROXY=1
ALLOWED_ORIGINS=https://pov.example.com
NODE_ENV=production
SERVE_STATIC=1
```

## nginx

Minimal **`location /`** with standard forwarded headers (adjust `server_name` and TLS paths to your setup).

```nginx
server {
	listen 443 ssl http2;
	server_name pov.example.com;

	# ssl_certificate ...;
	# ssl_certificate_key ...;

	location / {
		proxy_pass http://127.0.0.1:8787;
		proxy_http_version 1.1;
		proxy_set_header Host $host;
		proxy_set_header X-Real-IP $remote_addr;
		proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
		proxy_set_header X-Forwarded-Proto $scheme;
	}
}
```

Set the same **`TRUST_PROXY=1`** and **`ALLOWED_ORIGINS=https://pov.example.com`** (or your public URL) on the Node side.

## `/api` and the SPA: same origin vs split static

- **Same origin:** Proxy **`/`** to Node with **`SERVE_STATIC=1`** and a built **`dist/`**. The browser sees one site; the UI calls **`/api/...`** relatively. No separate static vhost is required.
- **Split:** Proxy only **`/api`** to Node and serve **`dist/`** from nginx, a CDN, or another host. The SPA must be built with **`VITE_API_BASE_URL`** pointing at the API’s public origin.

For deployment modes, build flags, and CORS notes, see **[DEPLOYMENT.md](./DEPLOYMENT.md)**.

## Authentication (optional)

This app has **no built-in users or sessions**. To gate access:

- Put **Authelia**, **OAuth2 Proxy**, **Vouch**, or your IdP’s **forward-auth** in front of the reverse proxy so only authenticated clients reach **`127.0.0.1:8787`**.
- The Node app still sees proxied requests; keep **`TRUST_PROXY=1`** and set **`ALLOWED_ORIGINS`** to the HTTPS URL users actually open.

POV Analyzer does not read `Authorization` headers today; identity is enforced entirely at the edge.
